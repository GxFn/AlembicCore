/**
 * SearchRanking.test.ts — 搜索算法与索引单元测试
 *
 * 覆盖:
 *  - CoarseRanker           (5维粗排、动态权重、边界)
 *  - MultiSignalRanker      (7信号、场景权重、向后兼容)
 *  - Individual Signals      (RelevanceSignal, PopularitySignal, ContextMatchSignal, etc.)
 *  - contextBoost           (共享上下文加成)
 *  - FieldWeightedScorer    (增量 remove/update/compact, lexical 评分器)
 *  - HybridRetriever       (通用 RRF 数学、默认值与结果兼容)
 */

import { assert } from 'vitest';
import { SignalBus } from '../src/infrastructure/signal/SignalBus.js';
import { CoarseRanker } from '../src/service/search/CoarseRanker.js';
import { contextBoost } from '../src/service/search/contextBoost.js';
import { FieldWeightedScorer } from '../src/service/search/FieldWeightedScorer.js';
import { HybridRetriever } from '../src/service/search/HybridRetriever.js';
import {
  AuthoritySignal,
  ContextMatchSignal,
  DifficultySignal,
  MultiSignalRanker,
  PopularitySignal,
  RecencySignal,
  RelevanceSignal,
} from '../src/service/search/MultiSignalRanker.js';
import { tokenize } from '../src/service/search/tokenizer.js';

/* ════════════════════════════════════════════════════════════════════
 *  CoarseRanker
 * ════════════════════════════════════════════════════════════════════ */

describe('CoarseRanker', () => {
  const ranker = new CoarseRanker();

  const makeCandidates = (overrides: Parameters<CoarseRanker['rank']>[0]) =>
    overrides.map((o, i) => ({
      id: `c${i}`,
      title: `Candidate ${i}`,
      content: 'some code',
      description: 'desc',
      category: 'patterns',
      language: 'javascript',
      tags: ['tag'],
      recallScore: 1,
      semanticScore: 0.5,
      usageCount: 10,
      updatedAt: new Date().toISOString(),
      ...o,
    }));

  test('returns empty for empty input', () => {
    expect(ranker.rank([])).toEqual([]);
    // @ts-expect-error 验证无类型 JS 调用方传入 null 时仍能安全返回空结果。
    expect(ranker.rank(null)).toEqual([]);
  });

  test('adds coarseScore and coarseSignals to each candidate', () => {
    const result = ranker.rank(makeCandidates([{ recallScore: 5 }, { recallScore: 3 }]));
    expect(result).toHaveLength(2);
    for (const r of result) {
      expect(r).toHaveProperty('coarseScore');
      expect(r.coarseSignals).toHaveProperty('recall');
      expect(r.coarseSignals).toHaveProperty('semantic');
      expect(r.coarseSignals).toHaveProperty('quality');
      expect(r.coarseSignals).toHaveProperty('freshness');
      expect(r.coarseSignals).toHaveProperty('popularity');
    }
  });

  test('sorts by coarseScore descending', () => {
    const result = ranker.rank(makeCandidates([{ recallScore: 10 }, { recallScore: 1 }]));
    expect(result[0].recallScore).toBe(10);
    expect(result[0].coarseScore).toBeGreaterThanOrEqual(result[1].coarseScore);
  });

  test('dynamic weight redistribution when semantic scores are all zero', () => {
    const candidates = makeCandidates([
      { recallScore: 5, semanticScore: 0 },
      { recallScore: 3, semanticScore: 0 },
    ]);
    const result = ranker.rank(candidates);
    // semanticScore 全 0 → semantic 维度被 redistribute
    expect(result[0].coarseSignals.semantic).toBe(0);
    // 分数应 > 0（来自其他维度）
    expect(result[0].coarseScore).toBeGreaterThan(0);
  });

  test('higher quality score for candidates with richer metadata', () => {
    const rich = makeCandidates([
      {
        title: 'Title',
        content: '// comment\nline1\nline2\nline3',
        description: 'desc',
        category: 'cat',
        language: 'js',
        tags: ['a'],
        recallScore: 1,
        semanticScore: 0,
      },
    ]);
    const poor = makeCandidates([
      {
        title: '',
        content: '',
        description: '',
        category: '',
        language: '',
        tags: [],
        recallScore: 1,
        semanticScore: 0,
      },
    ]);
    const richResult = ranker.rank(rich);
    const poorResult = ranker.rank(poor);
    expect(richResult[0].coarseSignals.quality).toBeGreaterThan(
      poorResult[0].coarseSignals.quality
    );
  });

  test('freshness exponential decay — newer items score higher', () => {
    const now = new Date().toISOString();
    const old = new Date(Date.now() - 365 * 86400000).toISOString();
    const candidates = makeCandidates([
      { recallScore: 1, semanticScore: 0, updatedAt: now },
      { recallScore: 1, semanticScore: 0, updatedAt: old },
    ]);
    const result = ranker.rank(candidates);
    const newer = result.find((r) => r.updatedAt === now);
    const older = result.find((r) => r.updatedAt === old);
    assert.isDefined(newer);
    assert.isDefined(older);
    expect(newer.coarseSignals.freshness).toBeGreaterThan(older.coarseSignals.freshness);
  });

  test('popularity: higher usageCount → higher signal', () => {
    const candidates = makeCandidates([
      { recallScore: 1, semanticScore: 0, usageCount: 1000 },
      { recallScore: 1, semanticScore: 0, usageCount: 1 },
    ]);
    const result = ranker.rank(candidates);
    const popular = result.find((r) => r.usageCount === 1000);
    const unpopular = result.find((r) => r.usageCount === 1);
    assert.isDefined(popular);
    assert.isDefined(unpopular);
    expect(popular.coarseSignals.popularity).toBeGreaterThan(unpopular.coarseSignals.popularity);
  });

  test('respects custom weights from constructor', () => {
    const recallHeavy = new CoarseRanker({
      recallWeight: 1.0,
      semanticWeight: 0,
      qualityWeight: 0,
      freshnessWeight: 0,
      popularityWeight: 0,
    });
    const result = recallHeavy.rank(
      makeCandidates([
        { recallScore: 10, semanticScore: 0.9 },
        { recallScore: 1, semanticScore: 0.9 },
      ])
    );
    expect(result[0].recallScore).toBe(10);
  });
});

