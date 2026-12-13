import type { AtlasDocument, Graph, GraphEdge } from '../schemas/model.ts';
import { escapeHtml as h } from './content.ts';
import { shortName, roles, members, branch } from './dependency-scope.ts';
import { dependencyEvidence } from './dependency-content.ts';
import { icon } from './visuals.ts';

export function evidenceLinks(d: AtlasDocument) {
  return d
    .dependencyGuide!.proof.map((key) => {
      const e = branch(d, key)!;
      return `<a href="#${d.topicId}~e-${h(key.replace('/', '--'))}" title="${h(e.label)}">${h(e.id)} ${icon('northeast', 12)}</a>`;
    })
    .join(' ');
}

export function relation(e: GraphEdge, g: Graph) {
  return `<button class="fd-rel" data-pick="${h(e.id)}"><span>${h(shortName(e.from, g))} → ${h(shortName(e.to, g))}</span><small>${e.label} · L${e.dependency!.line} · ${h(e.id)}</small></button>`;
}
const tag = (v: string) => `<code>${h(v)}</code>`;
function relatedTests(e: GraphEdge, d: AtlasDocument) {
  const proof = e.explanation?.edge;
  const candidates = d.diagrams.flatMap((g) =>
    g.edges
      .filter(
        (b) =>
          b.test.relation !== 'none' && (b.source.path === e.from || proof === g.id + '/' + b.id),
      )
      .map((b) => ({ key: g.id + '/' + b.id, b })),
  );
  const pick =
    candidates.find((c) => c.key === proof) ??
    candidates.find((c) => d.dependencyGuide!.proof.includes(c.key)) ??
    candidates[0];
  if (!pick)
    return '<p>静态依据见 test/source-depth.test.mjs 的导入行与引用核对。本页未给该关系关联业务断言。</p>';
  const t = pick.b.test;
  return `<details><summary>${pick.key === proof ? '关联业务分支' : '同一源文件的业务示例'} · ${pick.b.id} · ${t.relation === 'direct' ? '直接' : '间接'}断言</summary>
 <p>静态导入由 test/source-depth.test.mjs 核对。下方断言仅覆盖所列业务行为。</p>
 <p>${h(t.assertedBehavior ?? pick.b.label)} <a href="#${d.topicId}~e-${h(pick.key.replace('/', '--'))}">查看业务依据 →</a></p>
 ${tag(t.path + (t.line ? ':' + t.line : ''))}<p>${h(t.caseTitle ?? '')}</p><pre>${h(t.assertionExcerpt ?? '')}</pre></details>`;
}
export function inspect(id: string, g: Graph, d: AtlasDocument) {
  const e = g.edges.find((e) => e.id === id);
  const top = `<button class="fd-exit" data-act="restore" aria-label="关闭详情并恢复视图" title="关闭详情并恢复视图">${icon('close', 16)}</button>`;
  if (e) {
    const imp = e.dependency!;
    const b = e.explanation ? branch(d, e.explanation.edge) : undefined;
    const wildcard =
      !imp.bindings?.length && imp.kind.endsWith('re-export') && /export\s+\*/.test(imp.excerpt);
    const target = g.nodes.find((n) => n.id === e.to)!;
    const exported = wildcard
      ? `<details><summary>星号再导出 · 来源模块的具名导出</summary>${target.exports
          ?.filter((s) => s !== 'default')
          .map(tag)
          .join(' ')}</details>`
      : '';
    const anchor = b
      ? `<p>业务分支 ${b.id} · ${tag(b.source.path + (b.source.line ? ':' + b.source.line : '#' + b.source.symbol))}</p><pre>${h(b.source.excerpt)}</pre>`
      : '';
    return `${top}<strong>${h(shortName(e.from, g))} → ${h(shortName(e.to, g))}</strong>
 <div class="fd-meta">${e.label} · 第 ${imp.line} 行 · ${h(e.id)} <a href="#${d.topicId}~e-${g.id}--${e.id}">定位导入依据 ↓</a></div>
 <p>${tag(wildcard ? imp.excerpt : members(e))}</p>${exported}${anchor}${relatedTests(e, d)}${dependencyEvidence(e, d.topicId)}`;
  }
  const n = g.nodes.find((n) => n.id === id)!;
  const [role, task] = d.dependencyGuide!.files[id];
  const edges = g.edges.filter((e) => e.from === id || e.to === id);
  // 只报告当前选集中的真实往返。间接协作仍从业务证据核对。
  const seen = new Set([id]);
  const back = new Set<string>();
  for (const at of seen)
    for (const edge of g.edges)
      if (edge.from === at) {
        if (edge.to === id) back.add(edge.id);
        seen.add(edge.to);
      }
  const consumers = [...new Set(edges.filter((e) => e.to === id).map((e) => shortName(e.from, g)))];
  const branches = d.diagrams.flatMap((graph) =>
    graph.edges.filter((e) => e.source.path === id).map((e) => ({ e, graph })),
  );
  const context = `${consumers.length ? `<p>直接引用方　${h(consumers.join('、'))}</p>` : ''}${back.size ? `<p>本页存在回到该文件的路径。回边 ${[...back].join('、')}。类型和再导出也可能形成静态环。</p>` : ''}${branches.length ? `<details><summary>本文件的业务依据 · ${branches.length} 条</summary>${branches.map(({ e, graph }) => `<p><a href="#${d.topicId}~e-${graph.id}--${e.id}">${e.id} · ${h(e.label)}</a> · ${h(e.source.symbol)}</p>`).join('')}</details>` : ''}`;
  return `${top}<strong>${h(shortName(id, g))} · ${h(task)}</strong>
 <div class="fd-meta">${roles[role][0]} · 本页直接导入 ${edges.filter((e) => e.from === id).length} 条 · 被引用 ${edges.filter((e) => e.to === id).length} 条</div>
 <a href="#files~${encodeURIComponent(id)}">${tag(id)}</a> <button data-copy="${h(id)}">复制路径</button>
 <p>文件导出　${n.exports?.map(tag).join(' ') || '无具名导出'}</p>
 ${context}<div class="fd-relations">${edges.map((e) => relation(e, g)).join('')}</div>`;
}
