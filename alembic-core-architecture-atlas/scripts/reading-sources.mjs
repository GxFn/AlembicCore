// 只从本专题已经纳入指纹的本仓源码和断言提取片段。页面与便携构建不读仓库文件。
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import ts from 'typescript';
import { testCases, walk } from './analysis.mjs';
const root = resolve(import.meta.dirname, '../..');
const data = resolve(import.meta.dirname, '../data');
const docs = JSON.parse(readFileSync(resolve(data, 'documents.json'), 'utf8'));
const index = {};
const cache = new Map();
for (const d of docs) {
  const lab = d.readingLab;
  if (!lab) continue;
  const refs = (index[d.topicId] = {});
  function load(path) {
    if (
      ![...d.testPaths, ...d.sourcePaths].includes(path) ||
      !/^(?:src|test|alembic-core-architecture-atlas\/probes)\//.test(path) ||
      path.includes('..')
    )
      throw Error('unbound-reading-file ' + path);
    if (!cache.has(path)) cache.set(path, readFileSync(resolve(root, path), 'utf8'));
    return cache.get(path);
  }
  for (const [id, c] of Object.entries({ ...lab.citations, ...d.businessFlows?.citations })) {
    const { path, symbol, start, end, match } = c;
    const raw = load(path),
      excerpt = raw
        .split('\n')
        .slice(start - 1, end)
        .join('\n');
    const unit = d.testPaths.includes(path);
    if (
      !excerpt.includes(match) ||
      !raw.includes(symbol.split(/\.#?/).at(-1)) ||
      start < 1 ||
      end < start
    )
      throw Error('reading-anchor-drift ' + id);
    if (unit && !excerpt.includes('expect(')) throw Error('reading-test-without-expect ' + id);
    refs[id] = { path, symbol, start, end, excerpt, ...(unit ? { relation: c.relation } : {}) };
  }
  const canonical = d.diagrams.flatMap((g) => g.edges);
  function project(id, test = false) {
    const key = test ? 'assert-' + id : id;
    if (refs[key]) return;
    if (refs[id]?.relation && test) {
      refs[key] = refs[id];
      return;
    }
    const edge = canonical.find((e) => e.id === id);
    if (!edge) throw Error('unknown-reading-step ' + id);
    const item = test ? edge.test : edge.source;
    const path = item.path,
      symbol = test ? item.caseTitle : item.symbol,
      excerpt = test ? item.assertionExcerpt : item.excerpt;
    if (!path || !symbol || !excerpt) throw Error('empty-reading-anchor ' + id);
    const raw = load(path);
    let starts = raw
      .split(excerpt)
      .slice(0, -1)
      .map((_, i, parts) => parts.slice(0, i + 1).join(excerpt).length);
    if (item.line) starts = starts.filter((x) => raw.slice(0, x).split('\n').length === item.line);
    if (starts.length > 1 && test) {
      const sf = ts.createSourceFile(path, raw, ts.ScriptTarget.Latest, true);
      const cases = testCases(sf).filter((c) => c.title === symbol);
      starts = starts.filter((x) => cases.some((c) => x >= c.node.pos && x < c.node.end));
    }
    if (starts.length !== 1) throw Error('ambiguous-reading-source ' + key + ' ' + starts.length);
    // 有的证据只锚定多行 expect 的 rejects 尾部。展示时沿 AST 扩到同一断言，
    // 不借用前一条用例的 expect，也不改原锚点。
    let offset = starts[0],
      fragment = excerpt;
    if (test && !excerpt.includes('expect(')) {
      const sf = ts.createSourceFile(path, raw, ts.ScriptTarget.Latest, true);
      walk(sf, (node) => {
        if (
          ts.isExpressionStatement(node) &&
          node.getStart(sf) <= starts[0] &&
          node.end >= starts[0] + excerpt.length &&
          node.getText(sf).includes('expect(')
        ) {
          offset = node.getStart(sf);
          fragment = node.getText(sf);
        }
      });
      if (!fragment.includes('expect(')) throw Error('unresolved-assertion ' + id);
    }
    const start = raw.slice(0, offset).split('\n').length;
    refs[key] = {
      path,
      symbol,
      start,
      end: start + fragment.split('\n').length - 1,
      excerpt: fragment,
      ...(test ? { relation: item.relation } : {}),
    };
  }
  for (const g of d.businessFlows?.groups ?? []) {
    for (const [id, step] of Object.entries(g.steps)) {
      if (!canonical.some((e) => e.id === step.edge))
        throw Error('unknown-original-edge ' + g.id + '/' + id);
      project(step.source ?? step.edge);
    }
    for (const c of g.cases) if (c.assertion) project(c.assertion, true);
  }
  for (const r of lab.routes) {
    for (const [id] of r.path) project(id);
    if (r.assertion) project(r.assertion, true);
  }
}
const file = resolve(data, 'reading-sources.json'),
  bytes = JSON.stringify(index, null, 2) + '\n';
if (process.argv.includes('--write')) writeFileSync(file, bytes);
else if (readFileSync(file, 'utf8') !== bytes) throw Error('reading-sources-drift');
console.log(
  '阅读路径 · ' +
    Object.values(index).reduce((n, v) => n + Object.keys(v).length, 0) +
    ' 处实现与断言定位',
);