/* ════════════════════════════════════════════════════════════════════
 *  Individual Signals
 * ════════════════════════════════════════════════════════════════════ */

describe('RelevanceSignal', () => {
  const signal = new RelevanceSignal();

  test('returns capped score for exact title match', () => {
    const s = signal.compute(
      { title: 'react hooks', trigger: '', recallScore: 0.3, content: '' },
      { query: 'react hooks' }
    );
    expect(s).toBeGreaterThan(0.5);
    expect(s).toBeLessThanOrEqual(1.0);
  });

  test('trigger match gives strongest boost', () => {
    const withTrigger = signal.compute(
      { title: 'something', trigger: 'useState', recallScore: 0.1, content: '' },
      { query: 'useState' }
    );
    const withoutTrigger = signal.compute(
      { title: 'something', trigger: '', recallScore: 0.1, content: '' },
      { query: 'useState' }
    );
    expect(withTrigger).toBeGreaterThan(withoutTrigger);
  });

  test('returns score even without query', () => {
    const s = signal.compute({ recallScore: 0.5 }, {});
    expect(s).toBeGreaterThanOrEqual(0);
  });
});

describe('单项排序信号', () => {
  test('AuthoritySignal 没有信号时取 0.5，有质量、权威和使用记录时按权重相加', () => {
    const signal = new AuthoritySignal();
    expect(signal.compute({})).toBe(0.5);
    expect(signal.compute({ qualityScore: 90, authorityScore: 0.8, usageCount: 100 })).toBeCloseTo(
      0.89,
      10
    );
  });

  test('RecencySignal 对 ISO、秒和毫秒使用相同的 90 天半衰期', () => {
    const signal = new RecencySignal();
    const now = Date.UTC(2026, 0, 1);
    const clock = vi.spyOn(Date, 'now').mockReturnValue(now);
    try {
      for (const [days, expected] of [
        [0, 1],
        [90, 0.5],
        [180, 0.25],
      ] as const) {
        const ms = now - days * 86_400_000;
        for (const updatedAt of [new Date(ms).toISOString(), ms / 1000, ms]) {
          expect(signal.compute({ updatedAt }), String(updatedAt)).toBeCloseTo(expected, 10);
        }
      }
      expect(signal.compute({ updatedAt: '2020-01-01' })).toBeLessThan(0.3);
      expect(signal.compute({ updatedAt: now + 1 })).toBe(1);
      expect(signal.compute({})).toBe(0.5);
    } finally {
      clock.mockRestore();
    }
  });

  test('PopularitySignal 按对数增长，达到 999 次时封顶', () => {
    const signal = new PopularitySignal();
    expect(signal.compute({ usageCount: 0 })).toBe(0);
    expect(signal.compute({ usageCount: 10 })).toBeCloseTo(0.347130895, 8);
    expect(signal.compute({ usageCount: 998 })).toBeLessThan(1);
    expect(signal.compute({ usageCount: 999 })).toBe(1);
    expect(signal.compute({ usageCount: 10000 })).toBe(1);
  });

  test('DifficultySignal 默认按中级匹配，相差一级扣 0.3', () => {
    const signal = new DifficultySignal();
    const user = { userLevel: 'intermediate' };
    expect(signal.compute({ difficulty: 'intermediate' }, user)).toBe(1);
    expect(signal.compute({ difficulty: 'beginner' }, user)).toBe(0.7);
    expect(signal.compute({}, {})).toBe(1);
    expect(signal.compute({ difficulty: 'advanced' }, {})).toBe(0.7);
  });

  test('ContextMatchSignal 区分同语言、近邻语言和无上下文', () => {
    const signal = new ContextMatchSignal();
    const context = { language: 'javascript' };
    expect(signal.compute({ language: 'javascript' }, context)).toBe(0.4);
    expect(signal.compute({ language: 'typescript' }, context)).toBe(0.15);
    expect(signal.compute({}, {})).toBe(0.1);
  });

  test('ContextMatchSignal 类别得分与标签命中比例可以叠加', () => {
    const signal = new ContextMatchSignal();
    const category = { category: 'patterns' };
    const item = { tags: ['react', 'hooks'] };
    const query = { tags: ['react', 'hooks', 'state'] };
    expect(signal.compute(category, category)).toBe(0.25);
    expect(signal.compute(item, query)).toBeCloseTo(1 / 6, 10);
    expect(signal.compute({ ...category, ...item }, { ...category, ...query })).toBeCloseTo(
      0.25 + 1 / 6,
      10
    );
  });
});

