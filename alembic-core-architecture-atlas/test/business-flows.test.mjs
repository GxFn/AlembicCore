import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { buildBrowserAssets, readBrowserInputs } from '../scripts/browser-assets.mjs';
import {
  flows,
  selection,
  flowLink,
  resolveFlow,
  proofLabels,
  originalEdge,
  evidenceFor,
  states,
  split,
  flowSearch,
} from '../src/flow-model.ts';
import { rankingTrace } from '../src/flow-ranking.ts';
import { flowPage } from '../src/flows.ts';

const input = readBrowserInputs(fileURLToPath(new URL('../', import.meta.url)));
const v = buildBrowserAssets(input);
function journey(group) {
  const [, topic] = flows.find(([id]) => id === group);
  const d = JSON.parse(v.assets.get(v.bootstrap.assets['topic:' + topic].url)).data.document;
  const g = d.businessFlows.groups.find((x) => x.id === group);
  return { d, g, get: (id) => g.cases.find((c) => c.id === id) };
}
test('推演 · 每个步骤绑定本专题原图和精确输入，状态只能由已经发生的变更产生', () => {
  let cases = 0,
    steps = 0;
  const linked = new Set();
  for (const [id, topic, title] of flows) {
    const { d, g } = journey(id);
    assert.equal(g.label, title);
    const fields = g.fields.map(([k]) => k);
    assert.equal(new Set(fields).size, fields.length);
    assert.equal(new Set(g.cases.map((c) => c.id)).size, g.cases.length);
    const edges = new Set(d.diagrams.flatMap((graph) => graph.edges.map((e) => e.id)));
    for (const c of g.cases) {
      if (c.route) {
        assert.ok(d.readingLab.routes.some((x) => x.id === c.route));
        linked.add(topic + '/' + c.route);
      }
      assert.equal(c.inputs.length, g.axes.length);
      assert.ok(c.path.length && new Set(c.path).size === c.path.length);
      assert.ok(!c.recover || c.path.includes(c.recover));
      assert.ok(c.against !== c.id && g.cases.some((x) => x.id === c.against));
      assert.ok(!evidenceFor(d, c).missing);
      cases++;
      const { series } = states(g, c);
      for (const [i, key] of c.path.entries()) {
        steps++;
        const step = g.steps[key],
          anchor = d.readingSources[step.source ?? step.edge];
        assert.ok(step.actor && step.action && step.rule && step.result);
        assert.ok(edges.has(step.edge));
        assert.equal(originalEdge(d, g, key).edge.id, step.edge);
        assert.ok(anchor?.symbol && anchor.start > 0 && anchor.end >= anchor.start, key);
        assert.ok(
          readFileSync(new URL('../../' + anchor.path, import.meta.url), 'utf8')
            .split('\n')
            .slice(anchor.start - 1, anchor.end)
            .join('\n')
            .includes(anchor.excerpt),
        );
        for (const field of Object.keys(step.changes))
          assert.ok(fields.includes(field), key + ' ' + field);
        for (const field of fields) {
          if (!(field in step.changes)) assert.equal(series[i][field], series[i + 1][field]);
          assert.ok(!series[i + 1][field].startsWith('$'));
        }
      }
    }
  }
  assert.equal(linked.size, 19);
  assert.equal(cases, 30);
  assert.equal(steps, 151);
});
test('推演 · 每对情境互换时分歧对称，短路径停在末步，所有页签深链接可还原', () => {
  let pairs = 0;
  for (const [id] of flows) {
    const { d, g } = journey(id);
    for (const a of g.cases)
      for (const b of g.cases) {
        if (a === b) continue;
        pairs++;
        const aSide = split(g, a, b),
          bSide = split(g, b, a);
        assert.ok(aSide.field && aSide.inputs.length);
        assert.equal(aSide.index, bSide.index);
        assert.equal(aSide.field, bSide.field);
        assert.deepEqual(aSide.left.final, bSide.right.final);
        assert.ok(aSide.at >= aSide.index);
        for (let i = 0; i < aSide.index; i++)
          assert.deepEqual(aSide.left.series[i + 1], aSide.right.series[i + 1]);
        for (const step of a.path)
          for (const proof of Object.keys(proofLabels)) {
            const link = selection(g, { current: a.id, against: b.id, step, proof });
            const resolved = resolveFlow(d, flowLink(link));
            assert.deepEqual(resolved.state, link);
            const html = flowPage(d, flowLink(link), '84fa5b4');
            assert.match(html, /aria-current="step"/);
            assert.ok(html.includes(a.returned) && html.includes(b.returned));
            assert.ok(!html.includes('undefined</'));
          }
      }
  }
  assert.equal(pairs, 86);
});
test('推演 · 拒写、写后中断和成功只展示各自的证据', () => {
  const { d, g, get } = journey('proposal');
  const refused = get('refused'),
    refs = get('refs');
  assert.equal(evidenceFor(d, refused).run, 'V11-C');
  assert.equal(evidenceFor(d, refs).run, undefined);
  assert.equal(evidenceFor(d, refs).test, undefined);
  const a = states(g, refused),
    b = states(g, refs);
  assert.equal(a.series[3].state, 'evolving');
  assert.equal(a.series[3].proposal, 'observing');
  assert.equal(a.final.proposal, 'executed');
  assert.equal(a.final.public, '未验证');
  assert.match(a.final.db, /旧条款/);
  assert.match(b.final.db, /已提交/);
  assert.match(b.final.refs, /部分/);
  assert.equal(split(g, refs, get('with-refs')).index, 5);
  assert.equal(split(g, refs, get('changed')).inputs.length, 2);
  assert.equal(split(g, get('noop'), get('merge')).field, 'proposal');
  d.observedCases['V11-C'].testTitle = 'wrong';
  assert.equal(evidenceFor(d, refused).run, undefined);
});
test('推演 · 同一创建中断后，解除触发器与 dryRun 都不提前修复主行', () => {
  const { g, get } = journey('write');
  const x = split(g, get('split'), get('repair'));
  assert.equal(x.index, 4);
  assert.equal(x.at, 6);
  assert.equal(x.left.final.file, x.right.final.file);
  assert.match(x.right.series[6].db, /无主行/);
  assert.match(x.right.final.db, /pending/);
  assert.equal(x.left.final.event, x.right.final.event);
  assert.equal(states(g, get('dry')).final.db, x.left.final.db);
  assert.equal(get('blocked').path.at(-1), 'KR-01');
});
test('推演 · 固定候选重算两路 RRF，旧回执不覆盖手算输入或预算试算', () => {
  const { d, g, get } = journey('rank');
  const x = rankingTrace(g, get('rank')),
    y = rankingTrace(g, get('retired'));
  assert.deepEqual(
    x.kept.map((r) => [r.id, r.d, r.s]),
    [
      ['a', 1, 2],
      ['b', 2, 1],
    ],
  );
  assert.equal(x.kept[0].score, 0.5 / 61 + 0.5 / 62);
  assert.deepEqual(x.kept[0].raw, [[3, 4], [2]]);
  assert.equal(y.kept.length, 1);
  assert.equal(y.kept[0].score, 1 / 61);
  assert.deepEqual(
    y.result.map((r) => r.reason),
    ['缺少当前记录', '已弃用', '已弃用', ''],
  );
  assert.equal(evidenceFor(d, get('retired')).run, undefined);
  const budget = journey('window');
  assert.deepEqual(
    budget
      .get('budget')
      .path.map((k) => budget.g.steps[k].changes.window)
      .filter(Boolean),
    ['4', '8', '10'],
  );
  assert.equal(states(budget.g, budget.get('read-error')).final.flag, 'false');
  assert.equal(budget.get('short').path.length, 3);
});
test('推演 · 规则被 SQL 排除后不再做编译，暂存重扫也不补写 active 的发布人', () => {
  const g = journey('guard'),
    p = journey('publish');
  assert.deepEqual(g.get('raw').path, ['RULE-02', 'RULE-04']);
  assert.equal(evidenceFor(g.d, g.get('unknown')).run, undefined);
  const fail = states(p.g, p.get('metadata'));
  assert.equal(fail.series[3].state, fail.final.state);
  assert.match(fail.final.by, /null/);
  assert.equal(evidenceFor(p.d, p.get('metadata')).run, 'V11-B');
});
test('推演 · 内存重放、真实 WAL 和路由字节各有独立断言，同名 conflict 不串用', () => {
  const r = journey('replay'),
    w = journey('wal'),
    s = journey('serving');
  assert.equal(states(r.g, r.get('replay')).final.writes, '1');
  assert.equal(states(r.g, r.get('exact')).final.writes, '0');
  assert.equal(evidenceFor(r.d, r.get('conflict')).run, 'V08-P4');
  assert.equal(evidenceFor(s.d, s.get('conflict')).run, undefined);
  assert.equal(
    states(w.g, w.get('released')).final.writer,
    states(w.g, w.get('blocked')).final.writer,
  );
  assert.match(states(w.g, w.get('released')).final.disk, /一致/);
  assert.equal(s.get('empty').returned, 'write-prepared-route');
  assert.equal(s.get('same').returned, 'recover-rename-succeeded');
  assert.equal(s.get('conflict').returned, 'conflict');
});
test('推演 · 搜索索引按问题、情境、字段、异常和证据回到选中项', () => {
  const all = input.documents.flatMap(flowSearch);
  const entries = all.filter((e) => e.kind === '业务推演');
  assert.equal(entries.length, 30);
  for (const word of [
    '超时',
    '库写入中断',
    'recipe_source_refs',
    'private_corpus_revision_wal_checkpoint_incomplete',
    'invalid_regex',
    'pr-04',
    'v11-c',
  ])
    assert.ok(
      entries.some((e) => e.text.includes(word)),
      word,
    );
  assert.match(all.find((e) => e.id === 'V11-C').route, /proposal\/refused.+proof=test/);
  assert.ok(!all.some((e) => e.id === 'V08-P4' && e.route.includes('serving')));
});
