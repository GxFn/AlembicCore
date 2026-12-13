import { rankingTrace } from './flow-ranking.ts';
import type { FlowCase, FlowGroup } from '../schemas/flows.ts';
import type { AtlasDocument } from '../schemas/model.ts';

// 路由只携带正典键，输入、结局与证据均从当前同页选集读取。
export const flows = [
  ['proposal', '14', '提案执行'],
  ['write', '10', '写入恢复'],
  ['rank', '11', '候选排名'],
  ['window', '11', '检索预算'],
  ['guard', '13', '规则读取'],
  ['replay', '15', '严格重放'],
  ['wal', '15', '检查点'],
  ['publish', '14', '发布信息'],
  ['serving', '15', '公开切换'],
] as const;
export const proofLabels = {
  source: '本步源码',
  test: '测试与实验',
  contract: '接口与边界',
  graph: '原图证据',
};
export type Proof = keyof typeof proofLabels;
export interface FlowSelection {
  group: string;
  current: string;
  against: string;
  step: string;
  proof: Proof;
}
export const flowLink = (s: FlowSelection) =>
  `#flows~${s.group}/${s.current}/${s.step}?against=${s.against}&proof=${s.proof}`;
export function selection(g: FlowGroup, raw: Partial<FlowSelection> = {}): FlowSelection {
  const a = g.cases.find((c) => c.id === raw.current) ?? g.cases[0];
  const b =
    g.cases.find((c) => c.id !== a.id && c.id === raw.against) ??
    g.cases.find((c) => c.id === a.against)!;
  const i = split(g, a, b).index;
  const step =
    raw.step && a.path.includes(raw.step) ? raw.step : a.path[Math.min(i, a.path.length - 1)];
  return {
    group: g.id,
    current: a.id,
    against: b.id,
    step,
    proof: raw.proof && Object.hasOwn(proofLabels, raw.proof) ? raw.proof : 'source',
  };
}
export function resolveFlow(doc: AtlasDocument, hash: string) {
  const [where, search] = hash.split('?');
  const [id, current, step] = where.replace(/^#?flows~/, '').split('/');
  const q = new URLSearchParams(search);
  const group = doc.businessFlows!.groups.find((g) => g.id === id) ?? doc.businessFlows!.groups[0];
  const state = selection(group, {
    current,
    step,
    against: q.get('against') ?? '',
    proof: q.get('proof') as Proof,
  });
  const a = group.cases.find((c) => c.id === state.current)!,
    b = group.cases.find((c) => c.id === state.against)!;
  return { group, state, a, b };
}
export function evidenceFor(d: AtlasDocument, c: FlowCase) {
  const prior = d.readingLab?.routes.find((r) => c.route && r.id === c.route);
  const run = c.run ?? prior?.run;
  const assertion = c.assertion ?? prior?.assertion;
  const test = assertion ? d.readingSources?.['assert-' + assertion] : undefined;
  const match = run ? d.observedCases?.[run] : undefined;
  // 同名分支不构成证据。只有用例已验证且对应同一文件、同一测试标题，才允许从推演进入回执。
  const observed =
    match && test && match.testPath === test.path && match.testTitle === test.symbol
      ? match
      : undefined;
  return {
    test,
    run: observed ? run : undefined,
    observed,
    missing: !!run && !observed,
    boundary: c.boundary ?? prior?.boundary ?? '没有该条件的直接断言。',
  };
}
// 同一路径按有序变更逐步折叠。无信息时沿用明确前态，不将后续结果提前到当前步骤。
export function states(g: FlowGroup, c: FlowCase) {
  const before = Object.fromEntries(g.fields.map(([id, , , value]) => [id, value]));
  const computed = g.ranking ? rankingTrace(g, c).changes : {};
  const series = [before];
  for (const id of c.path) {
    const step = g.steps[id];
    const changes = Object.fromEntries(
      Object.entries(step.changes).map(([field, value]) => [field, computed[value] ?? value]),
    );
    series.push({ ...series.at(-1)!, ...changes });
  }
  return { before, series, final: series.at(-1)! };
}
export function split(g: FlowGroup, a: FlowCase, b: FlowCase) {
  let index = 0;
  while (index < Math.min(a.path.length, b.path.length) && a.path[index] === b.path[index]) index++;
  const left = states(g, a),
    right = states(g, b);
  // 路径分叉与数据出现差异可能在不同步。短路径在停止处冻结，绝不向它追加另一列的操作。
  let field = '',
    at = -1;
  for (let i = index; i < Math.max(a.path.length, b.path.length); i++) {
    const l = left.series[Math.min(i + 1, a.path.length)],
      r = right.series[Math.min(i + 1, b.path.length)];
    const row = g.fields.find(([id]) => l[id] !== r[id]);
    if (row) {
      field = row[0];
      at = i;
      break;
    }
  }
  return {
    index,
    at,
    field,
    left,
    right,
    inputs: g.axes
      .map((label, i) => ({ label, a: a.inputs[i], b: b.inputs[i] }))
      .filter((v) => v.a !== v.b),
  };
}
export function originalEdge(d: AtlasDocument, g: FlowGroup, step: string) {
  const ref = g.steps[step].edge;
  const graph = d.diagrams.find((x) => x.edges.some((e) => e.id === ref))!;
  return { graph, edge: graph.edges.find((e) => e.id === ref)! };
}
export function flowSearch(d: AtlasDocument) {
  return (d.businessFlows?.groups ?? []).flatMap((g) =>
    g.cases.flatMap((c) => {
      const s = selection(g, { current: c.id });
      const prior = d.readingLab?.routes.find((r) => r.id === c.route);
      const text = [
        g.question,
        g.label,
        g.subject,
        g.contract,
        g.axes,
        g.fields,
        { ...c, boundary: undefined },
        prior?.run,
        c.path.map((k) => [k, g.steps[k]]),
      ];
      const id = g.id + '/' + c.id;
      const run = c.run ?? prior?.run;
      const refs = new Map(c.path.map((step) => [g.steps[step].edge, step] as const).reverse());
      const records = [...refs].map(([key, step]) => ({
        kind: '推演定位',
        id: key,
        title: g.label + ' · ' + c.title + ' · ' + g.steps[step].action,
        detail: id,
        route: flowLink({ ...s, step }) + '&at=steps',
        text: key.toLowerCase(),
      }));
      if (run)
        records.push({
          kind: '推演定位',
          id: run,
          title: g.label + ' · ' + c.title + ' · 测试与实验',
          detail: id,
          route: flowLink({ ...s, proof: 'test' }) + '&at=proof',
          text: run.toLowerCase(),
        });
      return [
        {
          kind: '业务推演',
          id,
          title: c.title,
          detail: g.question,
          route: flowLink(s),
          text: JSON.stringify(text).toLowerCase(),
        },
        ...records,
      ];
    }),
  );
}
