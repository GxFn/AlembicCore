import { isDeepStrictEqual } from 'node:util';
import type { Database } from 'better-sqlite3';
import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  inArray,
  isNotNull,
  like,
  ne,
  or,
  type SQL,
  sql,
} from 'drizzle-orm';
import type { Logger as WinstonLogger } from 'winston';
import { inferKind, KnowledgeEntry } from '../../domain/knowledge/index.js';
import { COUNTABLE_LIFECYCLES } from '../../domain/knowledge/Lifecycle.js';
import type { DrizzleDB } from '../../infrastructure/database/drizzle/index.js';
import { getDrizzle } from '../../infrastructure/database/drizzle/index.js';
import {
  evolutionProposals,
  knowledgeEntries,
  lifecycleTransitionEvents,
  recipeWarnings,
} from '../../infrastructure/database/drizzle/schema.js';
import { prepareCached } from '../../infrastructure/database/PreparedStatementCache.js';
import Logger from '../../infrastructure/logging/Logger.js';
import { ConflictError } from '../../shared/errors/index.js';
import { safeJsonParse, safeJsonStringify, unixNow } from '../../shared/utils/common.js';
import { knowledgeSearchIndexSelection } from '../search/KnowledgeSearchProjection.js';

/** Database connection wrapper interface */
interface KnowledgeDatabaseWrapper {
  getDb(): Database;
  getDrizzle?(): DrizzleDB;
}

/** Only allow safe SQL identifier characters */
const SAFE_IDENTIFIER_RE = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

// 与实体对旧 stats 的容错一致。只有明确的 pass/fail 才能退出待复核队列。
const validStats = sql`CASE WHEN json_valid(${knowledgeEntries.stats}) THEN ${knowledgeEntries.stats} END`;
const unreviewed = sql`COALESCE(json_extract(${validStats}, '$.stagingReview.outcome'), '') NOT IN ('pass','fail')`;

/** Row returned by PRAGMA table_info */
interface PragmaColumnInfo {
  name: string;
}

/** Filters accepted by findWithPagination */
interface KnowledgeFilters {
  _tagLike?: string;
  _search?: string;
  lifecycle?: string | string[];
  kind?: string;
  language?: string;
  category?: string;
  [key: string]: unknown;
}

/** Pagination options for knowledge queries */
interface KnowledgePaginationOptions {
  page?: number;
  pageSize?: number;
  orderBy?: string;
  order?: 'ASC' | 'DESC';
}

/** Count row shape */
interface KnowledgeCountRow {
  count: number;
}

/** 无 GROUP BY 的聚合必有一行；空表的 SUM 仍为 null，不能替调用方归零。 */
type KnowledgeStatsRow = {
  total: number;
  pending: number | null;
  staging: number | null;
  active: number | null;
  evolving: number | null;
  decaying: number | null;
  deprecated: number | null;
  rules: number | null;
  patterns: number | null;
  facts: number | null;
};

/**
 * KnowledgeRepositoryImpl — 统一知识实体仓储实现 (Drizzle ORM)
 *
 * 面向 knowledge_entries 表的 SQLite 持久化。
 * 全链路 camelCase — DB 列名 = 实体属性名。
 *
 * Drizzle 迁移策略：
 * - CRUD (create/findById/update/delete/findActiveRules) → drizzle 类型安全 API
 * - 复杂动态查询 (findWithPagination/getStats) → 保留 raw SQL→渐进迁移
 */
export class KnowledgeRepositoryImpl {
  /** Raw DB for complex dynamic queries (ORM limitation — used within repository layer) */
  db: Database;
  logger: WinstonLogger;
  #drizzle: DrizzleDB;
  /** Lazily-populated column whitelist for SQL-injection prevention */
  #columnWhitelist: Set<string> | null = null;
  #sweepCursors = new Map<'staging' | 'timeout', { createdAt: number; id: string }>();

  constructor(database: KnowledgeDatabaseWrapper, drizzle?: DrizzleDB) {
    this.db = database.getDb();
    this.logger = Logger.getInstance();
    this.#drizzle = drizzle ?? database.getDrizzle?.() ?? getDrizzle();
  }

  /**
   * Validate column name is safe for SQL interpolation (copied from retired BaseRepository).
   * Rejects anything that doesn't match /^[a-zA-Z_]\w*$/ or is not a real column.
   */
  _assertSafeColumn(key: string) {
    if (!SAFE_IDENTIFIER_RE.test(key)) {
      throw new Error(`Invalid column name: ${key}`);
    }
    if (!this.#columnWhitelist) {
      try {
        const cols = this.db
          .prepare('PRAGMA table_info(knowledge_entries)')
          .all() as PragmaColumnInfo[];
        this.#columnWhitelist = new Set(cols.map((c) => c.name));
      } catch {
        this.#columnWhitelist = new Set();
      }
    }
    if (this.#columnWhitelist.size > 0 && !this.#columnWhitelist.has(key)) {
      throw new Error(`Unknown column "${key}" for table knowledge_entries`);
    }
  }

  /* ═══ CRUD ═══════════════════════════════════════════ */

  /**
   * 按 ID 查找
   * ★ Drizzle 类型安全 SELECT
   */
  async findById(id: string): Promise<KnowledgeEntry | null> {
    return this.#findByIdSync(id);
  }

