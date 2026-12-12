import type { GraphEdge, ImportEdge } from '../schemas/model.ts';
import { escapeHtml as h } from './content.ts';

const meanings: Record<string, [string, string]> = {
  value: ['普通导入', '导入名字可用于表达式。要判断是否实际调用，请继续看引用语句和调用条件。'],
  type: ['类型导入', '这条导入只提供类型。实例可以由外层传入，真正的调用要到使用实例的位置核对。'],
  mixed: ['混合导入', '同一条语句同时引入普通名字与类型。下方按各自的声明方式区分。'],
  'type-re-export': ['类型转导出', '当前文件把类型开放给上层，编译后不会产生对应的类型值。'],
  'mixed-re-export': [
    '混合转导出',
    '同一出口提供类型和普通名字。这里描述公开范围，具体用法取决于消费方。',
  ],
  're-export': [
    '转导出',
    '当前模块把另一模块的导出继续提供给上层。导出一个服务并不会自动调用它的方法。',
  ],
  'dynamic-literal': ['按需导入', '模块名写在 import() 中，执行到这个表达式时才请求加载。'],
  'side-effect': ['副作用导入', '导入时不引入本地名字，模块初始化行为要在目标文件内核对。'],
};
export function labelForImport(kind: string) {
  return meanings[kind]?.[0] ?? kind;
}
function file(path: string, line?: number) {
  const location = path + (line ? ':' + line : '');
  return `<a href="#files~${encodeURIComponent(path)}"><code>${h(location)}</code></a> <button data-copy="${h(location)}">复制定位</button>`;
}
function bindingRow(binding: NonNullable<ImportEdge['bindings']>[number], edge: ImportEdge) {
  const title =
    binding.name === binding.local ? binding.local : binding.name + ' → ' + binding.local;
  const def = binding.definition;
  const sites = binding.sites
    .map(
      (s) =>
        `<li><div><strong>${h(s.owner)}</strong> · <button data-copy="${h(edge.from + ':' + s.line)}">复制位置 · ${s.line} 行</button></div><pre>${h(s.excerpt)}</pre></li>`,
    )
    .join('');
  return `<section class="binding-row"><strong>${h(title)}</strong>${binding.typeOnly ? ' <span class="tag">仅类型</span>' : ''}${def ? `<p>声明位置　${file(def.path, def.line)}</p>` : ''}${def?.excerpt ? `<pre>${h(def.excerpt)}</pre>` : ''}${sites ? `<details ${binding.sites.length <= 4 ? 'open' : ''}><summary>本文件的引用 · ${binding.sites.length} 行</summary><ol>${sites}</ol></details>` : ''}</section>`;
}
export function dependencyEvidence(edge: GraphEdge, topic: string) {
  const info = edge.dependency!;
  const note = edge.explanation;
  return `<div class="dependency-detail"><p>${h(meanings[info.kind]?.[1] ?? '按源码声明读取。')}</p>
 ${note ? `<div class="reading-fact"><strong>${h(note.title)}</strong><p>${h(note.text)}</p><a href="#${topic}~e-${h(note.edge.replace('/', '--'))}">查业务分支 →</a> <a href="#${topic}~code-walk">沿源码核对 →</a></div>` : ''}
 <dl><dt>导入位置</dt><dd>${file(info.from, info.line)}</dd><dt>解析目标</dt><dd>${file(edge.to)}</dd></dl>
 <details><summary>原始语句与符号引用</summary><pre>${h(info.excerpt)}</pre>${(info.bindings ?? []).map((b) => bindingRow(b, info)).join('')}</details></div>`;
}