/* ════════════════════════════════════════════════════════════════════
 *  MultiSignalRanker
 * ════════════════════════════════════════════════════════════════════ */

describe('MultiSignalRanker', () => {
  const ranker = new MultiSignalRanker();

  test.each([
    'constructor',
    '__proto__',
    'toString',
  ])('treats %s as an ordinary unknown configuration key', (key) => {
    const candidates = [
      { id: 'low', recallScore: 0.1 },
      { id: 'high', recallScore: 0.9 },
    ];
    expect(ranker.rank(candidates, { scenario: key })).toEqual(
      ranker.rank(candidates, { scenario: 'not-configured' })
    );
    expect(new DifficultySignal().compute({ difficulty: key }, {})).toBe(1);
    expect(new DifficultySignal().compute({}, { userLevel: key })).toBe(1);
    const result = ranker.rank([{ id: 'unknown', difficulty: key, language: key }], {
      userLevel: key,
      language: 'typescript',
    });
    expect(Number.isFinite(result[0].rankerScore)).toBe(true);
    expect(result[0].signals).toMatchObject({ difficulty: 1, contextMatch: 0.1 });
  });

  test('honors an own __proto__ scenario from JSON like any other custom scenario', () => {
    const subject = new MultiSignalRanker({
      scenarioWeights: JSON.parse('{"__proto__":{"relevance":1},"named":{"relevance":1}}'),
    });
    const candidates = [
      { id: 'low', recallScore: 0.1 },
      { id: 'high', recallScore: 0.9 },
    ];
    expect(subject.rank(candidates, { scenario: '__proto__' })).toEqual(
      subject.rank(candidates, { scenario: 'named' })
    );
  });

  test('keeps ranking stateless without retaining unused bus subscriptions', () => {
    const signalBus = new SignalBus();
    const subject = new MultiSignalRanker({ signalBus });
    const candidates = [
      { id: 'a', title: 'alpha', recallScore: 0.5 },
      { id: 'b', title: 'beta', recallScore: 0.2 },
    ];
    const before = subject.rank(candidates, { query: 'alpha' });
    for (const type of ['quality', 'usage'] as const) {
      signalBus.emit({ type, source: 'test', target: 'b', value: 1, metadata: {}, timestamp: 0 });
    }
    expect(subject.rank(candidates, { query: 'alpha' })).toEqual(before);
    expect(signalBus.listenerCount).toBe(0);
  });

  test('returns empty for empty/null input', () => {
    expect(ranker.rank([])).toEqual([]);
    // @ts-expect-error 验证无类型 JS 调用方传入 null 时仍能安全返回空结果。
    expect(ranker.rank(null)).toEqual([]);
  });

  test('adds rankerScore and signals to each candidate', () => {
    const result = ranker.rank([{ id: 'a', recallScore: 0.5, title: 'test' }], {
      query: 'test',
      scenario: 'search',
    });
    expect(result[0]).toHaveProperty('rankerScore');
    expect(result[0]).toHaveProperty('signals');
    expect(result[0].signals).toHaveProperty('relevance');
    expect(result[0].signals).toHaveProperty('contextMatch');
  });

  test('different scenarios produce different scores', () => {
    const candidate = {
      id: 'a',
      recallScore: 0.5,
      title: 'react',
      difficulty: 'beginner',
      usageCount: 100,
    };
    const lintResult = ranker.rank([candidate], { query: 'react', scenario: 'lint' });
    const learningResult = ranker.rank([candidate], { query: 'react', scenario: 'learning' });
    // Lint scenario weights authority more, learning weights difficulty more
    // Scores should differ
    expect(lintResult[0].rankerScore).not.toBe(learningResult[0].rankerScore);
  });

  test('backward compatible with seasonality key', () => {
    const custom = new MultiSignalRanker({
      scenarioWeights: {
        custom: {
          relevance: 0.5,
          authority: 0.1,
          recency: 0.1,
          popularity: 0.1,
          difficulty: 0.1,
          seasonality: 0.1, // old key
        },
      },
    });
    const result = custom.rank([{ id: 'a', recallScore: 0.5, language: 'javascript' }], {
      query: 'test',
      scenario: 'custom',
      language: 'javascript',
    });
    expect(result[0].signals).toHaveProperty('contextMatch');
    const equivalent = new MultiSignalRanker({
      scenarioWeights: {
        custom: {
          relevance: 0.5,
          authority: 0.1,
          recency: 0.1,
          popularity: 0.1,
          difficulty: 0.1,
          contextMatch: 0.1,
        },
      },
    });
    expect(result).toEqual(
      equivalent.rank([{ id: 'a', recallScore: 0.5, language: 'javascript' }], {
        query: 'test',
        scenario: 'custom',
        language: 'javascript',
      })
    );
  });

  test('sorts by rankerScore descending', () => {
    const result = ranker.rank(
      [
        { id: 'low', recallScore: 0.1, title: 'unrelated' },
        { id: 'high', recallScore: 0.9, title: 'exact match query' },
      ],
      { query: 'exact match query' }
    );
    expect(result[0]).toMatchObject({ id: 'high' });
  });
});

