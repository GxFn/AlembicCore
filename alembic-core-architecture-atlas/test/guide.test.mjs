import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import { comparisons, walk } from '../src/guide.ts';
import { mermaidSource } from '../src/graph-model.ts';
import { buildBrowserAssets, readBrowserInputs } from '../scripts/browser-assets.mjs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const input = readBrowserInputs(root);
test('每个专题有可查证的情境，每个选项绑定同页的结论、代码与对应图', () => {
  const { bootstrap, assets } = buildBrowserAssets(input);
  const ids = new Set();
  const search = JSON.parse(assets.get(bootstrap.assets.search.url)).data.entries;
  for (const d of input.documents) {
    const html = comparisons(d);
    assert.ok(d.compare?.length);
    const topic = bootstrap.topics.find((t) => t.id === d.topicId);
    for (const c of d.compare) {
      assert.ok(!ids.has(c.id) && c.choices.length >= 2);
      ids.add(c.id);
      assert.ok(topic.cases.find((x) => x.id === c.id && x.title === c.title));
      assert.ok(search.find((x) => x.id === c.id && x.route === '#' + d.topicId + '~' + c.id));
      for (const v of c.choices) {
        const [graph, edge] = v.edge.split('/');
        assert.ok(
          d.diagrams.find((g) => g.id === graph).edges.find((e) => e.id === edge)?.source.excerpt,
        );
        assert.ok(v.result.trim() && v.why.trim() && v.when.trim());
        assert.ok(html.includes('#' + d.topicId + '~e-' + graph + '--' + edge));
        assert.ok(html.includes('#' + d.topicId + '~graph-' + graph));
      }
    }
  }
});
test('拒绝丢失的情境证据，特殊字符不会成为 HTML', () => {
  const d = structuredClone(input.documents[0]);
  d.compare[0].choices[0].why = '<script>alert("bad")</script>';
  assert.ok(!comparisons(d).includes('<script>'));
  d.compare[0].choices[0].edge = 'unknown/edge';
  assert.throws(() => comparisons(d), /未解析情境依据/);
});
test('每条旅程按原步骤绑定交接双方、解释、稳定锚点和源码', () => {
  for (const j of input.book.journeys) {
    const html = walk(j);
    const roles = new Set();
    for (const [i, s] of j.steps.entries()) {
      const { from, to, meaning, message } = s.exchange;
      assert.ok(from && to && meaning && message && s.source.excerpt);
      roles.add(from);
      roles.add(to);
      assert.ok(html.includes('data-step="' + i + '"'));
      assert.ok(html.includes('href="#journeys~' + s.id + '"'));
    }
    assert.equal(roles.size, 4);
    assert.equal(html.match(/data-note=/g).length, j.steps.length);
  }
});
test('六态图和参数化测试的合法方向一致，时序图消息保持顺序', () => {
  const diagrams = input.documents.flatMap((d) => d.diagrams);
  const graph = diagrams.find((g) => g.id === 'knowledge-lifecycle');
  assert.ok(mermaidSource(graph).startsWith('stateDiagram-v2'));
  const testFile = fs.readFileSync(
    new URL('../../test/Lifecycle.test.ts', import.meta.url),
    'utf8',
  );
  const pairs = [
    ...testFile
      .split('const validTransitions = [')[1]
      .split('];')[0]
      .matchAll(/\['(\w+)', '(\w+)'\]/g),
  ].map(([, from, to]) => from + '>' + to);
  assert.equal(pairs.length, 14);
  assert.deepEqual(graph.edges.map((e) => e.from + '>' + e.to).sort(), pairs.sort());
  for (const g of diagrams.filter((g) => g.format === 'sequence')) {
    const source = mermaidSource(g);
    assert.ok(source.startsWith('sequenceDiagram'));
    assert.deepEqual(
      source
        .split('\n')
        .filter((s) => s.includes('->>'))
        .map((s) => s.split(' : ')[1]),
      g.edges.map((e) => e.label),
    );
  }
});
test('提案页区分补丁成功、跳过、失败与合并拒绝，保留已发布的旧证据定位', () => {
  const doc = input.documents.find((d) => d.topicId === '14');
  const first = doc.diagrams.find((g) => g.id === 'proposal-update-and-failure');
  const edge = (id) => first.edges.find((e) => e.id === id);
  assert.equal(edge('PR-01').to, edge('PR-02').from);
  assert.equal(edge('PR-03').to, edge('PR-09').from);
  assert.equal(edge('PR-09').to, 'done');
  assert.equal(edge('PR-06').to, 'done');
  assert.equal(edge('PR-08').to, 'refused');
  assert.ok(edge('PR-08').test.assertionExcerpt.includes('rejected'));
  assert.equal(doc.compare.find((c) => c.id === 'case-14-1').choices.length, 4);
  assert.equal(doc.compare.find((c) => c.id === 'case-14-2').choices.length, 4);
});
test('目录层、缩略图统计和图表总数都能回到实际数据', async () => {
  const { home } = await import('../src/guide.ts');
  const { bootstrap } = buildBrowserAssets(input);
  const html = home(bootstrap);
  const dirs = new Set([...html.matchAll(/href="#files~src\/([^/]+)\/"/g)].map((m) => m[1]));
  assert.equal(dirs.size, 9);
  for (const key of dirs)
    assert.ok(input.inventory.files.some((f) => f.path.startsWith('src/' + key + '/')));
  assert.equal(
    bootstrap.topics.reduce((n, t) => n + t.graphCount, 0),
    input.summary.diagramCount,
  );
  assert.equal(
    bootstrap.topics.reduce((n, t) => n + t.moduleCount, 0),
    input.summary.moduleCount,
  );
  assert.ok(!html.includes('original-unavailable'));
  assert.ok(!html.includes('历史摘要'));
});
test('缺失的执行材料不渲染空卡片，也不会覆盖现存的结构记录', async () => {
  const { runsPage } = await import('../src/book-content.ts');
  const runs = [{ id: 'V00', status: 'missing', title: '缺失样本' }];
  assert.ok(!runsPage({ runs }).includes('缺失样本'));
  assert.equal(runs.length, 1);
});
