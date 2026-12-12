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
