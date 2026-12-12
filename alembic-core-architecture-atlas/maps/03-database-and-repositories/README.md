---
topicId: "03"
title: 数据库与仓储
question: 连接成功后还要做什么？
compare:
  - id: case-03-1
    title: 在哪一步失败，会留下什么？
    choices:
      - when: 默认打开成功
        result: 迁移完成后交出连接
        why: 默认打开流程等待版本迁移。仓储随后可以复用同一个连接，读取已建好的表。
        edge: database-open-and-bind/open-migrate
      - when: 打开时迁移失败
        result: 关闭连接并抛出错误
        why: 打开流程负责释放连接。调用方拿不到可用的数据库句柄。
        edge: database-open-and-bind/migration-close
      - when: 批次提交失败
        result: 文件可能已经写成
        why: 文件操作先完成，后续 SQLite 事务失败时文件仍在。读取分歧详情，按条目核对索引。
        edge: knowledge-uow-partial-compensation/UOW-R4
sourcePaths:
  - src/infrastructure/database/DatabaseConnection.ts
  - src/infrastructure/database/PreparedStatementCache.ts
  - src/infrastructure/database/drizzle/index.ts
  - src/infrastructure/database/drizzle/schema.ts
  - src/infrastructure/database/index.ts
  - src/infrastructure/database/migrations/001_initial_schema.ts
  - src/infrastructure/database/migrations/004_evolution_proposals.ts
  - src/infrastructure/database/migrations/005_recipe_source_refs.ts
  - src/infrastructure/database/migrations/006_lifecycle_transition_events.ts
  - src/infrastructure/database/migrations/007_evolution_type_simplification.ts
  - src/infrastructure/database/migrations/008_recipe_warnings.ts
  - src/infrastructure/database/migrations/009_knowledge_dimension_id.ts
  - src/infrastructure/database/migrations/010_source_graph.ts
  - src/infrastructure/database/migrations/011_guard_violations_attribution.ts
  - src/infrastructure/database/migrations/013_git_diff_checkpoints.ts
  - src/infrastructure/database/migrations/014_recipe_source_refs_content_fp.ts
  - src/infrastructure/database/migrations/015_coverage_ledger.ts
  - src/infrastructure/database/migrations/016_deep_mining_rounds_rescan_id.ts
  - src/infrastructure/database/migrations/017_recipe_retrieval_profile.ts
  - src/infrastructure/database/openAlembicDatabase.ts
  - src/repositories.ts
  - src/repository/base/RepositoryBase.ts
  - src/repository/base/index.ts
  - src/repository/code/CodeEntityRepository.ts
  - src/repository/code/index.ts
  - src/repository/index.ts
  - src/repository/knowledge/KnowledgeEdgeRepository.ts
  - src/repository/knowledge/KnowledgeFileStore.ts
  - src/repository/knowledge/KnowledgeRepositoryImpl.ts
  - src/repository/knowledge/KnowledgeUnitOfWork.ts
  - src/repository/knowledge/index.ts
  - src/repository/memory/MemoryRepository.ts
  - src/repository/memory/index.ts
  - src/repository/sync/SyncRepoAdapter.ts
  - src/repository/sync/index.ts
testPaths:
  - test/DatabaseConnectionScopeGuard.test.ts
  - test/DatabaseRepository.test.ts
  - test/FailureSemanticsCO3.test.ts
  - test/MigrationsRerunIdempotency.test.ts
  - test/ProductionPersistenceContracts.test.ts
  - test/PublicDatabaseRepositoryEntrypoints.test.ts
consumerRefs:
  - repository: Alembic
    path: lib/injection/modules/InfraModule.ts
    excerpt: const bundle = createAlembicRepositories(ct.get('database'));
    meaning: 真实 DI 消费公共仓储工厂并缓存 bundle。
risks:
  - WAL 与 busy_timeout 不保证任意并发写永远成功；SQLITE_BUSY 仍向调用者传播。
  - 知识仓储 CRUD 不自动写 Markdown；不能绕过服务层后宣称 file-first 持久化闭环。
