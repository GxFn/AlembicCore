import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { KnowledgeEntry } from '../../src/knowledge.js';
import { SignalBus } from '../../src/infrastructure/signal/SignalBus.js';
import { GuardCheckEngine } from '../../src/guard.js';
import {
  KnowledgeRetrievalPolicy,
  KnowledgeTruthProjector,
  HybridCandidateRetriever,
} from '../../src/search.js';
import {
  ConsolidationAdvisor,
  type RecipeSummary,
} from '../../src/service/sustain/ConsolidationAdvisor.js';
import {
  ContentPatcher,
  LifecycleStateMachine,
  ProposalExecutor,
  StagingManager,
} from '../../src/evolution.js';
import { createKnowledgeRuntime } from '../../test/support/knowledge-runtime.js';
import { observeCase } from './observation.js';

type Env = Awaited<ReturnType<typeof createKnowledgeRuntime>>;
const seed = (id: string, lifecycle = 'active') => ({
  id,
  title: 'Timeout boundary ' + id,
  category: 'guard',
  kind: 'rule',
  lifecycle,
  language: 'typescript',
  trigger: '@request-timeout-' + id,
  whenClause: 'When issuing an outgoing request',
  doClause:
    'Use a timeout for every outgoing network request and explain how callers can override it. Document the default explicitly.',
  content: { markdown: 'Set a finite timeout before sending the network request.' },
  constraints: {
    guards: [{ id: 'atlas-' + id, type: 'regex', pattern: 'unsafeTimeout', severity: 'error' }],
  },
});
function services(env: Env) {
  const {
    proposalRepository: proposals,
    lifecycleEventRepository: events,
    recipeSourceRefRepository: refs,
    knowledgeEdgeRepository: edges,
  } = env.repositories;
  // 使用产品的真实状态机与文件端口。guard 分类不走检索就绪门，避免用假的就绪回调改变判断。
  const lifecycle = new LifecycleStateMachine(
    env.repo,
    events,
    new SignalBus(),
    proposals,
    undefined,
    { fileStore: env.writer },
  );
  const patcher = new ContentPatcher(env.repo, refs, {
    fileStore: env.writer,
    projectRoot: env.root,
  });
  const executor = new ProposalExecutor(env.repo, proposals, lifecycle, patcher, edges);
  const staging = new StagingManager(env.repo, { lifecycle, fileStore: env.writer });
  return { lifecycle, patcher, executor, staging, events, proposals };
}
function submit(env: Env, id: string, status: 'pending' | 'observing' = 'observing') {
  const p = env.repositories.proposalRepository.create({
    type: 'update',
    targetRecipeId: id,
    source: 'host-agent',
    description: 'Tighten the timeout',
    confidence: 0.9,
    status,
    evidence: [
      {
        suggestedChanges: JSON.stringify({
          changes: [
            { field: 'doClause', action: 'replace', newValue: 'Use precisely five seconds.' },
          ],
        }),
      },
    ],
  });
  if (!p) throw Error('Proposal fixture unexpectedly duplicated');
  return p;
}
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('Atlas corpus', () => {
  it('counts pending for ordinary comparison but excludes decaying', async () => {
    const env = await createKnowledgeRuntime();
    try {
      const states = ['pending', 'staging', 'active', 'evolving', 'decaying', 'deprecated'];
      for (const state of states) await env.seed(seed(state, state));
      const compared: string[] = [];
      const advisor = new ConsolidationAdvisor(env.repo, (_candidate, record) => {
        compared.push(record.id!);
        return undefined;
      });
      await advisor.analyze(seed('new'));
      compared.sort();
      expect(compared).toEqual(['active', 'evolving', 'pending', 'staging']);
      observeCase('V10', 'V10-A', 'pool', { compared });
    } finally {
      env.close();
    }
  });
  it('bounds ordinary scoring after reading all rows and checks the full supplied corpus separately', async () => {
    const env = await createKnowledgeRuntime();
    try {
      const corpus: RecipeSummary[] = [];
      for (let i = 0; i < 31; i++) {
        const row = seed('candidate-' + i);
        await env.repo.create(new KnowledgeEntry(row));
        corpus.push({ ...row, coreCode: null, dontClause: null, guardPattern: null });
      }
      const reads = vi.spyOn(env.repo, 'findAllByLifecycles');
      let scored = 0;
      const advisor = new ConsolidationAdvisor(env.repo, () => {
        scored++;
        return undefined;
      });
      await advisor.analyze({ ...seed('incoming'), category: '' });
      const ordinary = scored;
      const loaded = (await reads.mock.results[0].value).length;
      const before = reads.mock.calls.length;
      scored = 0;
      advisor.analyzeAgainstAcceptedCorpus(seed('incoming'), corpus);
      const strict = scored;
      const additionalReads = reads.mock.calls.length - before;
      expect({ loaded, ordinary, strict, additionalReads }).toEqual({
        loaded: 31,
        ordinary: 30,
        strict: 31,
        additionalReads: 0,
      });
      observeCase('V10', 'V10-B', 'cap', { loaded, ordinary, strict, additionalReads });
    } finally {
      env.close();
    }
  });
  it('distinguishes failed ordinary lookup from invalid supplied corpus', async () => {
    const env = await createKnowledgeRuntime();
    try {
      await env.seed(seed('existing'));
      const advisor = new ConsolidationAdvisor(env.repo);
      const lookup = vi
        .spyOn(env.repo, 'findAllByLifecyclesAndCategory')
        .mockRejectedValueOnce(new Error('fixture read error'));
      const outcome = await advisor.analyze(seed('new'));
      expect(outcome.action).toBe('create');
      expect(lookup).toHaveBeenCalledTimes(1);
      const bad = { ...seed('duplicate'), coreCode: null, dontClause: null, guardPattern: null };
      expect(() => advisor.analyzeAgainstAcceptedCorpus(seed('new'), [bad, bad])).toThrow(
        'STRICT_CONSOLIDATION_CORPUS_INVALID',
      );
      observeCase('V10', 'V10-C', 'degradation', {
        ordinary: outcome.action,
        reads: lookup.mock.calls.length,
      });
    } finally {
      env.close();
    }
  });
  it('rejects a second owner of the same markdown slug', async () => {
    const env = await createKnowledgeRuntime();
    try {
      const original = await env.seed(seed('owner'));
      const path = join(env.root, original.sourceFile!);
      const before = readFileSync(path, 'utf8');
      const contender = new KnowledgeEntry({ ...seed('other'), trigger: original.trigger });
      const attempt = env.writer.persist(contender);
      const observed = {
        refused: attempt === null,
        unchanged: before === readFileSync(path, 'utf8'),
        sourceRestored: !contender.sourceFile,
      };
      expect(observed).toEqual({ refused: true, unchanged: true, sourceRestored: true });
      observeCase('V10', 'V10-D', 'slug', observed);
    } finally {
      env.close();
    }
  });
});

