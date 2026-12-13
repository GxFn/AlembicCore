import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildBrowserAssets, readBrowserInputs } from '../scripts/browser-assets.mjs';
import { readingBoard, renderBranch, scoreRows, sceneLink } from '../src/reading-lab.ts';
import { viewQuery, readPosition } from '../src/graph-position.ts';
import { createScope } from '../src/dependency-scope.ts';
import { inspect } from '../src/dependency-details.ts';
import { arrange, crossings } from '../src/dependency-layout.ts';
const input = readBrowserInputs(fileURLToPath(new URL('..', import.meta.url)));
const projection = buildBrowserAssets(input);
function topic(id, v = projection) {
  return JSON.parse(v.assets.get(v.bootstrap.assets['topic:' + id].url)).data;
}
test('五个专题的路径均由本页输入支持，每个条件的每一步都有可解析的实现', () => {
  let count = 0;
  for (const id of ['10', '11', '13', '14', '15']) {
    const { document: d } = topic(id),
      lab = d.readingLab;
    assert.ok(readingBoard(d).includes(lab.title));
    assert.ok(lab.contract.includes('@alembic/core/'));
    assert.equal(new Set(lab.routes.map((x) => x.id)).size, lab.routes.length);
    const checked = [...d.testPaths, ...d.sourcePaths];
    for (const source of Object.values(d.readingSources)) {
      assert.ok(checked.includes(source.path));
      const code = readFileSync(new URL('../../' + source.path, import.meta.url), 'utf8');
      assert.ok(
        code
          .split('\n')
          .slice(source.start - 1, source.end)
          .join('\n')
          .includes(source.excerpt),
        source.path,
      );
      if (source.relation) assert.ok(source.excerpt.includes('expect('));
    }
    for (const row of lab.rows) assert.equal(row.length, 3);
    for (const r of lab.routes) {
      count++;
      assert.equal(r.values.length, lab.rows.length);
      if (r.run) assert.ok(d.observedCases[r.run]?.digest, r.run);
      if (r.assertion) assert.ok(d.readingSources['assert-' + r.assertion].relation, r.assertion);
      if (r.compare)
        assert.ok(
          d.compare.some((c) => c.choices.some((v) => v.edge.endsWith('/' + r.compare))),
          r.compare,
        );
      for (const [i, [key, title]] of r.path.entries()) {
        const s = d.readingSources[key];
        assert.ok(s?.symbol && s.start > 0, key);
        const html = renderBranch(d, r, i);
        assert.ok(html.includes(title) && html.includes('step=' + key));
        assert.equal((html.match(/aria-pressed="true"/g) ?? []).length, 1);
      }
    }
  }
  assert.equal(count, 19);
});
test('拒写、无改动、来源表部分写入的证明边界互不借用', () => {
  const { document: d } = topic('14');
  const byId = Object.fromEntries(d.readingLab.routes.map((r) => [r.id, r]));
  assert.equal(byId.refused.run, 'V11-C');
  assert.equal(byId.refused.values[4], '未观测');
  assert.match(byId.merge.values[0], /rejected/);
  assert.ok(!byId.noop.path.some(([id]) => id === 'PR-04'));
  assert.equal(byId.refs.run, undefined);
  assert.equal(byId.refs.assertion, undefined);
  assert.ok(d.readingSources.save.start < d.readingSources.bridge.start);
  assert.match(d.readingSources.bridge.excerpt, /deleteByRecipeId[\s\S]*upsert/);
  assert.match(d.readingSources['PR-02'].excerpt, /applyProposal/);
  assert.ok(renderBranch(d, byId.refs, 2).includes('仅源码'));
  const stale = structuredClone(input);
  stale.book.runs.find((x) => x.id === 'V11').status = 'stale';
  assert.equal(topic('14', buildBrowserAssets(stale)).document.observedCases['V11-C'], undefined);
});
test('等权 RRF 与独立试算遵守名次、权重和破平局条件', () => {
  const first = scoreRows(0.5);
  assert.deepEqual(
    first.map((x) => x.id),
    ['a', 'b'],
  );
  assert.equal(first[0].score, first[1].score);
  assert.equal(first[0].score, 0.5 / 61 + 0.5 / 62);
  assert.equal(scoreRows(0.25)[0].id, 'b');
  assert.equal(scoreRows(0.75)[0].id, 'a');
  assert.equal(sceneLink('14', 'merge', 'PR-08'), '#14~details?scene=merge&step=PR-08');
});
test('图的场景、位置和缩放可重开，不接受跨主题或无效相机', () => {
  const g = topic('14').dependency;
  const view = {
    mode: 'all',
    focus: g.nodes[0].id,
    selected: 'dep-14-7',
    list: false,
    zoom: 1.2,
    x: 24,
    y: -17,
    seed: 4,
  };
  const q = viewQuery(view, 905, new URLSearchParams('via=14.merge.PR-08&extra=bad'));
  assert.equal(q.get('via'), '14.merge.PR-08');
  assert.equal(q.get('extra'), null);
  assert.deepEqual(readPosition(g, q, 905, g.nodes[0].id).view, view);
  assert.equal(readPosition(g, q, 337, g.nodes[0].id).same, false);
  assert.equal(readPosition(topic('10').dependency, q, 905, ''), undefined);
  q.set('camera', '905,Infinity,NaN,0,9');
  q.set('view', 'constructor');
  const safe = readPosition(g, q, 905, g.nodes[0].id);
  assert.equal(safe.view.zoom, 1);
  assert.equal(safe.view.mode, 'overview');
});
test('905px 的六张全量图不增加交叉，四张减少，镜像布局保持端口方位', async () => {
  for (const [id, limit] of Object.entries({ '04': 1, '07': 0, '08': 0, 12: 1, 14: 1, 15: 1 })) {
    const g = topic(id).dependency;
    const drawing = await arrange(g, 905);
    assert.ok(crossings(drawing.edges) <= limit, id);
    for (const e of g.edges) {
      const source = drawing.nodes.find((n) => n.id === e.from),
        dest = drawing.nodes.find((n) => n.id === e.to);
      const points = drawing.edges.find((x) => x.id === e.id).points;
      assert.ok(
        Math.abs(source.x + source.w - points[0].x) < 0.002 &&
          Math.abs(dest.x - points.at(-1).x) < 0.002,
        e.id,
      );
    }
  }
  const { document: d, dependency: g } = topic('02');
  const scope = createScope(g, d.dependencyGuide);
  assert.ok(inspect(scope.start, g, d).includes('静态环'));
  scope.destroy();
});
