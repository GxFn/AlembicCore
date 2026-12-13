import ELK, { type ElkNode, type ElkPoint } from 'elkjs/lib/elk.bundled.js';
import type { Graph } from '../schemas/model.ts';
const elk = new ELK();
export type Point = ElkPoint;
export type Box = { id: string; x: number; y: number; w: number; h: number };
export type Route = { id: string; points: Point[] };
export type Drawing = {
  nodes: Box[];
  edges: Route[];
  width: number;
  height: number;
  vertical: boolean;
};

export function crossings(edges: Route[]) {
  const h: number[][] = [],
    v: number[][] = [];
  for (const [id, e] of edges.entries())
    for (let i = 1; i < e.points.length; i++) {
      const a = e.points[i - 1],
        b = e.points[i];
      if (a.y === b.y) h.push([Math.min(a.x, b.x), Math.max(a.x, b.x), a.y, id]);
      else if (a.x === b.x) v.push([Math.min(a.y, b.y), Math.max(a.y, b.y), a.x, id]);
      else throw Error('非正交段 ' + e.id);
    }
  let n = 0;
  for (const [l, r, y, i] of h)
    for (const [t, b, x, j] of v) if (i !== j && l < x && x < r && t < y && y < b) n++;
  return n;
}
// 每条语句各有独立端口。按 ELK 给出的整条折线绘制，保留跨层、反向边及端口顺序。
function input(g: Graph, vertical: boolean, seed: number, tight: boolean): ElkNode {
  return {
    id: 'root',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': vertical ? 'DOWN' : 'RIGHT',
      'elk.edgeRouting': 'ORTHOGONAL',
      'elk.padding': '[top=0,left=0,bottom=0,right=0]',
      'elk.spacing.nodeNode': vertical ? '24' : '54',
      'elk.layered.spacing.nodeNodeBetweenLayers': vertical ? '47' : tight ? '53' : '92',
      'elk.spacing.edgeNode': '18',
      'elk.layered.spacing.edgeNodeBetweenLayers': '22',
      'elk.spacing.edgeEdge': '14',
      'elk.layered.spacing.edgeEdgeBetweenLayers': '18',
      'elk.spacing.componentComponent': '48',
      'elk.aspectRatio': vertical ? '0.65' : '2.1',
      'elk.randomSeed': String(seed),
      'elk.layered.thoroughness': '12',
    },
    children: g.nodes.map((n) => ({
      id: n.id,
      width: vertical ? 194 : 192,
      height: n.id.split('/').at(-1)!.length > 27 ? 98 : vertical ? 82 : 76,
      layoutOptions: { 'elk.portConstraints': 'FIXED_SIDE' },
      ports: g.edges
        .filter((e) => e.from === n.id || e.to === n.id)
        .map((e) => {
          const out = e.from === n.id;
          return {
            id: e.id + (out ? 'o' : 'i'),
            width: 0,
            height: 0,
            layoutOptions: {
              'elk.port.side': vertical ? (out ? 'SOUTH' : 'NORTH') : out ? 'EAST' : 'WEST',
            },
          };
        }),
    })),
    edges: g.edges.map((e) => ({ id: e.id, sources: [e.id + 'o'], targets: [e.id + 'i'] })),
  };
}
export async function arrange(g: Graph, width: number, seed = 1): Promise<Drawing> {
  const vertical = width < 640;
  // 仅当自然布局有交叉才搜索其他层序。使用反向图求坐标时同时镜像坐标与折点序列，
  // 返回给画布的仍是原始导入方向、原端口和原始语句 ID。
  async function run(
    random: number,
    order: 'auto' | 'balance' | 'spread' | 'mirror' | 'reverse' = 'auto',
  ) {
    const mirror = order === 'mirror';
    const model = mirror
      ? { ...g, edges: g.edges.map((e) => ({ ...e, from: e.to, to: e.from })) }
      : g;
    const root = input(model, vertical, random, width < 760 || order !== 'auto');
    if (order !== 'auto') {
      root.layoutOptions!['elk.layered.layering.strategy'] = mirror
        ? 'COFFMAN_GRAHAM'
        : order === 'reverse'
          ? 'LONGEST_PATH'
          : 'STRETCH_WIDTH';
      if (order !== 'spread') {
        root.layoutOptions!['elk.layered.crossingMinimization.forceNodeModelOrder'] = 'true';
        root.layoutOptions!['elk.layered.considerModelOrder.strategy'] = 'NODES_AND_EDGES';
        // 先放被引用数较大的文件，扇入多的公共依赖聚向同侧，ELK 按层内顺序重排端口。
        const degree = (id: string) => g.edges.reduce((n, e) => n + Number(e.to === id), 0);
        if (order === 'balance') root.children!.sort((a, b) => degree(b.id) - degree(a.id));
        else root.children!.reverse();
      }
    }
    const raw = await elk.layout(root);
    // 只压缩横向间距和卡宽，文字在目标宽度内独立测量换行。高密度全图允许平移。
    const sx = Math.min(vertical ? 1.26 : 1.06, Math.max(0.72, (width - 44) / raw.width!));
    const sy = vertical
      ? 1
      : Math.min(1, Math.max(order === 'auto' ? 0.83 : 0.79, 343 / raw.height!));
    const point = ({ x, y }: Point) => ({ x: +(x * sx).toFixed(3), y: +(y * sy).toFixed(3) });
    const nodes = raw.children!.map((n) => ({
      id: n.id,
      ...point({ x: mirror ? raw.width! - n.x! - n.width! : n.x!, y: n.y! }),
      w: n.width! * sx,
      h: n.height! * sy,
    }));
    const edges = (raw.edges ?? []).map((e) => {
      const s = e.sections?.[0];
      if (!s || e.sections!.length !== 1) throw Error('缺少独立导入路径 ' + e.id);
      const route = [s.startPoint, ...(s.bendPoints ?? []), s.endPoint];
      return {
        id: e.id,
        points: mirror
          ? route.reverse().map((p) => point({ x: raw.width! - p.x, y: p.y }))
          : route.map(point),
      };
    });
    const drawing = { nodes, edges, width: raw.width! * sx, height: raw.height! * sy, vertical };
    const cost =
      crossings(edges) * 180 +
      edges.reduce((s, e) => s + e.points.length, 0) +
      Math.max(0, drawing.width - width) / 8 +
      Math.max(0, drawing.height - 390) / 18;
    return { drawing, cost };
  }
  let best = await run(seed);
  if (crossings(best.drawing.edges) > 0) {
    const trials = vertical
      ? (['auto'] as const)
      : (['balance', 'spread', 'mirror', 'reverse', 'auto'] as const);
    for (const order of trials) {
      const alt = await run(order === 'auto' ? seed + 7 : seed, order);
      if (alt.cost < best.cost) best = alt;
      if (!crossings(best.drawing.edges)) break;
    }
  }
  return best.drawing;
}
// 优先在文件名的目录、单词或连字符边界切行，不截断扩展名。
export function lines(name: string, width: number, measure: (s: string) => number) {
  if (measure(name) <= width) return [name];
  // 在目录、文件名和驼峰单词之间枚举切点。先保证行数最少，再选择宽度最均衡的断法。
  const words = name.split(/(?<=[/_-])|(?<=[a-z])(?=[A-Z])/);
  const parts: string[] = [];
  for (let word of words) {
    while (measure(word) > width && word.length > 1) {
      let end = 1;
      while (end < word.length && measure(word.slice(0, end + 1)) <= width) end++;
      parts.push(word.slice(0, end));
      word = word.slice(end);
    }
    parts.push(word);
  }
  const plan: { text: string[]; cost: number }[] = [{ text: [], cost: 0 }];
  for (let end = 1; end <= parts.length; end++) {
    let best = { text: [] as string[], cost: Infinity };
    for (let start = end - 1; start >= 0; start--) {
      const part = parts.slice(start, end).join('');
      const size = measure(part);
      if (size > width && start < end - 1) break;
      const cost = plan[start].cost + size * size;
      const text = [...plan[start].text, part];
      if (
        !best.text.length ||
        text.length < best.text.length ||
        (text.length === best.text.length && cost < best.cost)
      )
        best = { text, cost };
    }
    plan[end] = best;
  }
  return plan.at(-1)!.text;
}
