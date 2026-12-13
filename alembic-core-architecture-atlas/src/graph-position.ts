import type { Graph } from '../schemas/model.ts';
import { modes, type Mode } from './dependency-scope.ts';

export interface Position {
  mode: Mode;
  focus: string;
  selected: string;
  list: boolean;
  zoom: number;
  x: number;
  y: number;
  seed: number;
}
// URL 记录可分享的定位信息。只接受当前专题语句与路径，避免旧图编号误落到另一张图。
export function viewQuery(view: Position, width: number, origin: URLSearchParams) {
  const q = new URLSearchParams();
  for (const key of ['via', 'scene', 'step', 'alpha', 'flow'])
    if (origin.has(key)) q.set(key, origin.get(key)!);
  q.set('view', view.mode);
  q.set('focus', view.focus);
  if (view.selected) q.set('edge', view.selected);
  if (view.list) q.set('list', '1');
  q.set(
    'camera',
    [width, view.zoom.toFixed(5), view.x.toFixed(2), view.y.toFixed(2), view.seed].join(','),
  );
  return q;
}
export function readPosition(g: Graph, q: URLSearchParams, width: number, initial: string) {
  const selected = q.get('edge') ?? '';
  const dependency = g.edges.find((e) => e.id === selected);
  const file = (id: string | null) => g.nodes.find((n) => n.id === id);
  if (selected && !dependency && !file(selected)) return;
  const raw = q.get('view') ?? 'overview';
  const mode = Object.hasOwn(modes, raw) ? (raw as Mode) : 'overview';
  const focus = file(q.get('focus'))?.id ?? dependency?.from ?? file(selected)?.id ?? initial;
  const [w, z, x, y, seed] = (q.get('camera') ?? '').split(',').map(Number);
  const same =
    w === width &&
    z >= 0.06 &&
    z <= 3 &&
    Number.isFinite(x) &&
    Number.isFinite(y) &&
    Math.max(Math.abs(x), Math.abs(y)) < 50000;
  const view: Position = {
    mode,
    focus,
    selected,
    list: q.has('list'),
    zoom: same ? z : 1,
    x: same ? x : 0,
    y: same ? y : 0,
    seed: Number.isInteger(seed) && seed > 0 && seed < 100000 ? seed : 1,
  };
  return { view, same };
}