/* ════════════════════════════════════════════════════════════════════
 *  contextBoost (shared)
 * ════════════════════════════════════════════════════════════════════ */

describe('contextBoost', () => {
  test('returns items unchanged when no sessionHistory', () => {
    const items = [{ id: 'a', rankerScore: 0.8, title: 'test' }];
    const result = contextBoost(items, {});
    // No contextScore added
    expect(result).toEqual(items);
  });

  test('applies session keyword overlap boost', () => {
    const items = [
      { id: 'a', rankerScore: 0.5, title: 'react hooks guide', trigger: '', content: '' },
      { id: 'b', rankerScore: 0.5, title: 'vue setup', trigger: '', content: '' },
    ];
    const context = {
      sessionHistory: [{ content: 'I am learning react hooks and useState' }],
    };
    const result = contextBoost(items, context);
    // 命中两个词，基础分 0.5 乘以 1 + 0.2 × 2 / 5。
    expect(result).toMatchObject([
      { id: 'a', contextScore: expect.closeTo(0.54, 10) },
      { id: 'b', contextScore: 0.5 },
    ]);
  });

  test('applies language match boost', () => {
    const items = [
      { id: 'a', rankerScore: 0.5, language: 'javascript', title: 'a' },
      { id: 'b', rankerScore: 0.5, language: 'python', title: 'b' },
    ];
    const context = {
      sessionHistory: [{ content: 'test context' }],
      language: 'javascript',
    };
    const result = contextBoost(items, context);
    expect(result).toMatchObject([
      { id: 'a', contextBoost: 0.1 },
      { id: 'b', contextBoost: 0 },
    ]);
  });

  test('sorts by contextScore descending', () => {
    const items = [
      { id: 'low', rankerScore: 0.3, title: 'unrelated', language: 'go' },
      { id: 'high', rankerScore: 0.3, title: 'react hooks', language: 'javascript' },
    ];
    const context = {
      sessionHistory: [{ content: 'react hooks help' }],
      language: 'javascript',
    };
    const result = contextBoost(items, context);
    expect(result[0]).toMatchObject({ id: 'high' });
  });
});

