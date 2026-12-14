/** 按业务判据验证进化策略，独立指定阈值两侧的期望。 */
import { describe, expect, it } from 'vitest';
import { EvolutionPolicy } from '../src/domain/evolution/EvolutionPolicy.js';

const day = 24 * 60 * 60 * 1000;

describe('EvolutionPolicy', () => {
  it('update 在 0.7 开始观察，到 0.8 才降为低风险', () => {
    for (const [confidence, status, risk] of [
      [0.5, 'pending', 'medium'],
      [0.69, 'pending', 'medium'],
      [0.7, 'observing', 'medium'],
      [0.79, 'observing', 'medium'],
      [0.8, 'observing', 'low'],
      [0.9, 'observing', 'low'],
      [0.95, 'observing', 'low'],
    ] as const) {
      expect(EvolutionPolicy.resolveInitialStatus('update', confidence), String(confidence)).toBe(
        status
      );
      expect(EvolutionPolicy.assessRisk('update', confidence), String(confidence)).toBe(risk);
    }
  });

  it('deprecate 从零置信度起进入观察，始终为高风险', () => {
    for (const confidence of [0, 0.1, 0.99]) {
      expect(
        EvolutionPolicy.resolveInitialStatus('deprecate', confidence),
        String(confidence)
      ).toBe('observing');
      expect(EvolutionPolicy.assessRisk('deprecate', confidence), String(confidence)).toBe('high');
    }
  });

  it('低、中、高风险观察窗口依次为 1、3、7 天', () => {
    expect(EvolutionPolicy.observationWindow('low')).toBe(day);
    expect(EvolutionPolicy.observationWindow('medium')).toBe(3 * day);
    expect(EvolutionPolicy.observationWindow('high')).toBe(7 * day);
  });

  it('立即执行要求 deprecate、置信度至少 0.8 且来源非 metabolism', () => {
    expect(EvolutionPolicy.shouldImmediateExecute('deprecate', 0.8, 'agent')).toBe(true);
    expect(EvolutionPolicy.shouldImmediateExecute('deprecate', 0.7, 'agent')).toBe(false);
    expect(EvolutionPolicy.shouldImmediateExecute('deprecate', 0.9, 'metabolism')).toBe(false);
    expect(EvolutionPolicy.shouldImmediateExecute('update', 0.95, 'agent')).toBe(false);
  });

  it('普通更新可由 Guard 或搜索单独提供使用证据', () => {
    expect(
      EvolutionPolicy.evaluateUpdate({ ruleFalsePositiveRate: 0.1, guardHits: 3, searchHits: 0 })
        .pass
    ).toBe(true);
    expect(
      EvolutionPolicy.evaluateUpdate({ ruleFalsePositiveRate: 0, guardHits: 0, searchHits: 1 }).pass
    ).toBe(true);
  });

  it('零使用时仅合并和漂移修复豁免使用要求', () => {
    const metrics = { ruleFalsePositiveRate: 0.1, guardHits: 0, searchHits: 0 };
    expect(EvolutionPolicy.evaluateUpdate(metrics)).toMatchObject({
      pass: false,
      reason: expect.stringContaining('no usage'),
    });
    expect(EvolutionPolicy.evaluateMerge(metrics).pass).toBe(true);
    expect(EvolutionPolicy.evaluateDriftRepair(metrics).pass).toBe(true);
  });

  it('合并明确缺少结构化补丁时拒绝执行', () => {
    expect(
      EvolutionPolicy.evaluateMerge({ ruleFalsePositiveRate: 0.1, hasStructuredPatch: false })
    ).toMatchObject({
      pass: false,
      reason: expect.stringContaining('patch'),
    });
  });

  it('三类更新共用严格小于 0.4 的误报率上限', () => {
    for (const rate of [0.399, 0.4, 0.5]) {
      const metrics = { ruleFalsePositiveRate: rate, guardHits: 10, searchHits: 5 };
      const verdicts = {
        update: EvolutionPolicy.evaluateUpdate(metrics),
        merge: EvolutionPolicy.evaluateMerge(metrics),
        driftRepair: EvolutionPolicy.evaluateDriftRepair(metrics),
      };
      for (const [action, verdict] of Object.entries(verdicts)) {
        expect(verdict.pass, `${action} FP=${rate}`).toBe(rate < 0.4);
        if (!verdict.pass) {
          expect(verdict.reason, action).toContain('FP rate');
        }
      }
    }
  });

  it('评分恢复超过 10 分优先拒绝废弃，恰好 10 分仍按当前分数决策', () => {
    for (const [current, snapshot] of [
      [60, 40],
      [19, 8],
    ]) {
      expect(
        EvolutionPolicy.evaluateDeprecate(current, snapshot),
        `${snapshot} → ${current}`
      ).toEqual({
        action: 'reject',
        reason: expect.stringContaining('recovered'),
      });
    }
    expect(EvolutionPolicy.evaluateDeprecate(19, 9).action).toBe('deprecated');
  });

  it.each([
    [
      'deprecated',
      'dead',
      [
        [15, 20],
        [19, 25],
      ],
    ],
    [
      'decaying',
      'severe',
      [
        [20, 25],
        [30, 35],
        [40, 45],
      ],
    ],
    [
      'reject',
      'slowed',
      [
        [41, 45],
        [45, 50],
      ],
    ],
  ] as const)('evaluateDeprecate 的 %s 区间及原因', (action, reason, scores) => {
    for (const [current, snapshot] of scores) {
      expect(
        EvolutionPolicy.evaluateDeprecate(current, snapshot),
        `${snapshot} → ${current}`
      ).toEqual({
        action,
        reason: expect.stringContaining(reason),
      });
    }
  });

  it.each([
    ['healthy', 0, [80, 85]],
    ['watch', 0, [60, 65, 79]],
    ['decay', 0.4, [40, 45, 59]],
    ['severe', 0.6, [20, 25, 39]],
    ['dead', 0.95, [10, 19]],
  ] as const)('classifyRelevance 的 %s 分段和置信度', (verdict, confidence, scores) => {
    for (const score of scores) {
      expect(EvolutionPolicy.classifyRelevance(score), `score=${score}`).toEqual({
        verdict,
        confidence,
      });
    }
  });

  it('pending 超过 14 天才过期，精确到毫秒', () => {
    const start = Date.UTC(2026, 0, 1);
    for (const age of [10 * day, 14 * day - 1, 14 * day]) {
      expect(EvolutionPolicy.shouldExpirePending(start, start + age), String(age)).toBe(false);
    }
    for (const age of [14 * day + 1, 15 * day]) {
      expect(EvolutionPolicy.shouldExpirePending(start, start + age), String(age)).toBe(true);
    }
  });
});