  #findByIdSync(id: string): KnowledgeEntry | null {
    try {
      const row = this.#drizzle
        .select()
        .from(knowledgeEntries)
        .where(eq(knowledgeEntries.id, id))
        .limit(1)
        .get();
      return row ? this._rowToEntity(row) : null;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error('Error finding knowledge entry by id', { id, error: message });
      throw error;
    }
  }

  /**
   * 创建 KnowledgeEntry
   * ★ Drizzle 类型安全 INSERT — 列名拼写编译期检查
   */
  async create(entry: KnowledgeEntry) {
    if (!entry || !entry.isValid()) {
      throw new Error('Invalid knowledge entry: title + content required');
    }

    try {
      const row = this._entityToRow(entry);
      this.#drizzle.insert(knowledgeEntries).values(row).run();
      return this.findById(entry.id);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error('Error creating knowledge entry', {
        entryId: entry.id,
        error: message,
      });
      throw error;
    }
  }

  /**
   * 按标题精确查找（大小写不敏感）
   */
  async findByTitle(title: string): Promise<KnowledgeEntry | null> {
    const rows = this.#drizzle
      .select()
      .from(knowledgeEntries)
      .where(sql`lower(${knowledgeEntries.title}) = lower(${title})`)
      .limit(1)
      .all();
    if (rows.length === 0) {
      return null;
    }
    return this._rowToEntity(rows[0]);
  }

  /**
   * 更新 KnowledgeEntry（接受完整实体或部分数据）
   * ★ Drizzle 类型安全 UPDATE
   */
  async update(id: string, updates: KnowledgeEntry | Record<string, unknown>) {
    try {
      const existing = (await this.findById(id)) as KnowledgeEntry | null;
      if (!existing) {
        throw new Error(`Knowledge entry not found: ${id}`);
      }

      // 完整实体和部分更新共用序列化/执行/读回边界；部分更新先恢复值对象。
      const merged =
        updates instanceof KnowledgeEntry
          ? updates
          : KnowledgeEntry.fromJSON({ ...existing.toJSON(), ...updates });
      this.#writeRow(id, merged);
      return this.findById(id);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error('Error updating knowledge entry', {
        id,
        error: message,
      });
      throw error;
    }
  }

  #writeRow(id: string, entry: KnowledgeEntry): void {
    const { id: _id, createdAt: _ca, ...row } = this._entityToRow(entry);
    row.updatedAt = unixNow();
    const result = this.#drizzle
      .update(knowledgeEntries)
      .set(row)
      .where(eq(knowledgeEntries.id, id))
      .run();
    // RAISE(IGNORE) 不抛异常，读回同 id 的旧行不能证明新状态已落库。
    if (result.changes !== 1) {
      throw new Error(`KNOWLEDGE_UPDATE_NOT_APPLIED: id=${id}, changes=${result.changes}`);
    }
  }

  /**
   * 跨进程竞争由同一项目库的写锁串行化。秒级 updatedAt 无法区分同秒内的两次复核，
   * 故取得写锁后比较完整决策快照。临界区只有同步读、单条文件落盘和索引写回。
   */
  updateIfCurrent(
    expected: ReturnType<KnowledgeEntry['toJSON']>,
    next: KnowledgeEntry,
    persistFile: () => void
  ): KnowledgeEntry {
    return this.db
      .transaction(() => {
        const current = this.#findByIdSync(next.id);
        if (!current || !isDeepStrictEqual(current.toJSON(), expected)) {
          throw new ConflictError('Knowledge entry changed before commit', { id: next.id });
        }
        persistFile();
        this.#writeRow(next.id, next);
        const saved = this.#findByIdSync(next.id);
        if (!saved) {
          throw new Error(`KNOWLEDGE_WRITE_READBACK_MISMATCH: expected=${next.id}, actual=missing`);
        }
        return saved;
      })
      .immediate();
  }

  /**
   * 删除
   * ★ Drizzle 类型安全 DELETE
   */
  async delete(id: string) {
    try {
      return this.#drizzle.transaction((tx) => {
        if (
          !tx
            .select({ id: knowledgeEntries.id })
            .from(knowledgeEntries)
            .where(eq(knowledgeEntries.id, id))
            .get()
        ) {
          return false;
        }
        // 004/006/008 的 FK 没有 CASCADE。仓储拥有真实表关系，不能要求每个服务重复装配清理器。
        // 同一事务确保主 DELETE 失败（含 RAISE(IGNORE)）时，提案/警告/历史也完整保留。
        tx.delete(lifecycleTransitionEvents)
          .where(eq(lifecycleTransitionEvents.recipeId, id))
          .run();
        tx.update(lifecycleTransitionEvents)
          .set({ proposalId: null })
          .where(
            inArray(
              lifecycleTransitionEvents.proposalId,
              tx
                .select({ id: evolutionProposals.id })
                .from(evolutionProposals)
                .where(eq(evolutionProposals.targetRecipeId, id))
            )
          )
          .run();
        tx.delete(evolutionProposals).where(eq(evolutionProposals.targetRecipeId, id)).run();
        tx.delete(recipeWarnings).where(eq(recipeWarnings.targetRecipeId, id)).run();
        const result = tx.delete(knowledgeEntries).where(eq(knowledgeEntries.id, id)).run();
        if (result.changes !== 1) {
          throw new Error(`KNOWLEDGE_DELETE_NOT_APPLIED: id=${id}, changes=${result.changes}`);
        }
        return true;
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error('Error deleting knowledge entry', { id, error: message });
      throw error;
    }
  }

  /* ═══ 查询 ═══════════════════════════════════════════ */

  /**
   * 更新生命周期状态
   * ★ Drizzle 类型安全 UPDATE — 供 RecipeLifecycleSupervisor / ProposalExecutor 使用
   */
  async updateLifecycle(id: string, lifecycle: string): Promise<boolean> {
    const result = this.#drizzle
      .update(knowledgeEntries)
      .set({ lifecycle, updatedAt: unixNow() })
      .where(eq(knowledgeEntries.id, id))
      .run();
    return result.changes > 0;
  }

  /**
   * 更新 stats JSON 字段
   * ★ Drizzle 类型安全 UPDATE — 供 HitRecorder / RecipeLifecycleSupervisor 使用
   */
  async updateStats(id: string, stats: Record<string, unknown>): Promise<boolean> {
    const result = this.#drizzle
      .update(knowledgeEntries)
      .set({ stats: safeJsonStringify(stats), updatedAt: unixNow() })
      .where(eq(knowledgeEntries.id, id))
      .run();
    return result.changes > 0;
  }

  /**
   * 分页查询
   * @override
   */
  async findWithPagination(
    filters: KnowledgeFilters = {},
    options: KnowledgePaginationOptions = {}
  ) {
    const { page = 1, pageSize = 20, orderBy = 'createdAt', order = 'DESC' } = options;
    const offset = (page - 1) * pageSize;

    const conditions: string[] = [];
    const params: unknown[] = [];

    const { _tagLike, _search, lifecycle: lcFilter, ...normalFilters } = filters;

    if (lcFilter) {
      if (Array.isArray(lcFilter)) {
        const placeholders = lcFilter.map(() => '?').join(', ');
        conditions.push(`lifecycle IN (${placeholders})`);
        params.push(...lcFilter);
      } else {
        conditions.push(`lifecycle = ?`);
        params.push(lcFilter);
      }
    }

    for (const [key, value] of Object.entries(normalFilters)) {
      if (value == null) {
        continue;
      }
      this._assertSafeColumn(key);
      conditions.push(`${key} = ?`);
      params.push(value);
    }

    if (_tagLike) {
      // 先按 JSON 字符串编码标签，再转义 LIKE 元字符；SQL 必须声明相同的转义符。
      // 保持既有大小写/分页语义，但下划线、百分号、引号和反斜杠都按标签字面量匹配。
      conditions.push(`tags LIKE ? ESCAPE '\\'`);
      const escaped = JSON.stringify(_tagLike).replace(/[%_\\]/g, (ch: string) => `\\${ch}`);
      params.push(`%${escaped}%`);
    }

    if (_search) {
      const escaped = _search.replace(/[%_\\]/g, (ch: string) => `\\${ch}`);
      const like = `%${escaped}%`;
      conditions.push(
        `(title LIKE ? ESCAPE '\\' OR description LIKE ? ESCAPE '\\' OR trigger LIKE ? ESCAPE '\\' OR content LIKE ? ESCAPE '\\' OR tags LIKE ? ESCAPE '\\')`
      );
      params.push(like, like, like, like, like);
    }

    const where = conditions.length > 0 ? ` WHERE ${conditions.join(' AND ')}` : '';

    this._assertSafeColumn(orderBy);
    const orderClause = ` ORDER BY ${orderBy} ${order === 'ASC' ? 'ASC' : 'DESC'}`;

    // AD5 hot path: pagination queries reuse prepared statements (the WHERE/
    // ORDER shapes are few and repeat heavily across list/search calls).
    const total = (
      prepareCached<{ get(...args: unknown[]): unknown }>(
        this.db,
        `SELECT COUNT(*) as count FROM knowledge_entries${where}`
      ).get(...params) as KnowledgeCountRow
    ).count;
    const data = prepareCached<{ all(...args: unknown[]): unknown[] }>(
      this.db,
      `SELECT * FROM knowledge_entries${where}${orderClause} LIMIT ? OFFSET ?`
    ).all(...params, pageSize, offset);

    return {
      data: data.map((row: unknown) => this._rowToEntity(row as Record<string, unknown>)),
      pagination: { page, pageSize, total, pages: Math.ceil(total / pageSize) },
    };
  }

  /** 根据生命周期状态查询 */
  async findByLifecycle(lifecycle: string, pagination: KnowledgePaginationOptions = {}) {
    return this.findWithPagination({ lifecycle }, pagination);
  }

  /** 根据 kind 查询 */
  async findByKind(
    kind: string,
    options: KnowledgePaginationOptions & { lifecycle?: string } = {}
  ) {
    const { lifecycle, ...pagination } = options;
    const filters: KnowledgeFilters = { kind };
    if (lifecycle) {
      filters.lifecycle = lifecycle;
    }
    return this.findWithPagination(filters, pagination);
  }

  /**
   * 查询所有 active 的 rule 类型（Guard 消费热路径）
   * ★ Drizzle 类型安全查询
   */
  async findActiveRules() {
    try {
      const rows = this.#drizzle
        .select()
        .from(knowledgeEntries)
        .where(and(eq(knowledgeEntries.kind, 'rule'), eq(knowledgeEntries.lifecycle, 'active')))
        .all();
      return rows.map((row) => this._rowToEntity(row));
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error('Error finding active rules', { error: message });
      throw error;
    }
  }

  /**
   * Guard 专用：active 的 rule + boundary-constraint
   * ★ Phase 5b: supply guard.ts _loadRuleRecipes
   */
  async findActiveGuardRecipes(): Promise<KnowledgeEntry[]> {
    const rows = this.#drizzle
      .select()
      .from(knowledgeEntries)
      .where(
        and(
          eq(knowledgeEntries.lifecycle, 'active'),
          or(
            eq(knowledgeEntries.kind, 'rule'),
            eq(knowledgeEntries.knowledgeType, 'boundary-constraint')
          )
        )
      )
      .all();
    return rows.map((row) => this._rowToEntity(row));
  }

  /**
   * 按 source 字段查询 ID 列表
   * ★ Phase 5b: supply ai.ts mock cleanup
   */
  async findIdsBySource(source: string): Promise<string[]> {
    const rows = this.#drizzle
      .select({ id: knowledgeEntries.id })
      .from(knowledgeEntries)
      .where(eq(knowledgeEntries.source, source))
      .all();
    return rows.map((r) => r.id);
  }

  /**
   * 统计指定 lifecycle 集合中的条目数量
   * ★ Phase 5b: supply recipes.ts pre-check
   */
  async countByLifecycles(lifecycles: readonly string[]): Promise<number> {
    const rows = this.#drizzle
      .select({ cnt: count() })
      .from(knowledgeEntries)
      .where(inArray(knowledgeEntries.lifecycle, lifecycles as string[]))
      .all();
    return Number(rows[0]?.cnt ?? 0);
  }

  /** 先排除已复核项再截取，与 Agent 的默认顺序一致，缺少截止时间的排在末尾。 */
  findPendingReviews(limit?: number): KnowledgeEntry[] {
    const k = knowledgeEntries;
    const query = this.#drizzle
      .select()
      .from(k)
      .where(and(eq(k.lifecycle, 'staging'), unreviewed))
      .orderBy(
        sql`CASE WHEN ${k.stagingDeadline} > 0 THEN ${k.stagingDeadline} ELSE 9223372036854775807 END`,
        asc(k.id)
      );
    const rows = limit === undefined ? query.all() : query.limit(Math.max(0, limit)).all();
    return rows.map((row) => this._rowToEntity(row));
  }

  findStagingForSweep(now: number, cap: number): KnowledgeEntry[] {
    const k = knowledgeEntries;
    // 插件还用 waiting 提示待复核数。优先处理到期项，再用剩余额度返回等待项。
    const priority = sql`CASE WHEN ${k.autoApprovable}=1 AND ${k.stagingDeadline}>0 AND ${k.stagingDeadline}<=${now} THEN 0 WHEN ${unreviewed} THEN 1 ELSE 2 END`;
    return this.#sweepPage('staging', eq(k.lifecycle, 'staging'), cap, priority);
  }

  findTimedOutForSweep(
    rules: { state: string; clock?: string; before: number }[],
    cap: number
  ): KnowledgeEntry[] {
    const k = knowledgeEntries;
    // 状态时钟是毫秒，旧索引的 updatedAt 兼容秒和毫秒，与状态机观察期计算保持一致。
    const updated = sql`CASE WHEN ${k.updatedAt} < 1e12 THEN ${k.updatedAt} * 1000 ELSE ${k.updatedAt} END`;
    const conditions = rules.map(({ state, clock, before }) => {
      const entered = clock
        ? sql`COALESCE(NULLIF(json_extract(${validStats}, ${`$.${clock}`}), 0), ${updated})`
        : updated;
      return and(eq(k.lifecycle, state), sql`${entered} > 0 AND ${entered} < ${before}`);
    });
    const due = or(...conditions);
    return due ? this.#sweepPage('timeout', due, cap) : [];
  }

  /** 在同一仓储的连续检查间轮转，检索准入长期不通过的条目不能永远占据队首。 */
  #sweepPage(
    kind: 'staging' | 'timeout',
    where: SQL,
    cap: number,
    priority?: SQL
  ): KnowledgeEntry[] {
    if (cap <= 0) {
      return [];
    }
    const k = knowledgeEntries;
    const cursor = this.#sweepCursors.get(kind);
    const order = priority ? [priority] : [];
    if (cursor) {
      order.push(sql`(${k.createdAt}, ${k.id}) <= (${cursor.createdAt}, ${cursor.id})`);
    }
    const rows = this.#drizzle
      .select()
      .from(k)
      .where(where)
      .orderBy(...order, asc(k.createdAt), asc(k.id))
      .limit(cap)
      .all();
    const last = rows.at(-1);
    if (last && rows.length === cap) {
      this.#sweepCursors.set(kind, { createdAt: last.createdAt, id: last.id });
    } else {
      this.#sweepCursors.delete(kind);
    }
    return rows.map((row) => this._rowToEntity(row));
  }

  /**
   * 查询指定 lifecycle 集合中的条目
   * ★ Phase 5c: supply Evolution domain services (ContradictionDetector, RedundancyAnalyzer, etc.)
   *
   * P1 有界化（2026-06-26，daemon-less 自动化补全）：新增可选 `limit`。
   * - 未传 `limit`：保留今日「无界全表读取」行为，SQL 与既有字节一致，现有调用方零影响。
   * - 传入 `limit`：按 createdAt 取最旧条目。定时任务使用上面的专用查询。
   */
  async findAllByLifecycles(
    lifecycles: readonly string[],
    limit?: number
  ): Promise<KnowledgeEntry[]> {
    // 分支保持无界路径字节一致：仅在显式传入 limit 时才追加 orderBy(asc) + limit。
    const rows =
      limit === undefined
        ? this.#drizzle
            .select()
            .from(knowledgeEntries)
            .where(inArray(knowledgeEntries.lifecycle, lifecycles as string[]))
            .all()
        : this.#drizzle
            .select()
            .from(knowledgeEntries)
            .where(inArray(knowledgeEntries.lifecycle, lifecycles as string[]))
            .orderBy(asc(knowledgeEntries.createdAt))
            .limit(limit)
            .all();
    return rows.map((row) => this._rowToEntity(row));
  }

  /**
   * 查询指定 lifecycle + category 的条目（带 limit）
   * ★ Phase 5c: supply ConsolidationAdvisor category-filtered query
   */
  async findAllByLifecyclesAndCategory(
    lifecycles: readonly string[],
    category: string,
    limit: number
  ): Promise<KnowledgeEntry[]> {
    const rows = this.#drizzle
      .select()
      .from(knowledgeEntries)
      .where(
        and(
          inArray(knowledgeEntries.lifecycle, lifecycles as string[]),
          eq(knowledgeEntries.category, category)
        )
      )
      .limit(limit)
      .all();
    return rows.map((row) => this._rowToEntity(row));
  }

  /**
   * 查询指定 lifecycle 中 trigger 匹配前缀且排除指定 category 的条目
   * ★ Phase 5c: supply ConsolidationAdvisor trigger-prefix fallback
   */
  async findByLifecyclesAndTriggerPrefix(
    lifecycles: readonly string[],
    excludeCategory: string,
    triggerPrefix: string,
    limit: number
  ): Promise<KnowledgeEntry[]> {
    const rows = this.#drizzle
      .select()
      .from(knowledgeEntries)
      .where(
        and(
          inArray(knowledgeEntries.lifecycle, lifecycles as string[]),
          ne(knowledgeEntries.category, excludeCategory),
          like(knowledgeEntries.trigger, `${triggerPrefix}%`)
        )
      )
      .limit(limit)
      .all();
    return rows.map((row) => this._rowToEntity(row));
  }

  /**
   * 按 lifecycle 分组统计全部条目数量
   * ★ Phase 5c: supply RecipeLifecycleSupervisor health summary
   */
  async countGroupByLifecycle(): Promise<Record<string, number>> {
    const rows = this.#drizzle
      .select({
        lifecycle: knowledgeEntries.lifecycle,
        cnt: count(),
      })
      .from(knowledgeEntries)
      .groupBy(knowledgeEntries.lifecycle)
      .all();
    const result: Record<string, number> = {};
    for (const row of rows) {
      result[row.lifecycle ?? ''] = Number(row.cnt);
    }
    return result;
  }

  /**
   * 反向查找 relations JSON 中包含指定 nodeId 的条目
   * ★ Phase 5b: supply structure.ts relation graph
   */
  async findByRelationLike(
    nodeId: string,
    excludeId: string
  ): Promise<Array<{ id: string; title: string; relations: string }>> {
    const rows = this.#drizzle
      .select({
        id: knowledgeEntries.id,
        title: knowledgeEntries.title,
        relations: knowledgeEntries.relations,
      })
      .from(knowledgeEntries)
      .where(
        and(like(knowledgeEntries.relations, `%${nodeId}%`), ne(knowledgeEntries.id, excludeId))
      )
      .all();
    return rows.map((r) => ({ id: r.id, title: r.title ?? '', relations: r.relations ?? '{}' }));
  }

  /** 根据语言查询 */
  async findByLanguage(language: string, pagination: KnowledgePaginationOptions = {}) {
    return this.findWithPagination({ language }, pagination);
  }

  /** 根据分类查询 */
  async findByCategory(category: string, pagination: KnowledgePaginationOptions = {}) {
    return this.findWithPagination({ category }, pagination);
  }

  /** 搜索 */
  async search(keyword: string, pagination: KnowledgePaginationOptions = {}) {
    return this.findWithPagination({ _search: keyword }, pagination);
  }

  /** 获取统计信息 */
  async getStats(): Promise<KnowledgeStatsRow> {
    try {
      return this.db
        .prepare<[], KnowledgeStatsRow>(`
        SELECT
          COUNT(*) as total,
          SUM(CASE WHEN lifecycle = 'pending' THEN 1 ELSE 0 END) as pending,
          SUM(CASE WHEN lifecycle = 'staging' THEN 1 ELSE 0 END) as staging,
          SUM(CASE WHEN lifecycle = 'active' THEN 1 ELSE 0 END) as active,
          SUM(CASE WHEN lifecycle = 'evolving' THEN 1 ELSE 0 END) as evolving,
          SUM(CASE WHEN lifecycle = 'decaying' THEN 1 ELSE 0 END) as decaying,
          SUM(CASE WHEN lifecycle = 'deprecated' THEN 1 ELSE 0 END) as deprecated,
          SUM(CASE WHEN kind = 'rule' THEN 1 ELSE 0 END) as rules,
          SUM(CASE WHEN kind = 'pattern' THEN 1 ELSE 0 END) as patterns,
          SUM(CASE WHEN kind = 'fact' THEN 1 ELSE 0 END) as facts
        FROM knowledge_entries
      `)
        .get() as KnowledgeStatsRow;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error('Error getting knowledge stats', { error: message });
      throw error;
    }
  }

  /**
   * Find all entries with non-empty reasoning (for SourceRefReconciler)
   * ★ Drizzle 类型安全 SELECT — 仅返回 id + reasoning
   */
  async findAllIdAndReasoning(): Promise<Array<{ id: string; reasoning: string }>> {
    const rows = this.#drizzle
      .select({
        id: knowledgeEntries.id,
        reasoning: knowledgeEntries.reasoning,
      })
      .from(knowledgeEntries)
      .where(
        and(
          sql`${knowledgeEntries.reasoning} IS NOT NULL`,
          sql`${knowledgeEntries.reasoning} != '{}'`
        )
      )
      .all();
    return rows
      .filter((r) => r.reasoning != null)
      .map((r) => ({ id: r.id, reasoning: r.reasoning as string }));
  }

  /**
   * Find sourceFile and reasoning for a single entry (for SourceRefReconciler.applyRepairs)
   * ★ Drizzle 类型安全 SELECT — 仅返回 sourceFile + reasoning
   */
  async findSourceFileAndReasoning(
    id: string
  ): Promise<{ sourceFile: string | null; reasoning: string | null } | null> {
    const row = this.#drizzle
      .select({
        sourceFile: knowledgeEntries.sourceFile,
        reasoning: knowledgeEntries.reasoning,
      })
      .from(knowledgeEntries)
      .where(eq(knowledgeEntries.id, id))
      .limit(1)
      .get();
    if (!row) {
      return null;
    }
    return { sourceFile: row.sourceFile ?? null, reasoning: row.reasoning ?? null };
  }

  /**
   * Update reasoning JSON field directly (for SourceRefReconciler.applyRepairs)
   * ★ Drizzle 类型安全 UPDATE — 精确更新 reasoning + updatedAt
   */
  async updateReasoning(id: string, reasoning: string, updatedAt: number): Promise<boolean> {
    const result = this.#drizzle
      .update(knowledgeEntries)
      .set({ reasoning, updatedAt })
      .where(eq(knowledgeEntries.id, id))
      .run();
    return result.changes > 0;
  }

  /* ─── Recipe metadata queries ─── */

  /**
   * 获取活跃 Recipe 的元数据 (title, category, topicHint, kind)
   * 用于维度相关分析
   */
  async findRecipeMetadata(lifecycles: readonly string[]): Promise<
    Array<{
      title: string;
      dimensionId: string;
      category: string;
      knowledgeType: string;
      topicHint: string;
      kind: string;
    }>
  > {
    const rows = this.#drizzle
      .select({
        title: knowledgeEntries.title,
        dimensionId: knowledgeEntries.dimensionId,
        category: knowledgeEntries.category,
        knowledgeType: knowledgeEntries.knowledgeType,
        topicHint: knowledgeEntries.topicHint,
        kind: knowledgeEntries.kind,
      })
      .from(knowledgeEntries)
      .where(inArray(knowledgeEntries.lifecycle, lifecycles as string[]))
      .all();
    return rows.map((r) => ({
      title: r.title ?? '',
      dimensionId: r.dimensionId ?? '',
      category: r.category ?? '',
      knowledgeType: r.knowledgeType ?? '',
      topicHint: r.topicHint ?? '',
      kind: r.kind ?? '',
    }));
  }

  /**
   * 按模块相关关键词搜索 Recipe
   * @param lifecycles - 活跃生命周期
   * @param moduleName - 模块名
   * @param categories - 角色关联的分类列表
   * @param limit - 结果上限
   */
  async findModuleRecipes(
    lifecycles: readonly string[],
    moduleName: string,
    categories: string[],
    limit = 20
  ): Promise<Array<{ id: string; title: string; trigger: string; kind: string }>> {
    const conditions = [
      or(
        like(knowledgeEntries.title, `%${moduleName}%`),
        like(knowledgeEntries.trigger, `%${moduleName}%`),
        ...categories.map((cat) => eq(knowledgeEntries.category, cat))
      ),
    ];

    const rows = this.#drizzle
      .select({
        id: knowledgeEntries.id,
        title: knowledgeEntries.title,
        trigger: knowledgeEntries.trigger,
        kind: knowledgeEntries.kind,
      })
      .from(knowledgeEntries)
      .where(and(inArray(knowledgeEntries.lifecycle, lifecycles as string[]), ...conditions))
      .orderBy(knowledgeEntries.lifecycle)
      .limit(limit)
      .all();
    return rows.map((r) => ({
      id: r.id ?? '',
      title: r.title ?? '',
      trigger: r.trigger ?? '',
      kind: r.kind ?? '',
    }));
  }

  /**
   * 统计 COUNTABLE_LIFECYCLES 范围内的知识条目数
   */
  async countByCountableLifecycles(): Promise<number> {
    const rows = this.#drizzle
      .select({ cnt: count() })
      .from(knowledgeEntries)
      .where(inArray(knowledgeEntries.lifecycle, COUNTABLE_LIFECYCLES as unknown as string[]))
      .all();
    return Number(rows[0]?.cnt ?? 0);
  }

  /* ═══ Guard / Skills 用查询 ═══════════════════════════ */

  /**
   * Guard 规则查询 — kind='rule' OR knowledgeType='boundary-constraint' + lifecycle 过滤
   * (GuardCheckEngine._loadCustomRules)
   */
  findGuardRulesSync(lifecycles: readonly string[]): Array<{
    id: string;
    title: string;
    description: string | null;
    language: string;
    scope: string | null;
    constraints: string | null;
    lifecycle: string;
  }> {
    return this.#drizzle
      .select({
        id: knowledgeEntries.id,
        title: knowledgeEntries.title,
        description: knowledgeEntries.description,
        language: knowledgeEntries.language,
        scope: knowledgeEntries.scope,
        constraints: knowledgeEntries.constraints,
        lifecycle: knowledgeEntries.lifecycle,
      })
      .from(knowledgeEntries)
      .where(
        and(
          or(
            eq(knowledgeEntries.kind, 'rule'),
            eq(knowledgeEntries.knowledgeType, 'boundary-constraint')
          ),
          inArray(knowledgeEntries.lifecycle, lifecycles as string[])
        )
      )
      .all();
  }

  /**
   * Guard 命中次数递增 — stats.guardHits += count
   * (GuardCheckEngine._recordHits)
   */
  /**
   * prime 采纳信号回流（2026-07-06 闭环审查落地）：guard primeAlignment 观测到
   * "prime 交付的知识与被检文件真实重叠"时递增 stats.primeAdoptions——知识被
   * 用在对的地方的确定性证据。observe-first：先积累事实，decay/排序消费另行
   * 调参决策。json_set 原子递增；updatedAt bump 保证增量索引可见。
   */
  incrementPrimeAdoptionsSync(id: string, count: number): void {
    this.#drizzle
      .update(knowledgeEntries)
      .set({
        stats: sql`json_set(COALESCE(${knowledgeEntries.stats}, '{}'), '$.primeAdoptions', COALESCE(json_extract(${knowledgeEntries.stats}, '$.primeAdoptions'), 0) + ${count})`,
        updatedAt: unixNow(),
      })
      .where(eq(knowledgeEntries.id, id))
      .run();
  }

  /**
   * staging 复核结论写入（2026-07-06 复核期落地）：落 stats JSON（reasoning 是
   * Reasoning 值对象会剥未知字段，stats 是自由 Record 与 guardHits/primeAdoptions
   * 同族）。json_set 原子写 + updatedAt bump（增量索引可见）。
   */
  setStagingReviewSync(
    id: string,
    review: { outcome: 'pass' | 'fail'; reviewer?: string; notes?: string; reviewedAt: number }
  ): void {
    this.#drizzle
      .update(knowledgeEntries)
      .set({
        stats: sql`json_set(COALESCE(${knowledgeEntries.stats}, '{}'), '$.stagingReview', json(${JSON.stringify(review)}))`,
        updatedAt: unixNow(),
      })
      .where(eq(knowledgeEntries.id, id))
      .run();
  }

  /** staging 复核结论读取（checkAndPromote 晋级门消费）。 */
  getStagingReviewSync(
    id: string
  ): { outcome?: string; reviewer?: string; notes?: string; reviewedAt?: number } | null {
    const row = this.#drizzle
      .select({
        review: sql<string | null>`json_extract(${knowledgeEntries.stats}, '$.stagingReview')`,
      })
      .from(knowledgeEntries)
      .where(eq(knowledgeEntries.id, id))
      .get();
    if (!row?.review) {
      return null;
    }
    try {
      return JSON.parse(row.review) as { outcome?: string };
    } catch {
      return null;
    }
  }

  incrementGuardHitsSync(id: string, hits: number): void {
    this.#drizzle
      .update(knowledgeEntries)
      .set({
        stats: sql`json_set(COALESCE(${knowledgeEntries.stats}, '{}'), '$.guardHits', COALESCE(json_extract(${knowledgeEntries.stats}, '$.guardHits'), 0) + ${hits})`,
        updatedAt: unixNow(),
      })
      .where(eq(knowledgeEntries.id, id))
      .run();
  }

  /**
   * 活跃规则 + content 中的 coreCode / pattern 字段 + stats
   * 用于规则治理和迁移期审计查询。
   */
  findActiveRulesWithContentSync(): Array<{
    id: string;
    title: string;
    coreCode: string;
    guardPattern: string;
    stats: string | null;
  }> {
    return this.#drizzle
      .select({
        id: knowledgeEntries.id,
        title: knowledgeEntries.title,
        coreCode: sql<string>`json_extract(${knowledgeEntries.content}, '$.coreCode')`.as(
          'coreCode'
        ),
        guardPattern: sql<string>`json_extract(${knowledgeEntries.content}, '$.pattern')`.as(
          'guardPattern'
        ),
        stats: knowledgeEntries.stats,
      })
      .from(knowledgeEntries)
      .where(and(eq(knowledgeEntries.lifecycle, 'active'), eq(knowledgeEntries.kind, 'rule')))
      .all();
  }

  /**
   * 获取单条记录的 guardHits 数
   * 用于 Guard 覆盖、衰退和治理统计。
   */
  getGuardHitsSync(id: string): number {
    const row = this.#drizzle
      .select({
        hits: sql<number>`json_extract(${knowledgeEntries.stats}, '$.guardHits')`.as('hits'),
      })
      .from(knowledgeEntries)
      .where(eq(knowledgeEntries.id, id))
      .get();
    return Number(row?.hits ?? 0);
  }

  /**
   * 活跃规则的 id + language — sync
   */
  findActiveRuleIdsSync(): Array<{ id: string; language: string }> {
    return this.#drizzle
      .select({
        id: knowledgeEntries.id,
        language: knowledgeEntries.language,
      })
      .from(knowledgeEntries)
      .where(and(eq(knowledgeEntries.lifecycle, 'active'), eq(knowledgeEntries.kind, 'rule')))
      .all();
  }

  /**
   * 活跃条目按 category 分布
   * 用于知识库分布统计。
   */
  async countGroupByCategory(): Promise<Array<{ category: string; cnt: number }>> {
    return this.#drizzle
      .select({
        category: knowledgeEntries.category,
        cnt: count(),
      })
      .from(knowledgeEntries)
      .where(
        and(
          eq(knowledgeEntries.lifecycle, 'active'),
          isNotNull(knowledgeEntries.category),
          ne(knowledgeEntries.category, '')
        )
      )
      .groupBy(knowledgeEntries.category)
      .orderBy(desc(count()))
      .all() as Array<{ category: string; cnt: number }>;
  }

  /**
   * 活跃条目按 language 分布
   * 用于知识库分布统计。
   */
  async countGroupByLanguage(): Promise<Array<{ language: string; cnt: number }>> {
    return this.#drizzle
      .select({
        language: knowledgeEntries.language,
        cnt: count(),
      })
      .from(knowledgeEntries)
      .where(
        and(
          eq(knowledgeEntries.lifecycle, 'active'),
          isNotNull(knowledgeEntries.language),
          ne(knowledgeEntries.language, '')
        )
      )
      .groupBy(knowledgeEntries.language)
      .orderBy(desc(count()))
      .all() as Array<{ language: string; cnt: number }>;
  }

  /**
   * 高使用率活跃 Recipe (adoptions + applications >= minUsage)
   * 用于知识库热度和治理统计。
   */
  async findHotRecipesByUsage(
    minUsage: number,
    limit: number
  ): Promise<Array<{ title: string; category: string; totalUsage: number }>> {
    return this.#drizzle
      .select({
        title: knowledgeEntries.title,
        category: knowledgeEntries.category,
        totalUsage:
          sql<number>`(COALESCE(json_extract(${knowledgeEntries.stats}, '$.adoptions'), 0) + COALESCE(json_extract(${knowledgeEntries.stats}, '$.applications'), 0))`.as(
            'totalUsage'
          ),
      })
      .from(knowledgeEntries)
      .where(
        and(
          eq(knowledgeEntries.lifecycle, 'active'),
          sql`(COALESCE(json_extract(${knowledgeEntries.stats}, '$.adoptions'), 0) + COALESCE(json_extract(${knowledgeEntries.stats}, '$.applications'), 0)) >= ${minUsage}`
        )
      )
      .orderBy(
        desc(
          sql`(COALESCE(json_extract(${knowledgeEntries.stats}, '$.adoptions'), 0) + COALESCE(json_extract(${knowledgeEntries.stats}, '$.applications'), 0))`
        )
      )
      .limit(limit)
      .all() as Array<{ title: string; category: string; totalUsage: number }>;
  }

  /**
   * 全库生命周期统计 (total / pending / deprecated)
   * 用于知识库生命周期统计。
   */
  async getLifecycleCounts(): Promise<{
    total: number;
    pending: number;
    deprecated: number;
  }> {
    const row = this.#drizzle
      .select({
        total: count(),
        pending:
          sql<number>`SUM(CASE WHEN ${knowledgeEntries.lifecycle} = 'pending' THEN 1 ELSE 0 END)`.as(
            'pending'
          ),
        deprecated:
          sql<number>`SUM(CASE WHEN ${knowledgeEntries.lifecycle} = 'deprecated' THEN 1 ELSE 0 END)`.as(
            'deprecated'
          ),
      })
      .from(knowledgeEntries)
      .get();
    return {
      total: Number(row?.total ?? 0),
      pending: Number(row?.pending ?? 0),
      deprecated: Number(row?.deprecated ?? 0),
    };
  }

  /**
   * 活跃 Recipe 摘要信号。
   */
  async findActiveRecipeSignals(limit: number): Promise<
    Array<{
      id: string;
      title: string;
      knowledgeType: string;
      category: string;
      language: string;
      adoptionCount: number;
      applicationCount: number;
      qualityOverall: number;
      updatedAt: number;
    }>
  > {
    return this.#drizzle
      .select({
        id: knowledgeEntries.id,
        title: knowledgeEntries.title,
        knowledgeType: knowledgeEntries.knowledgeType,
        category: knowledgeEntries.category,
        language: knowledgeEntries.language,
        adoptionCount: sql<number>`json_extract(${knowledgeEntries.stats}, '$.adoptions')`.as(
          'adoptionCount'
        ),
        applicationCount: sql<number>`json_extract(${knowledgeEntries.stats}, '$.applications')`.as(
          'applicationCount'
        ),
        qualityOverall: sql<number>`json_extract(${knowledgeEntries.quality}, '$.overall')`.as(
          'qualityOverall'
        ),
        updatedAt: knowledgeEntries.updatedAt,
      })
      .from(knowledgeEntries)
      .where(eq(knowledgeEntries.lifecycle, 'active'))
      .orderBy(desc(knowledgeEntries.updatedAt))
      .limit(limit)
      .all() as Array<{
      id: string;
      title: string;
      knowledgeType: string;
      category: string;
      language: string;
      adoptionCount: number;
      applicationCount: number;
      qualityOverall: number;
      updatedAt: number;
    }>;
  }

  /**
   * 待审核 Candidate 摘要。
   */
  async findPendingCandidates(limit: number): Promise<
    Array<{
      id: string;
      source: string;
      status: string;
      language: string;
      category: string;
      title: string;
      createdAt: number;
    }>
  > {
    return this.#drizzle
      .select({
        id: knowledgeEntries.id,
        source: knowledgeEntries.source,
        status: knowledgeEntries.lifecycle,
        language: knowledgeEntries.language,
        category: knowledgeEntries.category,
        title: knowledgeEntries.title,
        createdAt: knowledgeEntries.createdAt,
      })
      .from(knowledgeEntries)
      .where(eq(knowledgeEntries.lifecycle, 'pending'))
      .orderBy(desc(knowledgeEntries.createdAt))
      .limit(limit)
      .all() as Array<{
      id: string;
      source: string;
      status: string;
      language: string;
      category: string;
      title: string;
      createdAt: number;
    }>;
  }

  /* ═══ 行 ↔ 实体 映射 ═══════════════════════════════ */

  /** DB Row → KnowledgeEntry (camelCase 列名 = 属性名，直传) */
  _rowToEntity(row: Record<string, unknown>): KnowledgeEntry;
  _rowToEntity(row: null | undefined): null;
  _rowToEntity(row: Record<string, unknown> | null | undefined): KnowledgeEntry | null;
  _rowToEntity(row: Record<string, unknown> | null | undefined): KnowledgeEntry | null {
    if (!row) {
      return null;
    }

    return new KnowledgeEntry({
      ...row,
      // JSON 列需要 parse
      lifecycleHistory: safeJsonParse(row.lifecycleHistory),
      tags: safeJsonParse(row.tags),
      content: safeJsonParse(row.content),
      relations: safeJsonParse(row.relations),
      constraints: safeJsonParse(row.constraints),
      reasoning: safeJsonParse(row.reasoning),
      quality: safeJsonParse(row.quality),
      stats: safeJsonParse(row.stats),
      headers: safeJsonParse(row.headers),
      headerPaths: safeJsonParse(row.headerPaths),
      agentNotes: safeJsonParse(row.agentNotes, null),
      retrievalProfile: safeJsonParse(row.retrievalProfile, null),
      // SQLite INTEGER → boolean
      autoApprovable: !!row.autoApprovable,
      includeHeaders: !!row.includeHeaders,
      // Staging support
      // 原生分页查询使用物理列名，Drizzle 查询使用映射后的属性名。
      stagingDeadline: ((row.stagingDeadline ?? row.staging_deadline) as number) || null,
    });
  }

  /** KnowledgeEntry → DB Row (camelCase 列名 = 属性名，直传) */
  _entityToRow(e: KnowledgeEntry) {
    const now = unixNow();
    return {
      id: e.id,
      title: e.title,
      description: e.description || '',
      lifecycle: e.lifecycle,
      lifecycleHistory: safeJsonStringify(e.lifecycleHistory || [], '[]'),
      autoApprovable: e.autoApprovable ? 1 : 0,
      language: e.language,
      dimensionId: e.dimensionId || '',
      category: e.category,
      kind: e.kind || inferKind(e.knowledgeType),
      knowledgeType: e.knowledgeType || 'code-pattern',
      complexity: e.complexity || 'intermediate',
      scope: e.scope || null,
      difficulty: e.difficulty || null,
      tags: safeJsonStringify(e.tags || [], '[]'),
      trigger: e.trigger || '',
      topicHint: e.topicHint || '',
      whenClause: e.whenClause || '',
      doClause: e.doClause || '',
      dontClause: e.dontClause || '',
      coreCode: e.coreCode || '',
      usageGuide: e.usageGuide || '',
      retrievalProfile: e.retrievalProfile ? safeJsonStringify(e.retrievalProfile) : null,
      content: safeJsonStringify(e.content || {}),
      relations: safeJsonStringify(e.relations || {}),
      constraints: safeJsonStringify(e.constraints || {}),
      reasoning: safeJsonStringify(e.reasoning || {}),
      quality: safeJsonStringify(e.quality || {}),
      stats: safeJsonStringify(e.stats || {}),
      headers: safeJsonStringify(e.headers || [], '[]'),
      headerPaths: safeJsonStringify(e.headerPaths || [], '[]'),
      moduleName: e.moduleName || null,
      includeHeaders: e.includeHeaders ? 1 : 0,
      agentNotes: e.agentNotes ? safeJsonStringify(e.agentNotes) : null,
      aiInsight: e.aiInsight || null,
      reviewedBy: e.reviewedBy || null,
      reviewedAt: e.reviewedAt || null,
      rejectionReason: e.rejectionReason || null,
      source: e.source || 'manual',
      sourceFile: e.sourceFile || null,
      sourceCandidateId: e.sourceCandidateId || null,
      createdBy: e.createdBy || 'system',
      createdAt: e.createdAt || now,
      updatedAt: e.updatedAt || now,
      publishedAt: e.publishedAt || null,
      publishedBy: e.publishedBy || null,
      stagingDeadline: e.stagingDeadline || null,
    };
  }

  /* ═══════════════════════════════════════════════════════
   *  SearchEngine 用同步方法
   *  scope / dimensionId / tags 是过滤事实，四个投影须与 raw adapter 保持一致；
   *  若建索引或增量刷新时先丢字段，后续 hard filter 会把真实命中误删。
   * ═══════════════════════════════════════════════════════ */

  /** 查询所有非 deprecated 条目（buildIndex 用） */
  findNonDeprecatedSync() {
    return this.#drizzle
      .select(knowledgeSearchIndexSelection)
      .from(knowledgeEntries)
      .where(ne(knowledgeEntries.lifecycle, 'deprecated'))
      .all();
  }

  /** LIKE 关键词搜索（_keywordSearch 用） */
  keywordSearchSync(pattern: string, limit: number) {
    return this.#drizzle
      .select({
        id: knowledgeEntries.id,
        title: knowledgeEntries.title,
        description: knowledgeEntries.description,
        language: knowledgeEntries.language,
        dimensionId: knowledgeEntries.dimensionId,
        scope: knowledgeEntries.scope,
        category: knowledgeEntries.category,
        knowledgeType: knowledgeEntries.knowledgeType,
        kind: knowledgeEntries.kind,
        lifecycle: knowledgeEntries.lifecycle,
        content: knowledgeEntries.content,
        tags: knowledgeEntries.tags,
        trigger: knowledgeEntries.trigger,
        headers: knowledgeEntries.headers,
        moduleName: knowledgeEntries.moduleName,
      })
      .from(knowledgeEntries)
      .where(
        and(
          ne(knowledgeEntries.lifecycle, 'deprecated'),
          or(
            sql`${knowledgeEntries.title} LIKE ${pattern} ESCAPE '\\'`,
            sql`${knowledgeEntries.description} LIKE ${pattern} ESCAPE '\\'`,
            sql`${knowledgeEntries.trigger} LIKE ${pattern} ESCAPE '\\'`,
            sql`${knowledgeEntries.content} LIKE ${pattern} ESCAPE '\\'`
          )
        )
      )
      .limit(limit)
      .all();
  }

  /** 按 ID 列表查询详情（_supplementDetails 用） */
  findByIdsDetailSync(ids: string[]) {
    if (ids.length === 0) {
      return [];
    }
    return this.#drizzle
      .select({
        id: knowledgeEntries.id,
        content: knowledgeEntries.content,
        description: knowledgeEntries.description,
        trigger: knowledgeEntries.trigger,
        headers: knowledgeEntries.headers,
        moduleName: knowledgeEntries.moduleName,
        tags: knowledgeEntries.tags,
        language: knowledgeEntries.language,
        dimensionId: knowledgeEntries.dimensionId,
        scope: knowledgeEntries.scope,
        category: knowledgeEntries.category,
        // 语义召回可能未携带这些 facets；正式仓储与 raw 详情投影必须提供同样的过滤事实。
        knowledgeType: knowledgeEntries.knowledgeType,
        kind: knowledgeEntries.kind,
        updatedAt: knowledgeEntries.updatedAt,
        createdAt: knowledgeEntries.createdAt,
        quality: knowledgeEntries.quality,
        stats: knowledgeEntries.stats,
        difficulty: knowledgeEntries.difficulty,
        whenClause: knowledgeEntries.whenClause,
        doClause: knowledgeEntries.doClause,
        lifecycle: knowledgeEntries.lifecycle,
        // G3(2026-07-02)：dontClause 进详情补充——actionHint 拼接 when → do ⚠️ dont，
        // 让禁止性知识进入 prime/search 一跳投影。
        dontClause: knowledgeEntries.dontClause,
      })
      .from(knowledgeEntries)
      .where(and(inArray(knowledgeEntries.id, ids), ne(knowledgeEntries.lifecycle, 'deprecated')))
      .all();
  }

  /** 查询指定时间之后更新的条目（refreshIndex 用） */
  findUpdatedSinceSync(sinceIso: string) {
    // 与 raw SearchRepoAdapter 同口径：秒精度水位必须包含边界秒，索引更新按 id 幂等。
    const sinceEpoch = Math.floor(new Date(sinceIso).getTime() / 1000);
    return this.#drizzle
      .select(knowledgeSearchIndexSelection)
      .from(knowledgeEntries)
      .where(gte(knowledgeEntries.updatedAt, sinceEpoch))
      .all();
  }
}

export default KnowledgeRepositoryImpl;
