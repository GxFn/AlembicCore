/** 六态 Lifecycle 的状态值、转移矩阵和消费范围。 */
import { describe, expect, it } from 'vitest';
import Lifecycle, {
  CANDIDATE_STATES,
  CONSUMABLE_STATES,
  DEGRADED_STATES,
  inferKind,
  isCandidate,
  isConsumable,
  isDegraded,
  isValidLifecycle,
  isValidTransition,
  normalizeLifecycle,
} from '../src/domain/knowledge/Lifecycle.js';

describe('Lifecycle — 六态状态机', () => {
  const states = Object.values(Lifecycle);

  it('保留持久化使用的六个状态值', () => {
    expect(Lifecycle).toEqual({
      PENDING: 'pending',
      STAGING: 'staging',
      ACTIVE: 'active',
      EVOLVING: 'evolving',
      DECAYING: 'decaying',
      DEPRECATED: 'deprecated',
    });
  });

  it('已知状态原样保留，未知状态不合法且归一到 pending', () => {
    for (const state of states) {
      expect(isValidLifecycle(state), state).toBe(true);
      expect(normalizeLifecycle(state), state).toBe(state);
    }
    for (const unknown of ['unknown', 'invalid', '', 'draft']) {
      expect(isValidLifecycle(unknown), unknown).toBe(false);
      expect(normalizeLifecycle(unknown), unknown).toBe('pending');
    }
  });

  // 期望值独立于实现的转移表。逐行枚举六个终点，包含自环和所有禁止路径。
  it.each([
    ['pending', ['staging', 'active', 'deprecated']],
    ['staging', ['active', 'pending']],
    ['active', ['evolving', 'decaying', 'deprecated']],
    ['evolving', ['active', 'staging', 'decaying']],
    ['decaying', ['active', 'deprecated']],
    ['deprecated', ['pending']],
  ] as const)('从 %s 只能转移到约定的目标状态', (from, allowed) => {
    for (const to of states) {
      expect(isValidTransition(from, to), `${from} → ${to}`).toBe(allowed.some((s) => s === to));
    }
  });

  it.each([
    ['rule', ['code-standard', 'code-style', 'best-practice', 'boundary-constraint']],
    ['pattern', ['code-pattern', 'architecture', 'solution', 'anti-pattern', 'unknown-type']],
    [
      'fact',
      [
        'code-relation',
        'inheritance',
        'call-chain',
        'data-flow',
        'event-and-data-flow',
        'module-dependency',
        'dev-document',
      ],
    ],
  ] as const)('inferKind 将对应知识类型归为 %s', (kind, types) => {
    for (const type of types) {
      expect(inferKind(type), type).toBe(kind);
    }
  });

  it.each([
    ['候选', CANDIDATE_STATES, isCandidate, ['pending', 'staging']],
    ['可消费', CONSUMABLE_STATES, isConsumable, ['staging', 'active', 'evolving']],
    ['降级', DEGRADED_STATES, isDegraded, ['decaying']],
  ] as const)('%s范围的公开列表与判定函数都符合约定', (_role, list, matches, expected) => {
    expect([...list].sort()).toEqual([...expected].sort());
    for (const state of states) {
      expect(matches(state), state).toBe(expected.some((s) => s === state));
    }
  });
});
