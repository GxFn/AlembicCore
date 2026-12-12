import cytoscape from 'cytoscape';
import type {
  AtlasDocument,
  DependencyGuide,
  Graph,
  GraphEdge,
  FileRole,
} from '../schemas/model.ts';
import { elements } from './graph-model.ts';

export const roles: Record<FileRole, [string, string]> = {
  entry: ['入口与编排', 'authority'],
  service: ['分析与服务', 'view'],
  domain: ['领域规则', 'current'],
  store: ['状态与存储', 'progress'],
  contract: ['类型与合同', 'external'],
  shared: ['公共设施', 'contract'],
};
export const modes = { overview: '入口概览', all: '全图', near: '相邻', up: '上游', down: '下游' };
export type Mode = keyof typeof modes;
export const base = (id: string) => id.split('/').at(-1)!;
export function shortName(id: string, graph: Graph) {
  const parts = id.split('/');
  let n = base(id) === 'index.ts' ? 2 : 1;
  while (
    n < parts.length &&
    graph.nodes.some(
      (v) => v.id !== id && v.id.split('/').slice(-n).join('/') === parts.slice(-n).join('/'),
    )
  )
    n++;
  return parts.slice(-n).join('/');
}
export function createScope(g: Graph, guide: DependencyGuide) {
  // 直接沿 AST 的导入方向遍历。保留同端点的多条 import / export 和环内的所有边。
  const cy = cytoscape({ headless: true, elements: elements(g), layout: { name: 'preset' } });
  if (cy.nodes().length !== g.nodes.length || cy.edges().length !== g.edges.length)
    throw Error('F0 图模型与导入索引不一致');
  const start = g.nodes.find((n) => guide.files[n.id][2] === 'entry')!.id;
  function visible(mode: Mode, id: string, compact = false) {
    const focus = cy.getElementById(id);
    let selected = cy.elements();
    if (mode === 'overview') {
      let nodes = cy.nodes().filter((n) => guide.files[n.id()][2] !== 'more');
      if (compact) {
        // 手机先读入口与至多两个直接邻居。其余边仍可从全图、列表和搜索访问。
        const near = new Set(
          focus
            .neighborhood()
            .nodes()
            .map((n) => n.id()),
        );
        nodes = focus.union(nodes.filter((n) => near.has(n.id())).slice(0, 2));
      }
      selected = nodes.union(nodes.edgesWith(nodes));
    }
    if (mode === 'near') selected = focus.closedNeighborhood();
    if (mode === 'up') selected = focus.union(focus.predecessors());
    if (mode === 'down') selected = focus.union(focus.successors());
    const ids = new Set(selected.map((v) => v.id()));
    return {
      ...g,
      nodes: g.nodes.filter((n) => ids.has(n.id)),
      edges: g.edges.filter((e) => ids.has(e.id)),
    };
  }
  function highlight(id: string) {
    const focus = cy.getElementById(id);
    return new Set(
      (g.edges.some((e) => e.id === id)
        ? focus.union(focus.connectedNodes())
        : focus.union(focus.predecessors()).union(focus.successors())
      ).map((n) => n.id()),
    );
  }
  return { start, visible, highlight, destroy: () => cy.destroy() };
}
export function branch(doc: AtlasDocument, id: string) {
  const [graph, edge] = id.split('/');
  return doc.diagrams.find((g) => g.id === graph)?.edges.find((e) => e.id === edge);
}
export function locate(g: Graph, doc: AtlasDocument, input: string) {
  const q = input.trim().toLowerCase();
  if (!q) return [];
  const matches = (s?: string) => !!s?.toLowerCase().includes(q);
  const files = g.nodes.flatMap((n) => {
    const names = [...(n.exports ?? []), ...(n.declarations ?? [])];
    const found = names.find(matches);
    return matches(n.id) || found
      ? [
          {
            id: n.id,
            label: shortName(n.id, g),
            detail: found ?? n.id,
            rank: base(n.id).toLowerCase() === q || n.id.toLowerCase() === q ? 0 : 2,
          },
        ]
      : [];
  });
  const edges = g.edges.flatMap((e) => {
    const imp = e.dependency!;
    const found = [...(imp.bindings ?? [])].find(
      (b) => matches(b.name) || matches(b.local) || b.sites.some((x) => matches(x.owner)),
    );
    const ids = [e.id, imp.id, g.id + '--' + e.id, e.explanation?.edge?.split('/')[1]];
    return ids.some(matches) || found || matches(imp.from + ':' + imp.line)
      ? [
          {
            id: e.id,
            label: shortName(e.from, g) + ' → ' + shortName(e.to, g),
            detail: e.id + ' · ' + (found?.local ?? e.label),
            rank: ids.some((k) => k?.toLowerCase() === q) ? 0 : 3,
          },
        ]
      : [];
  });
  // 允许用业务证据 ID 追到源文件，无法对应某条导入时只给出业务依据链接。
  const proofs = doc.diagrams.flatMap((diagram) =>
    diagram.edges.flatMap((e) =>
      matches(e.id)
        ? [
            {
              id: '@' + diagram.id + '--' + e.id,
              label: e.id + ' · ' + e.label,
              detail: '业务依据 · ' + base(e.source.path),
              rank: 1,
            },
          ]
        : [],
    ),
  );
  return [...files, ...edges, ...proofs].sort((a, b) => a.rank - b.rank);
}
// 类型和混合再导出仍是再导出。线型表示语句类别，成员级差异在详情中逐一说明。
export function lineKind(kind: string) {
  if (kind.endsWith('re-export')) return 'export';
  if (kind === 'dynamic-literal') return 'dynamic';
  if (kind === 'type' || kind === 'mixed') return kind;
  return 'value';
}
export function members(e: GraphEdge) {
  return (
    e
      .dependency!.bindings?.map(
        (b) => (b.typeOnly ? 'type ' : '') + b.name + (b.name === b.local ? '' : ' as ' + b.local),
      )
      .join(', ') || e.dependency!.specifier
  );
}