/* ════════════════════════════════════════════════════════════════════
 *  FieldWeightedScorer — incremental operations
 * ════════════════════════════════════════════════════════════════════ */

describe('FieldWeightedScorer incremental', () => {
  let scorer: FieldWeightedScorer;

  beforeEach(() => {
    scorer = new FieldWeightedScorer();
    scorer.addDocument('d1', 'react hooks useState');
    scorer.addDocument('d2', 'vue composition ref');
    scorer.addDocument('d3', 'angular signals effect');
  });

  test.each(['addDocument', 'updateDocument'] as const)('%s replaces the same id', (method) => {
    scorer[method]('d1', 'python django flask');
    expect(scorer.totalDocs).toBe(3);
    expect(scorer.search('react hooks', 10).some((row) => row.id === 'd1')).toBe(false);
    expect(scorer.search('python', 10).some((row) => row.id === 'd1')).toBe(true);
  });

  test('removeDocument updates membership, frequencies and searchable documents', () => {
    expect(scorer.hasDocument('d2')).toBe(true);
    expect(scorer.docFreq.vue).toBe(1);
    expect(scorer.removeDocument('d2')).toBe(true);
    expect(scorer.totalDocs).toBe(2);
    expect(scorer.hasDocument('d2')).toBe(false);
    expect(scorer.docFreq.vue).toBeUndefined();
    expect(scorer.search('vue', 10).some((row) => row.id === 'd2')).toBe(false);
  });

  test('removeDocument returns false for non-existent id', () => {
    expect(scorer.removeDocument('nonexistent')).toBe(false);
  });

  test('removeDocument updates semantic topic frequencies', () => {
    scorer.addDocument('topic', 'architecture boundary rule', {
      kind: 'rule',
      knowledgeType: 'boundary-constraint',
      tags: ['architecture'],
    });
    expect(scorer.topicDocFreq.architecture).toBe(1);
    expect(scorer.topicDocFreq.rule).toBe(1);

    scorer.removeDocument('topic');

    expect(scorer.topicDocFreq.architecture).toBeUndefined();
    expect(scorer.topicDocFreq.rule).toBeUndefined();
  });

  test('compact triggers when nullRatio > 30% and docs > 100', () => {
    // Build up > 100 docs then remove > 30%
    scorer.clear();
    for (let i = 0; i < 110; i++) {
      scorer.addDocument(`doc${i}`, `content number ${i}`);
    }
    expect(scorer.totalDocs).toBe(110);
    // Remove 40 docs (>30%) — compact triggers mid-way, so check final state
    for (let i = 0; i < 40; i++) {
      scorer.removeDocument(`doc${i}`);
    }
    expect(scorer.totalDocs).toBe(70);
    // After at least one compact, array should be shorter than original 110
    expect(scorer.documents.length).toBeLessThan(110);
  });

  test('avgLength recalculates after remove', () => {
    const avgBefore = scorer.avgLength;
    scorer.removeDocument('d1');
    // avgLength should change (d1 had 3 tokens, removed from 9 total across 3 docs)
    expect(scorer.avgLength).not.toBe(avgBefore);
    expect(scorer.totalDocs).toBe(2);
  });

  test('clear resets everything including _idIndex', () => {
    scorer.clear();
    expect(scorer.totalDocs).toBe(0);
    expect(scorer.hasDocument('d1')).toBe(false);
    expect(scorer.documents).toHaveLength(0);
    expect(scorer.avgLength).toBe(0);
    expect(Object.keys(scorer.docFreq)).toHaveLength(0);
    expect(scorer.search('react')).toEqual([]);
  });
});

