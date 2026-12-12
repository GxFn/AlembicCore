import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildBrowserAssets, readBrowserInputs } from '../scripts/browser-assets.mjs';
import { dependencyGraph } from '../src/graph-model.ts';
import { dependencyEvidence } from '../src/dependency-content.ts';
const root = fileURLToPath(new URL('../', import.meta.url));
const input = readBrowserInputs(root);
const read = (path) => fs.readFileSync(new URL('../../' + path, import.meta.url), 'utf8');
const graph = (d) =>
  dependencyGraph(d.topicId, d.dependencySelection, input.imports.edges, d.dependencyNotes);
const topic = (v, id) => JSON.parse(v.assets.get(v.bootstrap.assets['topic:' + id].url)).data;
test('每条精选依赖都保留两端、原始语句、导入行和有效的可追踪引用', () => {
  const paths = new Set(input.inventory.files.map((f) => f.path));
  for (const d of input.documents) {
    const g = graph(d);
    assert.ok(d.body.includes('<!-- atlas:decision -->'));
    for (const e of g.edges) {
      const imp = e.dependency;
      const source = read(e.from);
      assert.equal(imp.to, e.to);
      assert.ok(source.includes(imp.excerpt));
      assert.ok(source.split('\n')[imp.line - 1].includes(imp.excerpt.split('\n')[0]));
      for (const b of imp.bindings ?? []) {
        if (b.definition) assert.ok(paths.has(b.definition.path));
        for (const site of b.sites) {
          assert.ok(source.split('\n')[site.line - 1].includes(b.local));
          assert.ok(source.includes(site.excerpt));
        }
      }
    }
  }
});
test('重复源码片段不伪造唯一行号，明确显示的行必须命中实际源码和断言', () => {
  const cache = new Map();
  const get = (p) => {
    if (!cache.has(p)) cache.set(p, read(p));
    return cache.get(p);
  };
  for (const doc of input.documents)
    for (const e of doc.diagrams.flatMap((g) => g.edges)) {
      for (const [record, excerpt] of [
        [e.source, e.source.excerpt],
        [e.test, e.test.assertionExcerpt],
      ]) {
        if (!excerpt) continue;
        const bytes = get(record.path);
        if (bytes.indexOf(excerpt) !== bytes.lastIndexOf(excerpt))
          assert.equal(record.line, undefined);
        if (record.line)
          assert.equal(bytes.slice(0, bytes.indexOf(excerpt)).split('\n').length, record.line);
      }
    }
});
test('原依赖链接直接进入计数集合的四个真实查询点，另可由符号或编号搜索', () => {
  const v = buildBrowserAssets(input);
  const { dependency } = topic(v, '14');
  const e = dependency.edges.find((x) => x.id === 'dep-14-0');
  assert.equal(e.dependency.bindings[0].name, 'COUNTABLE_LIFECYCLES');
  assert.equal(e.dependency.bindings[0].sites.length, 4);
  assert.ok(
    e.dependency.bindings[0].sites.every(
      (s) => s.owner === 'ConsolidationAdvisor.#loadRelatedRecipes',
    ),
  );
  const html = dependencyEvidence(e, '14');
  assert.ok(html.includes('findAllByLifecyclesAndCategory'));
  assert.ok(html.includes('#14~e-comparison-pool--POOL-02'));
  const search = JSON.parse(v.assets.get(v.bootstrap.assets.search.url)).data;
  assert.ok(
    search.entries.some(
      (s) =>
        s.route === '#14~e-dependencies-14--dep-14-0' && s.text.includes('countable_lifecycles'),
    ),
  );
  const mixed = dependency.edges.find((x) => x.id === 'dep-14-1');
  assert.equal(mixed.dependency.bindings.filter((b) => b.typeOnly).length, 3);
  assert.equal(
    mixed.dependency.bindings.find((b) => b.name === 'RecipeSimilarity').typeOnly,
    false,
  );
});
test('证据关联只接受实际核验的同文件同测试同断言，拒绝陈旧和近似匹配', () => {
  const key = 'proposal-update-and-failure/PR-04';
  const get = (data) => topic(buildBrowserAssets(data), '14').navigation.runsByEdge[key];
  const modified = structuredClone(input);
  const run = modified.book.runs.find((r) => r.id === 'V11');
  const item = run.caseEvidence.find((c) => c.id === 'V11-C');
  assert.equal(get(input)?.[0]?.id, 'V11-C');
  run.status = 'stale';
  assert.equal(get(modified), undefined);
  run.status = 'passed';
  item.assertion.assertionExcerpt = 'expect(unrelated)';
  assert.equal(get(modified), undefined);
});
test('不把类型导入描述成实例构造，不允许原始文本注入证据标签', () => {
  const e = structuredClone(
    graph(input.documents.find((d) => d.topicId === '14')).edges.find((x) => x.id === 'dep-14-8'),
  );
  assert.equal(e.kind, 'type');
  e.dependency.excerpt = '<script>bad()</script>';
  const html = dependencyEvidence(e, '14');
  assert.ok(html.includes('只提供类型'));
  assert.ok(!html.includes('<script>'));
});
test('运行报告展示完整的期望值和实际读回，空关联不显示占位', async () => {
  const { caseEvidenceMarkdown } = await import('../src/case-content.ts');
  const run = input.book.runs.find((r) => r.id === 'V11');
  const text = caseEvidenceMarkdown(run, input.book);
  assert.ok(text.includes('实际读回'));
  assert.ok(text.includes("decision: 'executed'"));
  assert.ok(text.includes('fileKeptOld: true'));
  assert.ok(!text.includes('本case未声明'));
  assert.ok(!text.includes('回到旅程　\n'));
  for (const r of input.book.runs.slice(9))
    for (const c of r.caseEvidence) assert.ok(c.assertion.assertionExcerpt.endsWith(';'));
});
test('层叠状态集合的定义和四次引用保持可读，静态类型引用不带错误的常量正文', () => {
  const g = graph(input.documents.find((d) => d.topicId === '14'));
  const [b] = g.edges[0].dependency.bindings;
  assert.match(b.definition.excerpt, /Lifecycle.PENDING/);
  assert.match(b.sites[0].excerpt, /findAllByLifecyclesAndCategory/);
  assert.ok(!g.edges.find((e) => e.id === 'dep-14-8').dependency.bindings[0].definition.excerpt);
});