describe('Atlas maintenance', () => {
  it('charges an unripe observing row against the pending expiry budget', async () => {
    const env = await createKnowledgeRuntime();
    try {
      const { executor, proposals } = services(env);
      await env.seed(seed('waiting'));
      await env.seed(seed('expired'));
      vi.useFakeTimers({ toFake: ['Date'] });
      const now = Date.UTC(2026, 10, 10);
      vi.setSystemTime(now - 15 * 86_400_000);
      const pending = submit(env, 'expired', 'pending');
      vi.setSystemTime(now);
      submit(env, 'waiting');
      const first = await executor.checkAndExecute(1);
      const afterOne = proposals.findById(pending.id)?.status;
      const second = await executor.checkAndExecute(2);
      const afterTwo = proposals.findById(pending.id)?.status;
      const observed = {
        skipped: first.skipped.length,
        firstExpired: first.expired.length,
        afterOne,
        secondExpired: second.expired.length,
        afterTwo,
      };
      expect(observed).toEqual({
        skipped: 1,
        firstExpired: 0,
        afterOne: 'pending',
        secondExpired: 1,
        afterTwo: 'expired',
      });
      observeCase('V11', 'V11-A', 'budget', observed);
    } finally {
      env.close();
    }
  });
  it('keeps active after a rejected metadata write and the next staging pass cannot repair it', async () => {
    const env = await createKnowledgeRuntime();
    try {
      const { staging, events } = services(env);
      const id = 'metadata';
      await env.seed({
        ...seed(id, 'staging'),
        stagingDeadline: Date.now() - 1000,
        autoApprovable: true,
      });
      const persist = env.writer.persist.bind(env.writer);
      let refused = 0;
      const fault = vi.spyOn(env.writer, 'persist').mockImplementation((entry) => {
        if (entry.publishedBy === 'StagingManager') {
          refused++;
          return null;
        }
        return persist(entry);
      });
      await expect(staging.checkAndPromote()).rejects.toThrow();
      fault.mockRestore();
      const readback = await env.repo.findById(id);
      const next = await staging.checkAndPromote();
      const observed = {
        refused,
        state: readback?.lifecycle,
        publisher: readback?.publishedBy ?? null,
        events: events.getHistory(id).length,
        nextPromoted: next.promoted.length,
        nextWaiting: next.waiting.length,
      };
      expect(observed).toEqual({
        refused: 1,
        state: 'active',
        publisher: null,
        events: 1,
        nextPromoted: 0,
        nextWaiting: 0,
      });
      observeCase('V11', 'V11-B', 'metadata', observed);
    } finally {
      env.close();
    }
  });
  it('records executed for a failed ordinary content write while the old clause survives', async () => {
    const env = await createKnowledgeRuntime();
    try {
      const { executor, proposals } = services(env);
      const id = 'patch';
      const entry = await env.seed(seed(id));
      const proposal = submit(env, id);
      const persist = env.writer.persist.bind(env.writer);
      let refused = 0;
      const fault = vi.spyOn(env.writer, 'persist').mockImplementation((item) => {
        if (item.doClause === 'Use precisely five seconds.') {
          refused++;
          return null;
        }
        return persist(item);
      });
      const report = await executor.executeOne(proposal.id);
      fault.mockRestore();
      const saved = await env.repo.findById(id);
      const text = readFileSync(join(env.root, saved!.sourceFile!), 'utf8');
      const observed = {
        refused,
        executed: report.executed.length,
        decision: proposals.findById(proposal.id)?.status,
        actualState: saved?.lifecycle,
        dbKeptOld: saved?.doClause === entry.doClause,
        fileKeptOld: text.includes(entry.doClause) && !text.includes('Use precisely five seconds.'),
      };
      expect(observed).toEqual({
        refused: 1,
        executed: 1,
        decision: 'executed',
        actualState: 'active',
        dbKeptOld: true,
        fileKeptOld: true,
      });
      observeCase('V11', 'V11-C', 'patch', observed);
    } finally {
      env.close();
    }
  });
  it('counts scanned evolving rows before pending and uses a strict age comparison', async () => {
    const env = await createKnowledgeRuntime();
    try {
      const { lifecycle } = services(env);
      const day = 86_400_000,
        now = Date.UTC(2026, 10, 10);
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(now);
      await env.repo.create(
        new KnowledgeEntry({ ...seed('changing', 'evolving'), updatedAt: (now - 7 * day) / 1000 }),
      );
      await env.repo.create(
        new KnowledgeEntry({ ...seed('pending', 'pending'), updatedAt: (now - 31 * day) / 1000 }),
      );
      const first = await lifecycle.checkTimeouts(1);
      const before = (await env.repo.findById('pending'))?.lifecycle;
      vi.setSystemTime(now + 1);
      const next = await lifecycle.checkTimeouts(2);
      const observed = {
        checked: first.checked,
        changedAtSevenDays: first.timedOut.length,
        before,
        after: next.timedOut.map((x) => x.fromState),
      };
      expect(observed).toEqual({
        checked: 1,
        changedAtSevenDays: 0,
        before: 'pending',
        after: ['evolving', 'pending'],
      });
      observeCase('V11', 'V11-D', 'age', observed);
    } finally {
      env.close();
    }
  });
});