// 纯算法契约集中在本套件；SearchEngine.test 只保留仓储/召回/编排与元数据集成。
/* ────────────────────────────────────────────
 *  tokenize()
 * ──────────────────────────────────────────── */
describe('tokenize', () => {
  test('should return empty array for falsy input', () => {
    expect(tokenize('')).toEqual([]);
    for (const empty of [null, undefined]) {
      // @ts-expect-error 刻意越过字符串合同测试 JS 调用方的空值兼容路径。
      expect(tokenize(empty)).toEqual([]);
    }
  });

  test('英文分词统一大小写、标点和空白，去重并忽略单字母', () => {
    for (const [input, words] of [
      ['Hello World', ['hello', 'world']],
      ['hello, world! foo@bar', ['hello', 'world', 'foo', 'bar']],
      ['test test test', ['test']],
      ['a b cd ef', ['cd', 'ef']],
    ] as const) {
      expect(tokenize(input), input).toEqual(words);
    }
  });

  test('先拆驼峰和连续大写前缀，再做小写化', () => {
    for (const [input, words] of [
      ['myFunction', ['my', 'function']],
      ['URLSession', ['url', 'session']],
      ['getDataSource', ['get', 'data', 'source']],
    ] as const) {
      expect(tokenize(input), input).toEqual(words);
    }
  });

  test('中文保留单字、相邻双字和整段，混排时保留英文标识符', () => {
    expect(tokenize('网络请求')).toEqual(
      expect.arrayContaining(['网', '络', '网络', '络请', '请求', '网络请求'])
    );
    expect(tokenize('使用URLSession发送请求')).toEqual(
      expect.arrayContaining(['url', 'session', '发送', '请求'])
    );
  });
});

/* ────────────────────────────────────────────
 *  FieldWeightedScorer
 * ──────────────────────────────────────────── */
