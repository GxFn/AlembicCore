// 导出名按文件模块解析。package exports、类的成员和模块导出属于三种不同的查询。
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { analyze } from './analysis.mjs';
import { dependencyGraph } from '../src/graph-model.ts';
const data = resolve(import.meta.dirname, '../data');
const read = (key) => JSON.parse(readFileSync(resolve(data, key + '.json'), 'utf8'));
const imports = read('import-graph').edges;
const paths = [
  ...new Set(
    read('documents').flatMap(
      (d) =>
        dependencyGraph(d.topicId, d.dependencySelection, imports)?.nodes.map((n) => n.id) ?? [],
    ),
  ),
].sort();
const analysis = analyze(resolve(data, '../..'), paths);
const projection = Object.fromEntries(
  paths.map((path) => [path, analysis.exportsFor(path).map((s) => s.name)]),
);
const file = resolve(data, 'dependency-exports.json');
const expected = JSON.stringify(projection, null, 2) + '\n';
if (process.argv.includes('--write')) writeFileSync(file, expected);
else if (readFileSync(file, 'utf8') !== expected)
  throw Error('dependency-exports drift: 核对文件导出后运行 inventory:write');
console.log('F0 · 已核对 ' + paths.length + ' 个模块的文件级导出');