describe('Atlas reading', () => {
  it('reassigns ranks after duplicate regions, missing rows and deprecated entries', async () => {
    const projector = new KnowledgeTruthProjector({
      findByIds: () => [
        { id: 'a', lifecycle: 'pending' },
        { id: 'b', lifecycle: 'active' },
        { id: 'retired', lifecycle: 'deprecated' },
      ],
    });
    const answer = await projector.project({
      dense: ['orphan', 'retired', 'a', 'a', 'b'].map((recipeId, index) => ({
        id: 'd' + index,
        item: { recipeId },
        score: 1 - index / 10,
      })),
      sparse: [{ id: 'b' }, { id: 'a' }],
      alpha: 0.5,
      rrfK: 60,
    });
    const observed = {
      order: answer.candidates.map((c) => c.recipeId),
      ranks: answer.candidates.map((c) => [c.denseRank, c.sparseRank]),
      orphan: answer.filteredOrphanCount,
      retired: answer.filteredDeprecatedCount,
      aggregated: answer.aggregatedRegionCount,
    };
    expect(observed).toEqual({
      order: ['a', 'b'],
      ranks: [
        [1, 2],
        [2, 1],
      ],
      orphan: 1,
      retired: 1,
      aggregated: 1,
    });
    expect(answer.candidates[0].rrfContribution.total).toBeCloseTo(0.5 / 61 + 0.5 / 62, 12);
    observeCase('V12', 'V12-A', 'ranks', observed);
  });
  it('stops on the raw candidate budget even if no live item survives', async () => {
    const windows: number[] = [];
    const retriever = new HybridCandidateRetriever({
      sparse: (_q, { limit }) => {
        windows.push(limit);
        return Array.from({ length: limit }, (_, i) => ({ id: 'item-' + i }));
      },
    });
    const projector = new KnowledgeTruthProjector({ findByIds: () => [] });
    const policy = new KnowledgeRetrievalPolicy(retriever, projector, {
      initialCandidateWindow: 1,
    });
    const result = await policy.retrieve({
      query: 'timeout',
      mode: 'keyword',
      candidateBudget: 10,
      topK: 1,
    });
    const observed = {
      windows,
      returned: result.candidates.length,
      orphans: result.diagnostics.filteredOrphanCount,
      limit: result.diagnostics.candidateBudgetReached,
      rounds: result.diagnostics.refillRounds,
    };
    expect(observed).toEqual({
      windows: [4, 8, 10],
      returned: 0,
      orphans: 10,
      limit: true,
      rounds: 2,
    });
    observeCase('V12', 'V12-B', 'windows', observed);
  });
  it('distinguishes repository and raw rule selection on the same database', async () => {
    const env = await createKnowledgeRuntime();
    try {
      for (const state of ['pending', 'staging', 'active', 'evolving', 'decaying', 'deprecated'])
        await env.seed(seed(state, state));
      await env.seed({
        ...seed('boundary'),
        kind: 'pattern',
        knowledgeType: 'boundary-constraint',
      });
      const rules = (engine: GuardCheckEngine) =>
        engine
          .getRules('typescript')
          .filter((r) => r.id?.startsWith('atlas-'))
          .map((r) => r.id + ':' + r.severity)
          .sort();
      const injected = rules(new GuardCheckEngine(null, { knowledgeRepo: env.repo }));
      const raw = rules(
        new GuardCheckEngine(
          env.runtime.sqlite as unknown as ConstructorParameters<typeof GuardCheckEngine>[0],
        ),
      );
      const observed = { injected, raw };
      expect(raw).toEqual([
        'atlas-active:error',
        'atlas-decaying:warning',
        'atlas-evolving:error',
        'atlas-staging:error',
      ]);
      expect(injected).toEqual([...raw, 'atlas-boundary:error'].sort());
      observeCase('V12', 'V12-C', 'guard', observed);
    } finally {
      env.close();
    }
  });
});