describe('FieldWeightedScorer', () => {
  let scorer: FieldWeightedScorer;

  beforeEach(() => {
    scorer = new FieldWeightedScorer();
  });

  test('tracks constructor token frequencies through add, remove and clear', () => {
    scorer.addDocument('constructor-doc', 'constructor', { tags: ['constructor'] });
    expect(scorer.docFreq.constructor).toBe(1);
    expect(scorer.topicDocFreq.constructor).toBe(1);
    expect(scorer.search('constructor').map((item) => item.id)).toEqual(['constructor-doc']);
    scorer.removeDocument('constructor-doc');
    expect(scorer.search('constructor')).toEqual([]);
    expect(scorer.docFreq.constructor).toBeUndefined();
    expect(scorer.topicDocFreq.constructor).toBeUndefined();
    scorer.clear();
    scorer.addDocument('recreated', 'constructor', { tags: ['constructor'] });
    expect(scorer.search('constructor').map((item) => item.id)).toEqual(['recreated']);
  });

  test('starts empty and updates totals when indexing a document', () => {
    expect(scorer.totalDocs).toBe(0);
    expect(scorer.documents).toHaveLength(0);
    scorer.addDocument('doc1', 'hello world');
    expect(scorer.totalDocs).toBe(1);
    expect(scorer.avgLength).toBeGreaterThan(0);
  });

  test('addDocument should track doc frequency', () => {
    scorer.addDocument('doc1', 'swift networking');
    scorer.addDocument('doc2', 'swift ui');
    expect(scorer.docFreq.swift).toBe(2);
    expect(scorer.docFreq.networking).toBe(1);
  });

  test('search should return empty for empty query', () => {
    scorer.addDocument('doc1', 'hello world');
    const results = scorer.search('');
    expect(results).toEqual([]);
  });

  test('search should return matching documents', () => {
    scorer.addDocument('doc1', 'swift networking URLSession');
    scorer.addDocument('doc2', 'python requests HTTP');
    scorer.addDocument('doc3', 'swift UIKit interface');

    const results = scorer.search('swift');
    expect(results.length).toBe(2);
    expect(results.map((r) => r.id)).toContain('doc1');
    expect(results.map((r) => r.id)).toContain('doc3');
  });

  test('search should rank structured field matches higher', () => {
    scorer.addDocument('doc1', 'swift networking', {
      title: 'Swift Networking',
      trigger: 'swift-networking',
      tags: ['networking'],
    });
    scorer.addDocument('doc2', 'swift python java', { title: 'General Swift' });

    const results = scorer.search('swift networking');
    expect(results[0].id).toBe('doc1');
  });

  test('search should respect limit', () => {
    for (let i = 0; i < 30; i++) {
      scorer.addDocument(`doc${i}`, `swift document ${i}`);
    }
    const results = scorer.search('swift', 5);
    expect(results.length).toBe(5);
  });

  test('search should include meta in results', () => {
    scorer.addDocument('doc1', 'swift networking', { type: 'recipe', title: 'Net' });
    const results = scorer.search('swift');
    expect(results[0].meta).toEqual({ type: 'recipe', title: 'Net' });
  });
});