diagrams:
  - id: database-open-and-bind
    title: "连接何时可以交给仓储"
    viewType: F1
    description: "打开过程出错会关闭连接并抛出错误。只有正常返回后，宿主才有可以交给仓储的句柄。"
    nodes:
      - id: open
        label: "打开数据库"
        role: service
        path: src/infrastructure/database/openAlembicDatabase.ts
        symbol: openAlembicDatabase
      - id: connection
        label: "取得连接"
        role: storage
        path: src/infrastructure/database/DatabaseConnection.ts
        symbol: DatabaseConnection
      - id: migration
        label: "执行版本迁移"
        role: service
        path: src/infrastructure/database/DatabaseConnection.ts
        symbol: DatabaseConnection
      - id: bundle
        label: "装配仓储"
        role: service
        path: src/repositories.ts
        symbol: createAlembicRepositories
      - id: knowledge
        label: "知识仓储"
        role: storage
        path: src/repository/knowledge/KnowledgeRepositoryImpl.ts
        symbol: KnowledgeRepositoryImpl
      - id: close
        label: "关闭连接并报错"
        role: state
    edges:
      - id: open-connect
        from: open
        to: connection
        label: "连接 SQLite"
        kind: call
        source:
          path: src/infrastructure/database/openAlembicDatabase.ts
          symbol: openAlembicDatabase
          excerpt: const sqlite = await connection.connect();
        test:
          relation: indirect
          path: test/PublicDatabaseRepositoryEntrypoints.test.ts
          caseTitle: opens a migrated SQLite and Drizzle runtime from the stable database facade
          anchorSymbol: runtime
          assertedBehavior: beforeEach 打开真实临时库；case 检查 handle 已开放
          assertionExcerpt: expect(runtime.sqlite.open).toBe(true);
          scenarioKind: positive
          reason: open 在 beforeEach 中执行，case 只观察 runtime，故为间接证据。
      - id: open-migrate
        from: open
        to: migration
        label: "默认等待迁移"
        kind: call
        source:
          path: src/infrastructure/database/openAlembicDatabase.ts
          symbol: openAlembicDatabase
          excerpt: await connection.runMigrations();
        test:
          relation: indirect
          path: test/PublicDatabaseRepositoryEntrypoints.test.ts
          caseTitle: opens a migrated SQLite and Drizzle runtime from the stable database facade
          anchorSymbol: runtime
          assertedBehavior: 默认迁移完成并包含 source_graph 版本
          assertionExcerpt: expect(applied).toContain('010_source_graph');
          scenarioKind: positive
          reason: 迁移由 beforeEach 的 open 间接触发。
      - id: connection-bundle
        from: connection
        to: bundle
        label: "传入可用连接"
        kind: binding
        source:
          path: src/repositories.ts
          symbol: createAlembicRepositories
          excerpt: const { drizzle } = resolveRepositoryDatabase(database);
        test:
          relation: direct
          path: test/PublicDatabaseRepositoryEntrypoints.test.ts
          caseTitle: creates core repositories without exposing schema tables or implementation paths
          anchorSymbol: createAlembicRepositories
          assertedBehavior: 工厂仓储持久化后可回读知识标题
          assertionExcerpt: expect(fetched?.title).toBe('Stable repository factory');
          scenarioKind: positive
      - id: bundle-knowledge
        from: bundle
        to: knowledge
        label: "创建知识仓储"
        kind: call
        source:
          path: src/repositories.ts
          symbol: createAlembicRepositories
          excerpt: "knowledgeRepository: new KnowledgeRepositoryImpl(database, drizzle),"
        test:
          relation: direct
          path: test/PublicDatabaseRepositoryEntrypoints.test.ts
          caseTitle: creates core repositories without exposing schema tables or implementation paths
          anchorSymbol: createAlembicRepositories
          assertedBehavior: 知识仓储来自工厂并可写后读
          assertionExcerpt: expect(fetched?.title).toBe('Stable repository factory');
          scenarioKind: positive
      - id: migration-close
        from: migration
        to: close
        label: "迁移失败"
        kind: recovery
        source:
          path: src/infrastructure/database/openAlembicDatabase.ts
          symbol: openAlembicDatabase
          excerpt: |-
            } catch (error) {
                connection.close();
                throw error;
        test:
          relation: none
          reason: 未在此批定位 open 包装层迁移抛错后的 close spy 断言；迁移重跑测试不能替代这个关闭分支的直接覆盖。
  - id: migration-replay-state
    title: "重启后如何避免重复迁移"
    viewType: R0
    description: "每次执行前先看版本记录。需要执行的变更和对应记录在事务内处理，下一次启动就知道完成到了哪一步。"
    nodes:
      - id: files
        label: 按文件名排序的迁移
        role: state
      - id: known
        label: schema_migrations 已存在
        role: storage
      - id: apply
        label: 单文件事务
        role: service
        path: src/infrastructure/database/DatabaseConnection.ts
        symbol: DatabaseConnection
      - id: record
        label: 变更与版本行一起提交
        role: storage
    edges:
      - id: migration-read-tracking
        from: files
        to: known
        label: 查询版本是否已应用
        kind: call
        source:
          path: src/infrastructure/database/DatabaseConnection.ts
          symbol: DatabaseConnection
          excerpt: .prepare('SELECT version FROM schema_migrations WHERE version = ?')
        test:
          relation: direct
          path: test/MigrationsRerunIdempotency.test.ts
          caseTitle: "full re-run is idempotent: no re-application, no errors, data preserved"
          anchorSymbol: connection
          assertedBehavior: 第二轮保留版本与 applied_at，不重新执行
          assertionExcerpt: expect(secondRun).toEqual(firstRun);
          scenarioKind: positive
      - id: migration-missing-apply
        from: known
        to: apply
        label: 未应用才执行
        kind: state
        source:
          path: src/infrastructure/database/DatabaseConnection.ts
          symbol: DatabaseConnection
          excerpt: if (!applied) {
        test:
          relation: direct
          path: test/MigrationsRerunIdempotency.test.ts
          caseTitle: "partial-failure recovery: lost tracking row + missing table heal on re-run"
          anchorSymbol: connection
          assertedBehavior: 移除表和版本行后显式重跑补回全部版本
          assertionExcerpt: expect(appliedVersions()).toEqual(EXPECTED_VERSIONS);
          scenarioKind: recovery
      - id: migration-transaction-record
        from: apply
        to: record
        label: 事务内写迁移追踪
        kind: call
        source:
          path: src/infrastructure/database/DatabaseConnection.ts
          symbol: DatabaseConnection
          excerpt: "'INSERT OR IGNORE INTO schema_migrations (version, applied_at) VALUES (?, ?)'"
        test:
          relation: direct
          path: test/MigrationsRerunIdempotency.test.ts
          caseTitle: fresh run applies every migration file and creates the core tables
          anchorSymbol: connection
          assertedBehavior: 新库运行产生全部版本行和核心表
          assertionExcerpt: expect(appliedVersions()).toEqual(EXPECTED_VERSIONS);
          scenarioKind: positive
  - id: knowledge-uow-partial-compensation
    title: "文件和数据库不能一起回滚"
    description: "文件操作进行到一半时，工作单元只能尝试有限补偿。若文件全部写成后数据库事务才失败，已写文件仍在，需按条目核对分歧。"
    viewType: R0
    nodes:
      - id: file
        label: 逐个执行文件操作
        role: service
        path: src/repository/knowledge/KnowledgeUnitOfWork.ts
        symbol: KnowledgeUnitOfWork
      - id: partial
        label: 中途文件失败
        role: error
      - id: compensate
        label: 保留write/move，尽力恢复delete
        role: recovery
      - id: tx
        label: 全部文件成功后DB事务
        role: store
      - id: diverge
        label: DivergenceError，文件保留
        role: error
      - id: hint
        label: 显式sync的提示
        role: boundary
    edges:
      - id: UOW-R1
        from: file
        to: partial
        label: 文件port拒绝/null或抛错
        kind: state
        source:
          path: src/repository/knowledge/KnowledgeUnitOfWork.ts
          symbol: KnowledgeUnitOfWork
          excerpt: if (result === null || result === false) {
        test:
          relation: none
          reason: 特定文件port失败有参数化用例；本边未选完整literal对应的直接case。
      - id: UOW-R2
        from: partial
        to: compensate
        label: 自动尝试有限补偿
        kind: call
        source:
          path: src/repository/knowledge/KnowledgeUnitOfWork.ts
          symbol: KnowledgeUnitOfWork
          excerpt: this.#compensateFileOps();
        test:
          relation: none
          reason: 已读补偿实现，但本图不把缺旧快照解释为可验证原子恢复。
      - id: UOW-R3
        from: file
        to: tx
        label: 文件全部返回成功后提交DB
        kind: call
        source:
          path: src/repository/knowledge/KnowledgeUnitOfWork.ts
          symbol: KnowledgeUnitOfWork
          excerpt: this.#drizzle.transaction((tx) => {
        test:
          relation: direct
          path: test/FailureSemanticsCO3.test.ts
          caseTitle: DB transaction failure after file success throws DivergenceError, keeps files
          anchorSymbol: uow
          assertedBehavior: 事务失败保留文件且明确提示sync，未自动调用sync
          assertionExcerpt: expect(divergence.details.reconcileVia).toBe('KnowledgeSyncService.sync');
          scenarioKind: negative
      - id: UOW-R4
        from: tx
        to: diverge
        label: 事务失败保留文件并抛错
        kind: state
        source:
          path: src/repository/knowledge/KnowledgeUnitOfWork.ts
          symbol: KnowledgeUnitOfWork
          excerpt: throw new DivergenceError(
        test:
          relation: direct
          path: test/FailureSemanticsCO3.test.ts
          caseTitle: DB transaction failure after file success throws DivergenceError, keeps files
          anchorSymbol: uow
          assertedBehavior: 事务失败保留文件且明确提示sync，未自动调用sync
          assertionExcerpt: expect(divergence.details.reconcileVia).toBe('KnowledgeSyncService.sync');
          scenarioKind: negative
      - id: UOW-R5
        from: diverge
        to: hint
        label: 错误明细建议，非自动调用
        kind: recovery
        source:
          path: src/repository/knowledge/KnowledgeUnitOfWork.ts
          symbol: KnowledgeUnitOfWork
          excerpt: "reconcileVia: 'KnowledgeSyncService.sync',"
        test:
          relation: direct
          path: test/FailureSemanticsCO3.test.ts
          caseTitle: DB transaction failure after file success throws DivergenceError, keeps files
          anchorSymbol: uow
          assertedBehavior: 事务失败保留文件且明确提示sync，未自动调用sync
          assertionExcerpt: expect(divergence.details.reconcileVia).toBe('KnowledgeSyncService.sync');
          scenarioKind: negative
configPaths:
  - package.json
  - tsconfig.json
  - config/layer-contract.json
  - config/public-api-boundary.json
truthKind: current-code
baselineCommit: 84fa5b47a656e1fc4b0f93a069fc6ecd964f8cc5
reviewDepth: L3
reviewedAt: 2026-12-12
reviewOrigin: plans/review-2026-12-12/depth.md
dependencyGuide:
  title: 连接和仓储怎样共用同一份表定义？
  lead: 沿打开入口和仓储工厂两侧追到 Drizzle。连接管理数据库实例，知识仓储借连接读写记录，两者依赖同一套表定义。
  authority: openAlembicDatabase 默认等待迁移完成。repositories.ts 负责装配，KnowledgeRepositoryImpl 通过 Drizzle 操作 knowledge_entries。同一对文件可同时有普通导入和纯类型导入。
  failure: 迁移失败要关闭连接。另一条失败路径发生在文件已成功、数据库提交失败之后，此时需要检查分歧明细，由调用者安排同步。
  proof: [database-open-and-bind/open-connect, database-open-and-bind/migration-close, knowledge-uow-partial-compensation/UOW-R5]
  files:
    src/infrastructure/database/openAlembicDatabase.ts: [entry, 打开数据库, entry]
    src/infrastructure/database/DatabaseConnection.ts: [store, 管理连接, main]
    src/infrastructure/database/drizzle/index.ts: [store, 绑定表结构, main]
    src/infrastructure/database/drizzle/schema.ts: [domain, 定义数据库表, main]
    src/repositories.ts: [entry, 组装仓储, main]
    src/repository/knowledge/KnowledgeRepositoryImpl.ts: [store, 读写知识条目, main]
    src/repository/sync/SyncRepoAdapter.ts: [store, 适配同步写入, more]
    src/shared/isOwnDevRepo.ts: [shared, 识别开发仓库, more]
    src/shared/PathGuard.ts: [shared, 检查写入目录, more]
    src/shared/WorkspaceResolver.ts: [shared, 解析数据目录, more]
dependencySelection:
  - src/infrastructure/database/openAlembicDatabase.ts
  - src/infrastructure/database/DatabaseConnection.ts
  - src/infrastructure/database/drizzle/index.ts
  - src/infrastructure/database/drizzle/schema.ts
  - src/repositories.ts
  - src/repository/knowledge/KnowledgeRepositoryImpl.ts
  - src/repository/sync/SyncRepoAdapter.ts
  - src/shared/isOwnDevRepo.ts
  - src/shared/PathGuard.ts
  - src/shared/WorkspaceResolver.ts
sourceFingerprint: 6e83cbd22c6d89ec6fc4ed4b25c4029f5670fc12decd2f10804e001181fe9f83
contextFingerprint: 90b7817bd6c94ac6fe43497676fd61be99de5f197e4a241eb581e405a6b3f6ba
moduleDetails:
  - name: openAlembicDatabase：成功对象与失败清理的边界
    entry:
      path: src/infrastructure/database/openAlembicDatabase.ts
      symbol: openAlembicDatabase
      excerpt: const sqlite = await connection.connect();
    input: 数据库path、可选resolver、runMigrations
    output: 含connection/sqlite/drizzle/migrated/close的runtime
    calls: createDatabaseConnection → connect → 默认runMigrations → getDrizzle
    sideEffects: 打开文件和native handle；迁移失败catch关闭连接
    limits: connect发生在包装层try之前，其局部初始化清理由DatabaseConnection负责；runMigrations=false不证明schema就绪。
    id: M03-01
    aliases:
      - openalembicdatabase成功对象与失败清理的边界
    graphRefs: []
    failureRefs:
      - F03-migration-open-failure
    apiRefs:
      - ./database
  - name: DatabaseConnection：路径、WAL、活动句柄登记
    entry:
      path: src/infrastructure/database/DatabaseConnection.ts
      symbol: DatabaseConnection
      excerpt: database.pragma('busy_timeout = 3000');
    input: config.path、可选WorkspaceResolver
    output: 连接后的SQLite/Drizzle与active-root登记
    calls: guard检查/排除项目分支 → new Database → PRAGMA → initDrizzle → canonicalDatabaseRoot →
      ACTIVE_DATABASE_CONNECTIONS_BY_ROOT
    sideEffects: 创建DB目录/文件，登记dataRoot白名单与连接；close移除登记并关闭native handle
    limits: 本层配置WAL和3s锁等待；无应用级backoff。重复connect拒绝；显式close后可重连。
    id: M03-02
    aliases:
      - databaseconnection路径wal活动句柄登记
    graphRefs: []
    failureRefs: []
    apiRefs:
      - .
      - ./database
      - ./infrastructure/database
  - name: Migration runner：逐文件事务和版本行
    entry:
      path: src/infrastructure/database/DatabaseConnection.ts
      symbol: DatabaseConnection
      excerpt: const runMigration = db.transaction(() => {
    input: 已连接DB、按文件名排序的迁移目录
    output: 完成各文件schema变更与schema_migrations记录
    calls: listMigrationFiles → SELECT version → import/读取SQL → db.transaction → INSERT tracking →
      runMigration
    sideEffects: 仅未记录版本执行；每一文件独立提交
    limits: 允许历史编号缺口；不是全迁移整体原子提交，失败之前完成的版本不会自动回滚。
    id: M03-03
    aliases:
      - migration-runner逐文件事务和版本行
    graphRefs: []
    failureRefs: []
    apiRefs:
      - .
      - ./database
      - ./infrastructure/database
  - name: PreparedStatementCache：每连接LRU
    entry:
      path: src/infrastructure/database/PreparedStatementCache.ts
      symbol: prepareCached
      excerpt: cache.delete(oldest);
    input: 连接对象与完整SQL字符串
    output: 复用的statement或新prepare的statement
    calls: WeakMap连接隔离 → cache命中触新 → db.prepare → 最旧项逐出
    sideEffects: 进程内128项/连接缓存，无持久化
    limits: bindings不进入cache key；不同连接不共享statement；prepare失败不会缓存错误结果。
    id: M03-04
    aliases:
      - preparedstatementcache每连接lru
    graphRefs: []
    failureRefs: []
    apiRefs: []
  - name: createAlembicRepositories：让Core持有表装配
    entry:
      path: src/repositories.ts
      symbol: createAlembicRepositories
      excerpt: const { drizzle } = resolveRepositoryDatabase(database);
    input: 暴露getDb/getDrizzle的connected handle
    output: 知识/图/生成/记忆/会话等repository bundle
    calls: resolveRepositoryDatabase验证 → 各repository构造器
    sideEffects: 仅绑定仓储对象；实际SQL随方法调用发生
    limits: 不连接数据库、不自动迁移、也不替代业务service的file-first写链。
    id: M03-05
    aliases:
      - createalembicrepositories让core持有表装配
    graphRefs: []
    failureRefs: []
    apiRefs:
      - ./repositories
  - name: KnowledgeUnitOfWork：文件批次和SQLite事务协调
    entry:
      path: src/repository/knowledge/KnowledgeUnitOfWork.ts
      symbol: KnowledgeUnitOfWork
      excerpt: this.#compensateFileOps();
    input: 显式注册的文件操作与DB变更回调
    output: 成功时dbCommitted=true和完成数；失败为FileWriteError/DivergenceError
    calls: 逐个#executeFileOp → 失败有限补偿；全部文件成功 → drizzle.transaction逐个change
    sideEffects: 已完成write/move保留；已删文件尽力persist恢复；commit/rollback清空待办
    limits: rollback只清pending，不撤销已经提交效果；补偿不恢复覆盖写旧字节，sync字符串仅为显式修复指引。
    id: M03-06
    aliases:
      - knowledgeunitofwork文件批次和sqlite事务协调
    graphRefs: []
    failureRefs:
      - F03-uow-divergence
    apiRefs:
      - ./repository
  - name: RawDbSyncAdapter：同步写表与审计严格失败
    entry:
      path: src/repository/sync/SyncRepoAdapter.ts
      symbol: RawDbSyncAdapter
      excerpt: const updateCols = cols.filter((c) => !['id', 'createdBy', 'createdAt'].includes(c));
    input: raw DB与列名/条目ID
    output: UPSERT/audit statement、存在性、sourceFile行、deprecate效果
    calls: prepare SQL → 同步run/get/all
    sideEffects: UPSERT保留初始id/createdBy/createdAt；审计prepare失败抛PersistenceError
    limits: 它只负责SQL持久化，不解析Markdown，也不自行启动sync扫描或错误重试。
    id: M03-07
    aliases:
      - rawdbsyncadapter同步写表与审计严格失败
    graphRefs:
      - knowledge-recovery
      - r3-authoring-and-sync-effects
    failureRefs:
      - F03-audit-prepare
    apiRefs:
      - ./repositories
      - ./repository
      - ./repository/sync
      - ./repository/sync/*
failureModes:
  - id: F03-double-connect
    trigger: 同一DatabaseConnection已有db或已登记root再次connect
    remainingState: 第一个handle仍有效，未用第二个覆盖引用
    automaticAction: 记录拒绝并抛ALEMBIC_DATABASE_ALREADY_CONNECTED
    explicitRecovery: 显式close当前实例，再connect以取得新handle
    stopCondition: 旧handle生命周期未结束不得开启第二个
    source:
      path: src/infrastructure/database/DatabaseConnection.ts
      symbol: DatabaseConnection
      excerpt: throw new Error('ALEMBIC_DATABASE_ALREADY_CONNECTED');
    test:
      relation: direct
      path: test/ProductionPersistenceContracts.test.ts
      caseTitle: rejects a second active native handle on one public DatabaseConnection
      anchorSymbol: connection
      assertedBehavior: 再次connect被拒绝且旧preparedRead仍可读
      assertionExcerpt: await expect(connection.connect()).rejects.toThrow('ALEMBIC_DATABASE_ALREADY_CONNECTED');
      scenarioKind: negative
    aliases:
      - f03-double-connect--同一databaseconnection已有db或已登记root再次connect
    moduleRefs: []
    graphRefs: []
    apiRefs:
      - .
      - ./database
      - ./infrastructure/database
  - id: F03-connect-init-failure
    trigger: native Database已打开，但PRAGMA/Drizzle/root登记前初始化失败
    remainingState: 未发布this.db/this.drizzle；本地native handle应关闭；已创建的目录/DB文件可保留
    automaticAction: catch检查database.open后close并重抛
    explicitRecovery: 修复实际初始化原因后由调用者重新connect；不会删库重建
    stopCondition: 初始化未完整发布时不得把该对象交给仓储
    source:
      path: src/infrastructure/database/DatabaseConnection.ts
      symbol: DatabaseConnection
      excerpt: |-
        if (database.open) {
                database.close();
              }
    test:
      relation: none
      reason: 此批未定位PRAGMA/initDrizzle失败注入后的native-close直接断言；明确这里只是代码清理路径。
    aliases:
      - f03-connect-init-failure--native-database已打开但pragmadrizzleroot登记前初始化失败
    moduleRefs: []
    graphRefs: []
    apiRefs:
      - .
      - ./database
      - ./infrastructure/database
  - id: F03-migration-open-failure
    trigger: open包装层默认迁移调用拒绝
    remainingState: 此前已提交migration保留；本次失败文件事务由SQLite处理；runtime未返回
    automaticAction: open catch关闭连接并重抛原错误
    explicitRecovery: 修复迁移/schema问题后显式重新open/runMigrations；按tracking跳过已完成版本
    stopCondition: 不得把连上SQLite等同迁移完成
    source:
      path: src/infrastructure/database/openAlembicDatabase.ts
      symbol: openAlembicDatabase
      excerpt: |-
        } catch (error) {
            connection.close();
            throw error;
    test:
      relation: none
      reason: 重跑幂等测试覆盖tracking恢复；未定位包装层迁移拒绝时close spy用例，故不借它冒充直接覆盖。
    aliases:
      - f03-migration-open-failure--open包装层默认迁移调用拒绝
    moduleRefs:
      - M03-01
    graphRefs: []
    apiRefs:
      - ./database
  - id: F03-scope-root-lost
    trigger: ProjectScope成员解析到被排除的源码根，而非有效dataRoot
    remainingState: 未打开或重定向到临时dev DB
    automaticAction: 抛带Space dataRoot lost upstream说明的错误
    explicitRecovery: 宿主修复resolver/scope数据根传递，再显式connect
    stopCondition: 不能静默写临时库让多根任务继续
    source:
      path: src/infrastructure/database/DatabaseConnection.ts
      symbol: DatabaseConnection
      excerpt: "'Space dataRoot lost upstream.'"
    test:
      relation: direct
      path: test/DatabaseConnectionScopeGuard.test.ts
      caseTitle: throws instead of redirecting a project-scope member write to the dev tmp DB
      anchorSymbol: connection
      assertedBehavior: 错误scope路径被拒绝且源码根下未创建数据库
      assertionExcerpt: expect(existsSync(path.join(memberRoot, '.asd', 'alembic.db'))).toBe(false);
      scenarioKind: negative
    aliases:
      - f03-scope-root-lost--projectscope成员解析到被排除的源码根而非有效dataroot
    moduleRefs: []
    graphRefs: []
    apiRefs:
      - .
      - ./database
      - ./infrastructure/database
  - id: F03-uow-divergence
    trigger: 文件全部完成后SQLite事务抛错，包括SQLITE_BUSY
    remainingState: 文件真相保留；DB事务未提交；pending数组清空
    automaticAction: 记录分歧/忙码，抛DivergenceError；没有自动sync或应用重试
    explicitRecovery: 调用者检查文件真相并显式运行KnowledgeSyncService.sync对齐DB
    stopCondition: 异常不得被解释为写成功，也不得删已写真相充当回滚
    source:
      path: src/repository/knowledge/KnowledgeUnitOfWork.ts
      symbol: KnowledgeUnitOfWork
      excerpt: "'Knowledge files persisted but DB commit failed — run knowledge sync to rebuild DB rows
        from files'"
    test:
      relation: direct
      path: test/FailureSemanticsCO3.test.ts
      caseTitle: DB transaction failure after file success throws DivergenceError, keeps files
      anchorSymbol: uow
      assertedBehavior: 事务失败保留文件且明确提示sync，未自动调用sync
      assertionExcerpt: expect(divergence.details.reconcileVia).toBe('KnowledgeSyncService.sync');
      scenarioKind: negative
    aliases:
      - f03-uow-divergence--文件全部完成后sqlite事务抛错包括sqlite_busy
    moduleRefs:
      - M03-06
    graphRefs: []
    apiRefs:
      - ./repository
  - id: F03-audit-prepare
    trigger: audit_logs缺失等导致审计INSERT prepare失败
    remainingState: 未返回可忽略的null，调用方收到持久化错误
    automaticAction: 包装成PersistenceError，details保留operation/table
    explicitRecovery: 修复数据库schema/句柄后由调用者重试相应sync；adapter不自动跑迁移
    stopCondition: 审计不可写时不能声称同步写入链无损完成
    source:
      path: src/repository/sync/SyncRepoAdapter.ts
      symbol: RawDbSyncAdapter
      excerpt: "{ operation: 'audit-insert-prepare', table: 'audit_logs' }"
    test:
      relation: direct
      path: test/FailureSemanticsCO3.test.ts
      caseTitle: prepare failure throws PersistenceError instead of returning null
      anchorSymbol: adapter
      assertedBehavior: 审计prepare错误被类型化，不静默丢失
      assertionExcerpt: expect((caught as PersistenceError).details.operation).toBe('audit-insert-prepare');
      scenarioKind: negative
    aliases:
      - f03-audit-prepare--audit_logs缺失等导致审计insert-prepare失败
    moduleRefs:
      - M03-07
    graphRefs: []
    apiRefs:
      - ./repositories
      - ./repository
      - ./repository/sync
      - ./repository/sync/*
---

打开数据库和让业务能够查询是两步。第一次使用时需要建表，旧版本升级时需要迁移。仓储负责用准备好的连接读写具体记录。

默认打开流程等待迁移完成，再把连接交给调用方。只有显式关闭迁移时才会跳过这一步。调用方还负责在不再使用时释放连接。

<!-- atlas:decision -->

## 两种事务边界，决定了两种恢复方法

数据库迁移按文件去掉扩展名得到版本。打开时先查 `schema_migrations`，只有未登记的版本才执行。迁移逻辑与版本登记在**同一份迁移的事务**内完成。因此第三份迁移失败时，前两份已经成功的版本仍然可能存在。下次打开会逐个核对记录。[迁移追踪](#e-migration-replay-state--migration-transaction-record)

批量知识写入则要同时面对文件和 SQLite。`KnowledgeUnitOfWork` 先执行文件操作。若中途失败，它会反向遍历已经完成的操作。

| 已执行的操作 | 补偿时能做什么 |
| --- | --- |
| 写入或覆盖 | 保留现有文件。缺少覆盖前的快照，删掉它也可能删掉原有知识 |
| 删除 | 尝试用该条目的内容重新持久化，补偿本身也可能失败 |
| 移动 | 记录无法自动撤回的情况，留待核对 |

若文件全部成功而数据库事务失败，走[文件与索引分歧](#e-knowledge-uow-partial-compensation--UOW-R4)。单条异步写入另由 [commitKnowledgeWrite](../10-knowledge-authoring-persistence/README.md#e-knowledge-create--KW-03) 协调，不应拿批次补偿规则推断它自动回滚。

### 复用一条 SQL 的条件

[预编译语句缓存](#m-M03-04)按连接对象和完整 SQL 字符串查找，参数值不参与键的计算。同一连接上的两次参数化查询可以复用已经编译的语句，但仍然要各自执行。另一个连接即便打开同一文件也不会共用这条语句。

每个连接最多缓存 **128 条**。命中时会把这一项放到队尾。加入第 129 个不同的 SQL 时，淘汰最久未使用的项。这里缓存的是预编译语句，查询返回的数据不在缓存中。

<!-- atlas:detail -->

## 实现与调用边界

`openAlembicDatabase` 返回一组可配合使用的对象。需要执行原始 SQL 时使用 `sqlite`，需要基于表结构的查询时用 `drizzle`，装配仓储则把 `connection` 传给 `createAlembicRepositories`。主应用在 `InfraModule` 里缓存这组仓储。不能仅凭构造了一个仓储判断迁移已经完成。

### 连接何时可用

1. `connect` 拒绝在同一个活动实例上再次连接。注入工作区解析器时优先采用数据根，相对数据库路径才以这个根为基准展开。
2. 如果最终根目录属于排除项目，带项目范围的连接会报告数据根丢失并停止。普通排除项目则有临时库重定向路径。因此两个宿主使用同一相对路径，未必会打开同一个文件。
3. 初始化设置 WAL、外键检查和 3 秒的忙等待。忙等待给持锁者留出释放时间，不代表应用层会重试整批操作。Drizzle 初始化和根目录登记完成后，连接对象才对外可用。
4. 默认等待数据库迁移。跳过迁移时，`migrated` 为 false。已打开的连接在迁移阶段抛错时由打开流程关闭。连接阶段本身发生的局部初始化错误，则由 `DatabaseConnection` 清理。

### 哪些东西可以重建

配有文件存储时，知识正文与状态先写 Markdown，数据库中的对应知识行可走同步路径恢复。提案、覆盖记录、会话和源码代际各有自己的存储与恢复条件。重新扫描知识文件无法恢复整个数据库。

关闭连接会关闭原生句柄、清空该实例的数据库和 Drizzle 引用，并移除活动根登记。私有版本另有根目录撤销逻辑。语句缓存按连接对象隔离，关闭过程没有调用测试用的缓存重置函数。

## 视图与术语

[连接与迁移](#graph-database-open-and-bind)说明如何取得可用连接。[迁移版本表](#graph-migration-replay-state)说明重开时如何跳过已执行项。[文件补偿](#graph-knowledge-uow-partial-compensation)回答失败后哪些内容仍可能留在磁盘。

## 模块协作与恢复边界深化

排查打开失败先确认实际数据根和最后一次登记的迁移版本。排查知识批次失败则先读失败类型。文件阶段的错误需要核对已完成操作和补偿结果。数据库阶段的分歧需要查条目 ID、源文件和修复入口。`reconcileVia` 提供恢复方法的名称，调用方仍需自己决定何时执行。

<!-- atlas:generated:start -->

<a id="case-03-1"></a>

## 情境对照 · 在哪一步失败，会留下什么？

| 条件 | 结果 | 如何理解 | 依据 |
| --- | --- | --- | --- |
| 默认打开成功 | 迁移完成后交出连接 | 默认打开流程等待版本迁移。仓储随后可以复用同一个连接，读取已建好的表。 | [open-migrate](#e-database-open-and-bind--open-migrate) |
| 打开时迁移失败 | 关闭连接并抛出错误 | 打开流程负责释放连接。调用方拿不到可用的数据库句柄。 | [migration-close](#e-database-open-and-bind--migration-close) |
| 批次提交失败 | 文件可能已经写成 | 文件操作先完成，后续 SQLite 事务失败时文件仍在。读取分歧详情，按条目核对索引。 | [UOW-R4](#e-knowledge-uow-partial-compensation--UOW-R4) |

## 功能单元与调用接缝

各单元按真实入口拆分职责；门面暴露、内部调用和宿主装配是不同关系。关联图提供相邻阅读上下文，故障产生位置以条目源码为准。

<a id="m-M03-01" class="stable-anchor"></a>
<a id="openalembicdatabase成功对象与失败清理的边界" class="stable-anchor"></a>

### openAlembicDatabase：成功对象与失败清理的边界

入口：`src/infrastructure/database/openAlembicDatabase.ts#openAlembicDatabase`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | 数据库path、可选resolver、runMigrations |
| 输出 | 含connection/sqlite/drizzle/migrated/close的runtime |
| 后续调用 / 绑定 | createDatabaseConnection → connect → 默认runMigrations → getDrizzle |
| 状态与副作用 | 打开文件和native handle；迁移失败catch关闭连接 |
| 能力边界 | connect发生在包装层try之前，其局部初始化清理由DatabaseConnection负责；runMigrations=false不证明schema就绪。 |

关联：[F03-migration-open-failure · open包装层默认迁移调用拒绝](README.md#f-F03-migration-open-failure) · 包入口 [@alembic/core/database](../../data/public-api.json)

<a id="m-M03-02" class="stable-anchor"></a>
<a id="databaseconnection路径wal活动句柄登记" class="stable-anchor"></a>

### DatabaseConnection：路径、WAL、活动句柄登记

入口：`src/infrastructure/database/DatabaseConnection.ts#DatabaseConnection`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | config.path、可选WorkspaceResolver |
| 输出 | 连接后的SQLite/Drizzle与active-root登记 |
| 后续调用 / 绑定 | guard检查/排除项目分支 → new Database → PRAGMA → initDrizzle → canonicalDatabaseRoot → ACTIVE_DATABASE_CONNECTIONS_BY_ROOT |
| 状态与副作用 | 创建DB目录/文件，登记dataRoot白名单与连接；close移除登记并关闭native handle |
| 能力边界 | 本层配置WAL和3s锁等待；无应用级backoff。重复connect拒绝；显式close后可重连。 |

关联：未声明跨项关联 · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/database](../../data/public-api.json)、[@alembic/core/infrastructure/database](../../data/public-api.json)

<a id="m-M03-03" class="stable-anchor"></a>
<a id="migration-runner逐文件事务和版本行" class="stable-anchor"></a>

### Migration runner：逐文件事务和版本行

入口：`src/infrastructure/database/DatabaseConnection.ts#DatabaseConnection`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | 已连接DB、按文件名排序的迁移目录 |
| 输出 | 完成各文件schema变更与schema_migrations记录 |
| 后续调用 / 绑定 | listMigrationFiles → SELECT version → import/读取SQL → db.transaction → INSERT tracking → runMigration |
| 状态与副作用 | 仅未记录版本执行；每一文件独立提交 |
| 能力边界 | 允许历史编号缺口；不是全迁移整体原子提交，失败之前完成的版本不会自动回滚。 |

关联：未声明跨项关联 · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/database](../../data/public-api.json)、[@alembic/core/infrastructure/database](../../data/public-api.json)

<a id="m-M03-04" class="stable-anchor"></a>
<a id="preparedstatementcache每连接lru" class="stable-anchor"></a>

### PreparedStatementCache：每连接LRU

入口：`src/infrastructure/database/PreparedStatementCache.ts#prepareCached`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | 连接对象与完整SQL字符串 |
| 输出 | 复用的statement或新prepare的statement |
| 后续调用 / 绑定 | WeakMap连接隔离 → cache命中触新 → db.prepare → 最旧项逐出 |
| 状态与副作用 | 进程内128项/连接缓存，无持久化 |
| 能力边界 | bindings不进入cache key；不同连接不共享statement；prepare失败不会缓存错误结果。 |

关联：未声明跨项关联

<a id="m-M03-05" class="stable-anchor"></a>
<a id="createalembicrepositories让core持有表装配" class="stable-anchor"></a>

### createAlembicRepositories：让Core持有表装配

入口：`src/repositories.ts#createAlembicRepositories`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | 暴露getDb/getDrizzle的connected handle |
| 输出 | 知识/图/生成/记忆/会话等repository bundle |
| 后续调用 / 绑定 | resolveRepositoryDatabase验证 → 各repository构造器 |
| 状态与副作用 | 仅绑定仓储对象；实际SQL随方法调用发生 |
| 能力边界 | 不连接数据库、不自动迁移、也不替代业务service的file-first写链。 |

关联：未声明跨项关联 · 包入口 [@alembic/core/repositories](../../data/public-api.json)

<a id="m-M03-06" class="stable-anchor"></a>
<a id="knowledgeunitofwork文件批次和sqlite事务协调" class="stable-anchor"></a>

### KnowledgeUnitOfWork：文件批次和SQLite事务协调

入口：`src/repository/knowledge/KnowledgeUnitOfWork.ts#KnowledgeUnitOfWork`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | 显式注册的文件操作与DB变更回调 |
| 输出 | 成功时dbCommitted=true和完成数；失败为FileWriteError/DivergenceError |
| 后续调用 / 绑定 | 逐个#executeFileOp → 失败有限补偿；全部文件成功 → drizzle.transaction逐个change |
| 状态与副作用 | 已完成write/move保留；已删文件尽力persist恢复；commit/rollback清空待办 |
| 能力边界 | rollback只清pending，不撤销已经提交效果；补偿不恢复覆盖写旧字节，sync字符串仅为显式修复指引。 |

关联：[F03-uow-divergence · 文件全部完成后SQLite事务抛错，包括SQLITE_BUSY](README.md#f-F03-uow-divergence) · 包入口 [@alembic/core/repository](../../data/public-api.json)

<a id="m-M03-07" class="stable-anchor"></a>
<a id="rawdbsyncadapter同步写表与审计严格失败" class="stable-anchor"></a>

### RawDbSyncAdapter：同步写表与审计严格失败

入口：`src/repository/sync/SyncRepoAdapter.ts#RawDbSyncAdapter`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | raw DB与列名/条目ID |
| 输出 | UPSERT/audit statement、存在性、sourceFile行、deprecate效果 |
| 后续调用 / 绑定 | prepare SQL → 同步run/get/all |
| 状态与副作用 | UPSERT保留初始id/createdBy/createdAt；审计prepare失败抛PersistenceError |
| 能力边界 | 它只负责SQL持久化，不解析Markdown，也不自行启动sync扫描或错误重试。 |

关联：[在哪一步失败，决定怎样恢复](../10-knowledge-authoring-persistence/README.md#graph-knowledge-recovery) · [校验、创建和后续维护各确认什么](../10-knowledge-authoring-persistence/README.md#graph-r3-authoring-and-sync-effects) · [F03-audit-prepare · audit_logs缺失等导致审计INSERT prepare失败](README.md#f-F03-audit-prepare) · 包入口 [@alembic/core/repositories](../../data/public-api.json)、[@alembic/core/repository](../../data/public-api.json)、[@alembic/core/repository/sync](../../data/public-api.json)、[@alembic/core/repository/sync/*](../../data/public-api.json)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 需要修复或手改同步时，显式扫描 Markdown](../../journeys/j01.md#J01-05)


## 生成的图与逐边依据

此区域由同页结构化图模型生成；请修改 frontmatter，再显式运行 `npm run inventory:write`，不要单独修改表格或 Mermaid。

<a id="graph-database-open-and-bind"></a>

### 连接何时可以交给仓储

图 ID：`database-open-and-bind` · F1 · 打开过程出错会关闭连接并抛出错误。只有正常返回后，宿主才有可以交给仓储的句柄。

```mermaid
flowchart TD
accTitle: 连接何时可以交给仓储
accDescr: 打开过程出错会关闭连接并抛出错误。只有正常返回后，宿主才有可以交给仓储的句柄。
n0["打开数据库"]
n1["取得连接"]
n2["执行版本迁移"]
n3["装配仓储"]
n4["知识仓储"]
n5["关闭连接并报错"]
n0 e0@-->|"连接 SQLite"| n1
n0 e1@-->|"默认等待迁移"| n2
n1 e2@-->|"传入可用连接"| n3
n3 e3@-->|"创建知识仓储"| n4
n2 e4@-->|"迁移失败"| n5
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-database-open-and-bind--open-connect"></a>open-connect | 连接 SQLite | `src/infrastructure/database/openAlembicDatabase.ts#openAlembicDatabase` | indirect | opens a migrated SQLite and Drizzle runtime from the stable database facade |  |
| <a id="e-database-open-and-bind--open-migrate"></a>open-migrate | 默认等待迁移 | `src/infrastructure/database/openAlembicDatabase.ts#openAlembicDatabase` | indirect | opens a migrated SQLite and Drizzle runtime from the stable database facade |  |
| <a id="e-database-open-and-bind--connection-bundle"></a>connection-bundle | 传入可用连接 | `src/repositories.ts#createAlembicRepositories` | direct | creates core repositories without exposing schema tables or implementation paths |  |
| <a id="e-database-open-and-bind--bundle-knowledge"></a>bundle-knowledge | 创建知识仓储 | `src/repositories.ts#createAlembicRepositories` | direct | creates core repositories without exposing schema tables or implementation paths |  |
| <a id="e-database-open-and-bind--migration-close"></a>migration-close | 迁移失败 | `src/infrastructure/database/openAlembicDatabase.ts#openAlembicDatabase` | none | 未在此批定位 open 包装层迁移抛错后的 close spy 断言；迁移重跑测试不能替代这个关闭分支的直接覆盖。 |  |

<a id="graph-migration-replay-state"></a>

### 重启后如何避免重复迁移

图 ID：`migration-replay-state` · R0 · 每次执行前先看版本记录。需要执行的变更和对应记录在事务内处理，下一次启动就知道完成到了哪一步。

```mermaid
flowchart TD
accTitle: 重启后如何避免重复迁移
accDescr: 每次执行前先看版本记录。需要执行的变更和对应记录在事务内处理，下一次启动就知道完成到了哪一步。
n0["按文件名排序的迁移"]
n1["schema_migrations 已存在"]
n2["单文件事务"]
n3["变更与版本行一起提交"]
n0 e0@-->|"查询版本是否已应用"| n1
n1 e1@-->|"未应用才执行"| n2
n2 e2@-->|"事务内写迁移追踪"| n3
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-migration-replay-state--migration-read-tracking"></a>migration-read-tracking | 查询版本是否已应用 | `src/infrastructure/database/DatabaseConnection.ts#DatabaseConnection` | direct | full re-run is idempotent: no re-application, no errors, data preserved |  |
| <a id="e-migration-replay-state--migration-missing-apply"></a>migration-missing-apply | 未应用才执行 | `src/infrastructure/database/DatabaseConnection.ts#DatabaseConnection` | direct | partial-failure recovery: lost tracking row + missing table heal on re-run |  |
| <a id="e-migration-replay-state--migration-transaction-record"></a>migration-transaction-record | 事务内写迁移追踪 | `src/infrastructure/database/DatabaseConnection.ts#DatabaseConnection` | direct | fresh run applies every migration file and creates the core tables |  |

<a id="graph-knowledge-uow-partial-compensation"></a>

### 文件和数据库不能一起回滚

图 ID：`knowledge-uow-partial-compensation` · R0 · 文件操作进行到一半时，工作单元只能尝试有限补偿。若文件全部写成后数据库事务才失败，已写文件仍在，需按条目核对分歧。

```mermaid
flowchart TD
accTitle: 文件和数据库不能一起回滚
accDescr: 文件操作进行到一半时，工作单元只能尝试有限补偿。若文件全部写成后数据库事务才失败，已写文件仍在，需按条目核对分歧。
n0["逐个执行文件操作"]
n1["中途文件失败"]
n2["保留write/move，尽力恢复delete"]
n3["全部文件成功后DB事务"]
n4["DivergenceError，文件保留"]
n5["显式sync的提示"]
n0 e0@-->|"文件port拒绝/null或抛错"| n1
n1 e1@-->|"自动尝试有限补偿"| n2
n0 e2@-->|"文件全部返回成功后提交DB"| n3
n3 e3@-->|"事务失败保留文件并抛错"| n4
n4 e4@-->|"错误明细建议，非自动调用"| n5
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
class n1 error
class n2 error
class n3 store
class n4 error
class n5 host
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-knowledge-uow-partial-compensation--UOW-R1"></a>UOW-R1 | 文件port拒绝/null或抛错 | `src/repository/knowledge/KnowledgeUnitOfWork.ts#KnowledgeUnitOfWork` | none | 特定文件port失败有参数化用例；本边未选完整literal对应的直接case。 |  |
| <a id="e-knowledge-uow-partial-compensation--UOW-R2"></a>UOW-R2 | 自动尝试有限补偿 | `src/repository/knowledge/KnowledgeUnitOfWork.ts#KnowledgeUnitOfWork` | none | 已读补偿实现，但本图不把缺旧快照解释为可验证原子恢复。 |  |
| <a id="e-knowledge-uow-partial-compensation--UOW-R3"></a>UOW-R3 | 文件全部返回成功后提交DB | `src/repository/knowledge/KnowledgeUnitOfWork.ts#KnowledgeUnitOfWork` | direct | DB transaction failure after file success throws DivergenceError, keeps files |  |
| <a id="e-knowledge-uow-partial-compensation--UOW-R4"></a>UOW-R4 | 事务失败保留文件并抛错 | `src/repository/knowledge/KnowledgeUnitOfWork.ts#KnowledgeUnitOfWork` | direct | DB transaction failure after file success throws DivergenceError, keeps files |  |
| <a id="e-knowledge-uow-partial-compensation--UOW-R5"></a>UOW-R5 | 错误明细建议，非自动调用 | `src/repository/knowledge/KnowledgeUnitOfWork.ts#KnowledgeUnitOfWork` | direct | DB transaction failure after file success throws DivergenceError, keeps files |  |

<a id="graph-dependencies-03"></a>

### 文件依赖精选 · 静态关系

图 ID：`dependencies-03` · F0 · 显式选择集内的实际导入；类型边不代表运行调用，动态未知保留在全量索引。

**连接和仓储怎样共用同一份表定义？**

沿打开入口和仓储工厂两侧追到 Drizzle。连接管理数据库实例，知识仓储借连接读写记录，两者依赖同一套表定义。

openAlembicDatabase 默认等待迁移完成。repositories.ts 负责装配，KnowledgeRepositoryImpl 通过 Drizzle 操作 knowledge_entries。同一对文件可同时有普通导入和纯类型导入。

迁移失败要关闭连接。另一条失败路径发生在文件已成功、数据库提交失败之后，此时需要检查分歧明细，由调用者安排同步。

[open-connect](#e-database-open-and-bind--open-connect) · [migration-close](#e-database-open-and-bind--migration-close) · [UOW-R5](#e-knowledge-uow-partial-compensation--UOW-R5)

```mermaid
flowchart TD
accTitle: 文件依赖精选 · 静态关系
accDescr: 显式选择集内的实际导入；类型边不代表运行调用，动态未知保留在全量索引。
n0["database/openAlembicDatabase.ts"]
n1["database/DatabaseConnection.ts"]
n2["drizzle/index.ts"]
n3["drizzle/schema.ts"]
n4["src/repositories.ts"]
n5["knowledge/KnowledgeRepositoryImpl.ts"]
n6["sync/SyncRepoAdapter.ts"]
n7["shared/isOwnDevRepo.ts"]
n8["shared/PathGuard.ts"]
n9["shared/WorkspaceResolver.ts"]
n1 e0@-->|"值导入"| n7
n1 e1@-->|"值导入"| n8
n1 e2@-->|"类型导入"| n9
n1 e3@-->|"混合导入"| n2
n2 e4@-->|"值导入"| n3
n0 e5@-->|"类型导入"| n9
n0 e6@-->|"混合导入"| n1
n0 e7@-->|"类型导入"| n2
n4 e8@-->|"值导入"| n5
n4 e9@-->|"混合导入"| n6
n5 e10@-->|"类型导入"| n2
n5 e11@-->|"值导入"| n2
n5 e12@-->|"值导入"| n3
n8 e13@-->|"值导入"| n7
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
class n0 store
class n1 store
class n2 store
class n3 store
class n4 store
class n5 store
class n6 store
class n7 store
class n8 store
class n9 store
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-dependencies-03--dep-03-0"></a>dep-03-0 | 值导入 | `src/infrastructure/database/DatabaseConnection.ts:9 → src/shared/isOwnDevRepo.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-03--dep-03-1"></a>dep-03-1 | 值导入 | `src/infrastructure/database/DatabaseConnection.ts:10 → src/shared/PathGuard.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-03--dep-03-2"></a>dep-03-2 | 类型导入 | `src/infrastructure/database/DatabaseConnection.ts:11 → src/shared/WorkspaceResolver.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-03--dep-03-3"></a>dep-03-3 | 混合导入 | `src/infrastructure/database/DatabaseConnection.ts:12 → src/infrastructure/database/drizzle/index.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-03--dep-03-4"></a>dep-03-4 | 值导入 | `src/infrastructure/database/drizzle/index.ts:11 → src/infrastructure/database/drizzle/schema.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-03--dep-03-5"></a>dep-03-5 | 类型导入 | `src/infrastructure/database/openAlembicDatabase.ts:1 → src/shared/WorkspaceResolver.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-03--dep-03-6"></a>dep-03-6 | 混合导入 | `src/infrastructure/database/openAlembicDatabase.ts:2 → src/infrastructure/database/DatabaseConnection.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-03--dep-03-7"></a>dep-03-7 | 类型导入 | `src/infrastructure/database/openAlembicDatabase.ts:3 → src/infrastructure/database/drizzle/index.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-03--dep-03-8"></a>dep-03-8 | 值导入 | `src/repositories.ts:72 → src/repository/knowledge/KnowledgeRepositoryImpl.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-03--dep-03-9"></a>dep-03-9 | 混合导入 | `src/repositories.ts:102 → src/repository/sync/SyncRepoAdapter.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-03--dep-03-10"></a>dep-03-10 | 类型导入 | `src/repository/knowledge/KnowledgeRepositoryImpl.ts:6 → src/infrastructure/database/drizzle/index.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-03--dep-03-11"></a>dep-03-11 | 值导入 | `src/repository/knowledge/KnowledgeRepositoryImpl.ts:7 → src/infrastructure/database/drizzle/index.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-03--dep-03-12"></a>dep-03-12 | 值导入 | `src/repository/knowledge/KnowledgeRepositoryImpl.ts:8 → src/infrastructure/database/drizzle/schema.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-03--dep-03-13"></a>dep-03-13 | 值导入 | `src/shared/PathGuard.ts:27 → src/shared/isOwnDevRepo.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |

## 失败后的状态与恢复责任

先检查已落盘状态，再决定恢复。自动动作只描述代码已执行的分支；显式恢复不能据提示文字推断为自动调用。

<a id="f-F03-double-connect" class="stable-anchor"></a>
<a id="f03-double-connect--同一databaseconnection已有db或已登记root再次connect" class="stable-anchor"></a>

### F03-double-connect · 同一DatabaseConnection已有db或已登记root再次connect

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 第一个handle仍有效，未用第二个覆盖引用 |
| Core自动做什么 | 记录拒绝并抛ALEMBIC_DATABASE_ALREADY_CONNECTED |
| 谁显式恢复 | 显式close当前实例，再connect以取得新handle |
| 必须停止的条件 | 旧handle生命周期未结束不得开启第二个 |
| 源码定位 | `src/infrastructure/database/DatabaseConnection.ts#DatabaseConnection` |

```ts
throw new Error('ALEMBIC_DATABASE_ALREADY_CONNECTED');
```

关联：未声明跨项关联 · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/database](../../data/public-api.json)、[@alembic/core/infrastructure/database](../../data/public-api.json)

断言关系：**direct**。`test/ProductionPersistenceContracts.test.ts` · `rejects a second active native handle on one public DatabaseConnection`

再次connect被拒绝且旧preparedRead仍可读（negative）。这里只定位断言；实际运行范围见独立运行证据。

```ts
await expect(connection.connect()).rejects.toThrow('ALEMBIC_DATABASE_ALREADY_CONNECTED');
```

<a id="f-F03-connect-init-failure" class="stable-anchor"></a>
<a id="f03-connect-init-failure--native-database已打开但pragmadrizzleroot登记前初始化失败" class="stable-anchor"></a>

### F03-connect-init-failure · native Database已打开，但PRAGMA/Drizzle/root登记前初始化失败

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 未发布this.db/this.drizzle；本地native handle应关闭；已创建的目录/DB文件可保留 |
| Core自动做什么 | catch检查database.open后close并重抛 |
| 谁显式恢复 | 修复实际初始化原因后由调用者重新connect；不会删库重建 |
| 必须停止的条件 | 初始化未完整发布时不得把该对象交给仓储 |
| 源码定位 | `src/infrastructure/database/DatabaseConnection.ts#DatabaseConnection` |

```ts
if (database.open) {
        database.close();
      }
```

关联：未声明跨项关联 · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/database](../../data/public-api.json)、[@alembic/core/infrastructure/database](../../data/public-api.json)

断言关系：**none**。此批未定位PRAGMA/initDrizzle失败注入后的native-close直接断言；明确这里只是代码清理路径。

<a id="f-F03-migration-open-failure" class="stable-anchor"></a>
<a id="f03-migration-open-failure--open包装层默认迁移调用拒绝" class="stable-anchor"></a>

### F03-migration-open-failure · open包装层默认迁移调用拒绝

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 此前已提交migration保留；本次失败文件事务由SQLite处理；runtime未返回 |
| Core自动做什么 | open catch关闭连接并重抛原错误 |
| 谁显式恢复 | 修复迁移/schema问题后显式重新open/runMigrations；按tracking跳过已完成版本 |
| 必须停止的条件 | 不得把连上SQLite等同迁移完成 |
| 源码定位 | `src/infrastructure/database/openAlembicDatabase.ts#openAlembicDatabase` |

```ts
} catch (error) {
    connection.close();
    throw error;
```

关联：[openAlembicDatabase：成功对象与失败清理的边界](README.md#m-M03-01) · 包入口 [@alembic/core/database](../../data/public-api.json)

断言关系：**none**。重跑幂等测试覆盖tracking恢复；未定位包装层迁移拒绝时close spy用例，故不借它冒充直接覆盖。

<a id="f-F03-scope-root-lost" class="stable-anchor"></a>
<a id="f03-scope-root-lost--projectscope成员解析到被排除的源码根而非有效dataroot" class="stable-anchor"></a>

### F03-scope-root-lost · ProjectScope成员解析到被排除的源码根，而非有效dataRoot

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 未打开或重定向到临时dev DB |
| Core自动做什么 | 抛带Space dataRoot lost upstream说明的错误 |
| 谁显式恢复 | 宿主修复resolver/scope数据根传递，再显式connect |
| 必须停止的条件 | 不能静默写临时库让多根任务继续 |
| 源码定位 | `src/infrastructure/database/DatabaseConnection.ts#DatabaseConnection` |

```ts
'Space dataRoot lost upstream.'
```

关联：未声明跨项关联 · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/database](../../data/public-api.json)、[@alembic/core/infrastructure/database](../../data/public-api.json)

断言关系：**direct**。`test/DatabaseConnectionScopeGuard.test.ts` · `throws instead of redirecting a project-scope member write to the dev tmp DB`

错误scope路径被拒绝且源码根下未创建数据库（negative）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(existsSync(path.join(memberRoot, '.asd', 'alembic.db'))).toBe(false);
```

<a id="f-F03-uow-divergence" class="stable-anchor"></a>
<a id="f03-uow-divergence--文件全部完成后sqlite事务抛错包括sqlite_busy" class="stable-anchor"></a>

### F03-uow-divergence · 文件全部完成后SQLite事务抛错，包括SQLITE_BUSY

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 文件真相保留；DB事务未提交；pending数组清空 |
| Core自动做什么 | 记录分歧/忙码，抛DivergenceError；没有自动sync或应用重试 |
| 谁显式恢复 | 调用者检查文件真相并显式运行KnowledgeSyncService.sync对齐DB |
| 必须停止的条件 | 异常不得被解释为写成功，也不得删已写真相充当回滚 |
| 源码定位 | `src/repository/knowledge/KnowledgeUnitOfWork.ts#KnowledgeUnitOfWork` |

```ts
'Knowledge files persisted but DB commit failed — run knowledge sync to rebuild DB rows from files'
```

关联：[KnowledgeUnitOfWork：文件批次和SQLite事务协调](README.md#m-M03-06) · 包入口 [@alembic/core/repository](../../data/public-api.json)

断言关系：**direct**。`test/FailureSemanticsCO3.test.ts` · `DB transaction failure after file success throws DivergenceError, keeps files`

事务失败保留文件且明确提示sync，未自动调用sync（negative）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(divergence.details.reconcileVia).toBe('KnowledgeSyncService.sync');
```

<a id="f-F03-audit-prepare" class="stable-anchor"></a>
<a id="f03-audit-prepare--audit_logs缺失等导致审计insert-prepare失败" class="stable-anchor"></a>

### F03-audit-prepare · audit_logs缺失等导致审计INSERT prepare失败

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 未返回可忽略的null，调用方收到持久化错误 |
| Core自动做什么 | 包装成PersistenceError，details保留operation/table |
| 谁显式恢复 | 修复数据库schema/句柄后由调用者重试相应sync；adapter不自动跑迁移 |
| 必须停止的条件 | 审计不可写时不能声称同步写入链无损完成 |
| 源码定位 | `src/repository/sync/SyncRepoAdapter.ts#RawDbSyncAdapter` |

```ts
{ operation: 'audit-insert-prepare', table: 'audit_logs' }
```

关联：[RawDbSyncAdapter：同步写表与审计严格失败](README.md#m-M03-07) · 包入口 [@alembic/core/repositories](../../data/public-api.json)、[@alembic/core/repository](../../data/public-api.json)、[@alembic/core/repository/sync](../../data/public-api.json)、[@alembic/core/repository/sync/*](../../data/public-api.json)

断言关系：**direct**。`test/FailureSemanticsCO3.test.ts` · `prepare failure throws PersistenceError instead of returning null`

审计prepare错误被类型化，不静默丢失（negative）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect((caught as PersistenceError).details.operation).toBe('audit-insert-prepare');
```


<!-- atlas:generated:end -->
