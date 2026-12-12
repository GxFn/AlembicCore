import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { buildBrowserAssets, readBrowserInputs } from '../scripts/browser-assets.mjs';
import {
  createScope,
  roles,
  shortName,
  locate,
  branch,
  lineKind,
  members,
} from '../src/dependency-scope.ts';
import { arrange, crossings, lines } from '../src/dependency-layout.ts';
import { inspect } from '../src/dependency-details.ts';
const input = readBrowserInputs(fileURLToPath(new URL('..', import.meta.url)));
const { assets, bootstrap } = buildBrowserAssets(input);
const all = input.documents.map(
  (d) => JSON.parse(assets.get(bootstrap.assets['topic:' + d.topicId].url)).data,
);
const pair = (e) => e.from.split('/').pop() + ' → ' + e.to.split('/').pop();

test('17 个专题只用原始 AST 边，角色、入口、导出、证据锚点均可反查', () => {
  let total = 0;
  for (const { dependency: g, document: d } of all) {
    const guide = d.dependencyGuide;
    assert.deepEqual(Object.keys(guide.files).sort(), g.nodes.map((n) => n.id).sort());
    assert.equal(Object.values(guide.files).filter((v) => v[2] === 'entry').length, 1);
    assert.ok([guide.title, guide.lead, guide.authority, guide.failure].every((s) => s.length > 5));
    for (const ref of guide.proof) assert.ok(branch(d, ref), ref);
    assert.equal(new Set(g.nodes.map((n) => shortName(n.id, g))).size, g.nodes.length);
    for (const n of g.nodes) {
      const [role, caption, scope] = guide.files[n.id];
      assert.ok(roles[role] && caption && ['entry', 'main', 'more'].includes(scope));
      assert.deepEqual(n.exports, input.fileExports[n.id]);
      assert.ok(locate(g, d, n.id).some((i) => i.id === n.id));
    }
    const actual = input.imports.edges.filter(
      (e) => d.dependencySelection.includes(e.from) && d.dependencySelection.includes(e.to),
    );
    assert.deepEqual(
      g.edges.map((e) => e.dependency),
      actual,
    );
    for (const [i, e] of g.edges.entries()) {
      assert.equal(e.id, 'dep-' + d.topicId + '-' + i);
      assert.equal(locate(g, d, e.id)[0].id, e.id);
      assert.ok(inspect(e.id, g, d).includes('~e-' + g.id + '--' + e.id));
    }
    total += actual.length;
  }
  assert.equal(all.length, 17);
  assert.equal(total, 175);
});

test('提案入口移除七条日志边，类型、真实调用和间接断言各有自己的依据', () => {
  const { dependency: g, document: d } = all[13];
  const c = createScope(g, d.dependencyGuide);
  const main = c.visible('overview', c.start);
  const excluded = g.edges.filter((e) => !main.edges.includes(e));
  assert.deepEqual(
    [g.nodes.length, g.edges.length, main.nodes.length, main.edges.length],
    [10, 16, 8, 9],
  );
  assert.ok(excluded.every((e) => e.to.endsWith('/Logger.ts')));
  assert.ok(
    !g.edges.some((e) =>
      /ProposalGateway.*ProposalExecutor|ProposalExecutor.*ProposalGateway/.test(pair(e)),
    ),
  );
  assert.deepEqual(
    c.visible('overview', c.start, true).edges.map((e) => e.id),
    ['dep-14-8', 'dep-14-9'],
  );
  const names = (mode) => c.visible(mode, c.start).nodes.map((n) => shortName(n.id, g));
  assert.equal(names('near').length, 5);
  assert.deepEqual(names('up'), ['ProposalExecutor.ts']);
  assert.ok(names('down').includes('Lifecycle.ts'));
  assert.ok(!c.highlight(c.start).has(d.dependencySelection[3]));
  assert.equal(c.highlight('dep-14-8').size, 3);
  assert.ok(locate(g, d, 'COUNTABLE_LIFECYCLES').some((x) => x.id === 'dep-14-0'));
  assert.ok(locate(g, d, 'PR-04').some((x) => x.id.endsWith('--PR-04')));
  assert.equal(locate(g, d, 'Logger.ts')[0].id, d.dependencySelection[9]);
  assert.ok(locate(g, d, 'ProposalExecutionResult').some((x) => x.id === c.start));
  const detail = inspect('dep-14-8', g, d);
  for (const term of [
    'type ContentPatcher',
    '第 35 行',
    'PR-02',
    'ProposalExecutor.ts:770',
    'applyProposal',
    'PR-04',
    '间接断言',
  ])
    assert.ok(detail.includes(term), term);
  assert.ok(members(g.edges[1]).includes('type EmbeddingSimProvider'));
  assert.ok(members(g.edges[1]).includes('RecipeSimilarity'));
  c.destroy();
});