// 通用 RRF 的数学与返回契约归检索测试；store 融合仍在 HnswVector 中验证。
describe('HybridRetriever', () => {
  it('preserves rank holes, repeated evidence and the first nested sparse payload', () => {
    const payload = { id: 'a', item: { id: 'payload-id' }, score: 4 };
    const denseResults = [
      { score: 99 },
      { id: 'outer-id', item: { id: 'a' }, score: 0.9 },
      { id: 'a', score: 0.4 },
    ];
    const sparseResults = [{ item: { id: 'ignored' }, score: 50 }, payload, { id: 'a', score: 3 }];
    // 入口接受数组，冻结原对象以验证融合过程中不会原地改写两路候选。
    Object.freeze(denseResults);
    Object.freeze(sparseResults);
    const denseContribution = 0.4 * (1 / 63);
    const sparseContribution = 0.6 * (1 / 63);
    const total = 0.4 * (1 / 62) + denseContribution + 0.6 * (1 / 62) + sparseContribution;
    const [result] = new HybridRetriever().fuse({ denseResults, sparseResults, alpha: 0.4 });
    expect(result).toStrictEqual({
      id: 'a',
      denseRank: 3,
      sparseRank: 3,
      rrfScore: total,
      data: payload,
      denseSimilarity: 0.4,
      denseContribution,
      sparseScore: 3,
      sparseContribution,
      score: total,
      rrfContribution: { dense: denseContribution, sparse: sparseContribution, total },
    });
    expect(result.data).toBe(payload);
  });

  it('keeps fuse defaults separate from search defaults and preserves zero-weight hits', async () => {
    const dense = { id: 'dense', item: { id: 'dense' }, score: 0.01 };
    const sparse = { id: 'sparse', score: 99 };
    const searchVector = vi.fn(async () => [dense]);
    const retriever = new HybridRetriever({ vectorStore: { searchVector }, rrfK: 0, alpha: 1 });
    const direct = retriever.fuse({ denseResults: [dense], sparseResults: [sparse] });
    expect(direct.map((row) => row.id)).toEqual(['dense', 'sparse']);
    expect(direct.map((row) => row.score)).toEqual([0.5 * (1 / 61), 0.5 * (1 / 61)]);
    expect(direct.map((row) => row.rrfScore)).toEqual(direct.map((row) => row.score));
    expect(direct[0].sparseRank).toBe(Infinity);
    expect(Object.hasOwn(direct[0], 'sparseScore')).toBe(false);
    expect(direct[1].denseRank).toBe(Infinity);
    expect(Object.hasOwn(direct[1], 'denseSimilarity')).toBe(false);
    const queried = await retriever.search('query', [1], {
      topK: 2,
      sparseSearchFn: () => [sparse],
    });
    expect(queried.map((row) => row.score)).toEqual([1 / 61, 0]);
    expect(searchVector).toHaveBeenCalledWith([1], { topK: 6, filter: null });
  });

  it('should fuse dense and sparse results via RRF', () => {
    const retriever = new HybridRetriever({ rrfK: 60 });

    const denseResults = [
      { id: 'a', item: { id: 'a' }, score: 0.95 },
      { id: 'b', item: { id: 'b' }, score: 0.85 },
      { id: 'c', item: { id: 'c' }, score: 0.7 },
    ];
    const sparseResults = [
      { id: 'b', score: 10.5 },
      { id: 'd', score: 8.2 },
      { id: 'a', score: 6.1 },
    ];

    const fused = retriever.fuse({ denseResults, sparseResults, topK: 10, alpha: 0.5 });

    // 两路各占一半。b 的名次为 2、1，胜过 1、3 的 a；单路 d 也应超过 c。
    expect(fused.map((row) => row.id)).toEqual(['b', 'a', 'd', 'c']);
    const scores = [0.5 / 62 + 0.5 / 61, 0.5 / 61 + 0.5 / 63, 0.5 / 62, 0.5 / 63];
    for (const [i, row] of fused.entries()) {
      expect(row.rrfScore, row.id).toBeCloseTo(scores[i], 12);
      expect(row.score, row.id).toBe(row.rrfScore);
    }
  });

  it('单路结果保留该路权重，不按当前页最大值归一化', () => {
    const retriever = new HybridRetriever({ rrfK: 60 });
    const dense = retriever.fuse({
      denseResults: [
        { id: 'x', item: { id: 'x' } },
        { id: 'y', item: { id: 'y' } },
      ],
      sparseResults: [],
      topK: 5,
      alpha: 0.7,
    });
    const sparse = retriever.fuse({
      denseResults: [],
      sparseResults: [
        { id: 'a', score: 5 },
        { id: 'b', score: 3 },
      ],
      topK: 5,
      alpha: 0.3,
    });
    expect(dense.map((row) => row.id)).toEqual(['x', 'y']);
    expect(sparse.map((row) => row.id)).toEqual(['a', 'b']);
    for (const rows of [dense, sparse]) {
      expect(rows[0].score).toBeCloseTo(0.7 / 61, 12);
      expect(rows[1].score).toBeCloseTo(0.7 / 62, 12);
    }
  });

  it('should respect topK limit', () => {
    const retriever = new HybridRetriever({ rrfK: 60 });
    const dense = Array.from({ length: 20 }, (_, i) => ({
      id: `d${i}`,
      item: { id: `d${i}` },
    }));
    const sparse = Array.from({ length: 20 }, (_, i) => ({ id: `s${i}`, score: 20 - i }));

    const fused = retriever.fuse({ denseResults: dense, sparseResults: sparse, topK: 5 });
    expect(fused.map((row) => row.id)).toEqual(['d0', 's0', 'd1', 's1', 'd2']);
  });
});