test('上游和下游保留环、平行边和单向的来源，关系不越过静态选集', () => {
  for (const { dependency: g, document: d } of all) {
    const c = createScope(g, d.dependencyGuide);
    for (const n of g.nodes) {
      const near = c.visible('near', n.id);
      assert.deepEqual(
        near.edges,
        g.edges.filter((e) => e.from === n.id || e.to === n.id),
      );
      for (const mode of ['up', 'down']) {
        const ids = new Set([n.id]);
        const start = mode === 'up' ? 'to' : 'from',
          end = mode === 'up' ? 'from' : 'to';
        for (const id of ids) for (const e of g.edges) if (e[start] === id) ids.add(e[end]);
        const subset = c.visible(mode, n.id);
        assert.deepEqual(new Set(subset.nodes.map((v) => v.id)), ids);
        assert.deepEqual(
          subset.edges,
          g.edges.filter((e) => ids.has(e[start])),
        );
      }
    }
    c.destroy();
  }
  assert.deepEqual(
    all[1].dependency.edges
      .filter((e) => pair(e) === 'WriteZone.ts → WorkspaceResolver.ts')
      .map((e) => e.kind),
    ['type', 'dynamic-literal'],
  );
  assert.equal(lineKind('mixed-re-export'), 'export');
  assert.equal(lineKind('type-re-export'), 'export');
  assert.equal(lineKind('dynamic-literal'), 'dynamic');
  assert.match(inspect('dep-01-0', all[0].dependency, all[0].document), /星号再导出/);
});

function geometry(layout) {
  const { nodes, edges, vertical } = layout;
  // 浮点端口坐标统一取三位小数。允许千分之一像素的舍入，禁止穿过任何卡片内部。
  const hits = (a, b, c, d) => Math.min(b, d) - Math.max(a, c) > 0.002;
  for (const [i, n] of nodes.entries()) {
    for (const o of nodes.slice(i + 1))
      assert.ok(!hits(n.x, n.x + n.w, o.x, o.x + o.w) || !hits(n.y, n.y + n.h, o.y, o.y + o.h));
  }
  for (const { id, points } of edges) {
    const s = points[0],
      t = points.at(-1);
    assert.ok(
      vertical
        ? points[1].y > s.y && t.y > points.at(-2).y
        : points[1].x > s.x && t.x > points.at(-2).x,
      id,
    );
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i];
      assert.ok(a.x === b.x || a.y === b.y, id);
      for (const n of nodes) {
        const through =
          a.x === b.x
            ? n.x + 0.002 < a.x &&
              a.x < n.x + n.w - 0.002 &&
              hits(n.y, n.y + n.h, Math.min(a.y, b.y), Math.max(a.y, b.y))
            : n.y + 0.002 < a.y &&
              a.y < n.y + n.h - 0.002 &&
              hits(n.x, n.x + n.w, Math.min(a.x, b.x), Math.max(a.x, b.x));
        assert.ok(!through, id + ' intersects ' + n.id);
      }
    }
  }
}
test('ELK 实际路由 · 68 个入口概览无交叉，17 份全图不穿节点、不丢端口', async () => {
  for (const { dependency: g, document: d } of all) {
    const c = createScope(g, d.dependencyGuide);
    for (const [w, mode] of [
      [905, 'overview'],
      [770, 'overview'],
      [695, 'overview'],
      [337, 'overview'],
      [905, 'all'],
    ]) {
      const graph = c.visible(mode, c.start, w < 640);
      const layout = await arrange(graph, w);
      assert.equal(layout.nodes.length, graph.nodes.length);
      assert.deepEqual(
        layout.edges.map((e) => e.id),
        graph.edges.map((e) => e.id),
      );
      geometry(layout);
      if (mode === 'overview') {
        assert.equal(crossings(layout.edges), 0, g.id);
        assert.ok((w - 28) / layout.width >= (w === 695 ? 0.83 : 0.9), g.id + ' default text');
        for (const n of graph.nodes)
          assert.ok(
            graph.edges.some((e) => e.from === n.id || e.to === n.id),
            n.id,
          );
      }
    }
    c.destroy();
  }
  assert.equal(
    crossings([
      {
        points: [
          { x: 0, y: 1 },
          { x: 5, y: 1 },
        ],
      },
      {
        points: [
          { x: 2, y: 0 },
          { x: 2, y: 7 },
        ],
      },
    ]),
    1,
  );
});
test('同名文件保留区分所需的目录，长文件名换行时不省略任何字符', () => {
  for (const { dependency: g } of all)
    for (const n of g.nodes) {
      const name = shortName(n.id, g);
      const rows = lines(name, 124, (s) => s.length * 7.6);
      assert.equal(rows.join(''), name);
      assert.ok(rows.every((s) => s.length * 7.6 <= 124));
    }
  assert.deepEqual(
    all[9].dependency.nodes
      .filter((n) => n.id.endsWith('/index.ts'))
      .map((n) => shortName(n.id, all[9].dependency)),
    ['evidence-ledger/index.ts', 'knowledge/index.ts'],
  );
});
