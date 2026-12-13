import { viewQuery, readPosition, type Position as View } from './graph-position.ts';
import { query } from './reading-lab.ts';
import { escapeHtml as h } from './content.ts';
import { icon, type IconName } from './visuals.ts';
import type { AtlasDocument, Graph, GraphEdge, FileRole } from '../schemas/model.ts';
import { mermaidSource } from './graph-model.ts';
import {
  arrange,
  lines,
  crossings,
  type Drawing,
  type Box,
  type Point,
} from './dependency-layout.ts';
import {
  createScope,
  roles,
  modes,
  locate,
  shortName,
  lineKind,
  type Mode,
} from './dependency-scope.ts';
import { evidenceLinks, inspect, relation } from './dependency-details.ts';
import './dependency.css';

const tool = (act: string, name: string, glyph: IconName) =>
  `<button data-act="${act}" aria-label="${name}" title="${name}">${icon(glyph, 16)}</button>`;
const legend = (role: FileRole) =>
  `<span style="--tone:var(--diagram-${roles[role][1]}-stroke)">${roles[role][0]}</span>`;
function shell(g: Graph, d: AtlasDocument) {
  const guide = d.dependencyGuide!;
  return `<div class="fd-panel">
<div class="fd-title">${icon('tree', 18)} <strong>文件依赖</strong><span class="fd-count"></span><button class="fd-scope" data-act="toggle"></button></div>
<div class="fd-tools">
<label class="fd-lookup">${icon('search', 15)}<input type="search" aria-label="搜索文件依赖" autocomplete="off" placeholder="文件、路径、符号或编号"></label>
<div class="fd-modes">${Object.entries(modes)
    .map(([key, label]) => `<button data-mode="${key}">${label}</button>`)
    .join('')}</div>
<div class="fd-actions">${tool('minus', '缩小', 'minus')}<output class="fd-percent"></output>${tool('plus', '放大', 'plus')}${tool('layout', '重新布局', 'sliders')}${tool('fit', '适配视图', 'target')}${tool('list', '切换为关系列表', 'list')}${tool('screen', '全屏', 'expand')}</div></div>
<div class="fd-find" hidden></div>
<div class="fd-body"><div class="fd-map" tabindex="0" role="region" aria-label="文件关系画布，方向键平移，加减键缩放"><svg xmlns="http://www.w3.org/2000/svg" aria-label="文件导入图"></svg></div>
<div class="fd-list" hidden></div></div>
<div class="fd-status"><span aria-live="polite"></span><button data-act="restore">恢复视图</button></div>
<div class="fd-info" aria-label="选中项详情" role="region" hidden></div>
<div class="fd-legend"></div>
 <details class="fd-key"><summary>读图与折叠范围</summary><p class="fd-omitted"></p>
 <p>箭头从导入方或再导出方指向来源文件。相邻只看直接相连的文件，上游追溯引用者，下游追踪依赖。全图覆盖本页选集。</p>
 <p>拖动画布平移，用 Ctrl 或 ⌘ 加滚轮缩放。聚焦画布后可用方向键和加减键。选择文件或连线查看详情，按 Esc 恢复。</p></details>
</div>
<div class="fd-reading"><div><b>如何分工</b><span>${h(guide.authority)}</span></div><div><b>异常之后</b><span>${h(guide.failure)}</span></div><div><b>业务依据</b><span>${evidenceLinks(d)}</span></div></div>
<details class="unit"><summary>${icon('terminal', 16)}静态图源 · 全部 ${g.edges.length} 条导入</summary><pre>${h(mermaidSource(g))}</pre></details>`;
}

function edgeLabel(e: GraphEdge, g: Graph) {
  return (
    shortName(e.from, g) +
    ' → ' +
    shortName(e.to, g) +
    ' · ' +
    e.label +
    ' · L' +
    e.dependency!.line +
    ' · ' +
    e.id
  );
}
const textWidth = (size: number) => {
  const context = document.createElement('canvas').getContext('2d')!;
  context.font = `500 ${size}px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif`;
  return (s: string) => context.measureText(s).width;
};
function fileNode(n: Box, g: Graph, d: AtlasDocument, measure: (s: string) => number) {
  const [role, caption] = d.dependencyGuide!.files[n.id];
  const tone = roles[role][1];
  const title = shortName(n.id, g);
  const rows = lines(title, n.w - 16, measure);
  const step = rows.length > 2 ? Math.min(16, (n.h - 39) / (rows.length - 1)) : 18;
  const start = (n.h - (rows.length - 1) * step - 21) / 2 + 5;
  return `<g class="fd-file" data-pick="${h(n.id)}" tabindex="0" role="button" aria-label="${h(title + ' · ' + caption)}" transform="translate(${n.x} ${n.y})" style="--tone:var(--diagram-${tone}-stroke);--fill:var(--diagram-${tone}-fill)">
 <title>${h(n.id)}</title><rect width="${n.w}" height="${n.h}" rx="10"/>
 ${rows.map((s, i) => `<text x="${n.w / 2}" y="${start + i * step}">${h(s)}</text>`).join('')}
 <text class="fd-caption" x="${n.w / 2}" y="${start + (rows.length - 1) * step + 21}">${h(caption)}</text></g>`;
}
function edgePath(id: string, points: Point[], g: Graph, shared: boolean) {
  const e = g.edges.find((e) => e.id === id)!;
  const shape = 'M' + points.map((p) => p.x + ',' + p.y).join(' L');
  const kind = lineKind(e.kind);
  // 水平、垂直直线的 SVG 几何包围盒有一维为零。为直线补上真正可聚焦的中心命中区。
  const [a, b] = points;
  const handle =
    points.length === 2
      ? `<circle cx="${(a.x + b.x) / 2}" cy="${(a.y + b.y) / 2}" r="6" fill="transparent"/>`
      : '';
  return `<g class="fd-link${shared ? ' fd-shared' : ''}" data-kind="${kind}" data-pick="${h(id)}" tabindex="0" role="button" aria-label="${h(edgeLabel(e, g))}">${handle}<title>${h(edgeLabel(e, g))}</title><path d="${shape}" class="fd-bridge"/><path d="${shape}" class="fd-hit"/><path d="${shape}" class="fd-wire" marker-end="url(#fd-tip)"/></g>`;
}
export async function mountDependencies(g: Graph, host: HTMLElement, d: AtlasDocument) {
  const guide = d.dependencyGuide!;
  const scope = createScope(g, guide);
  const abort = new AbortController();
  const opt = { signal: abort.signal };
  host.innerHTML = shell(g, d);
  const get = <T extends Element = HTMLElement>(selector: string) =>
    host.querySelector<T>(selector)!;
  const panel = get('.fd-panel'),
    map = get('.fd-map'),
    svg = get<SVGSVGElement>('.fd-map svg'),
    info = get('.fd-info'),
    find = get('.fd-find'),
    search = get<HTMLInputElement>('.fd-lookup input'),
    list = get('.fd-list');
  const measure = textWidth(15);
  let view: View = {
    mode: 'overview',
    selected: '',
    focus: scope.start,
    list: false,
    zoom: 1,
    x: 0,
    y: 0,
    seed: 1,
  };
  let saved: View | undefined;
  let returnTop: number | undefined;
  let listOrigin: Mode | undefined;
  let drawing: Drawing;
  let graph = g;
  let generation = 0,
    width = 0,
    full = false;
  const compact = () => panel.clientWidth < 640;
  // 只在读者操作当前图后保存相机。异步布局完成不得改写已经跳到的证据或下一专题。
  let tracked = false;
  const address = '#' + d.topicId + '~graph-' + g.id;
  function storeView() {
    if (
      !tracked ||
      !host.isConnected ||
      abort.signal.aborted ||
      full ||
      (map.getAttribute('aria-busy') === 'true' && !view.list)
    )
      return;
    const q = viewQuery(view, width, query());
    history.replaceState(history.state, '', address + '?' + q);
  }
  function focusTarget() {
    const target = svg.querySelector<SVGGElement>('.fd-current');
    if (!target || view.list) return;
    // 取最长段的中点，避免折线包围盒中心恰好落在空白处。
    const route = drawing.edges.find((e) => e.id === view.selected);
    const box = drawing.nodes.find((n) => n.id === view.selected);
    let x = box ? box.x + box.w / 2 : 0,
      y = box ? box.y + box.h / 2 : 0;
    if (route) {
      let longest = -1;
      for (let i = 1; i < route.points.length; i++) {
        const a = route.points[i - 1],
          b = route.points[i],
          length = Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
        if (length > longest) {
          longest = length;
          x = (a.x + b.x) / 2;
          y = (a.y + b.y) / 2;
        }
      }
    }
    const dx = (x - drawing.width / 2) * view.zoom + view.x,
      dy = (y - drawing.height / 2) * view.zoom + view.y;
    if (Math.abs(dx) > map.clientWidth / 2 - 20) view.x -= dx;
    if (Math.abs(dy) > map.clientHeight / 2 - 20) view.y -= dy;
    transform();
    const rect = map.getBoundingClientRect();
    const screenY = rect.top + map.clientHeight / 2 + (y - drawing.height / 2) * view.zoom + view.y;
    if (screenY < 90 || screenY > window.innerHeight - 42)
      window.scrollBy(0, screenY - window.innerHeight / 2);
    target.focus({ preventScroll: true });
  }
  async function locateFromUrl(q: URLSearchParams) {
    const next = readPosition(g, q, panel.clientWidth, scope.start);
    if (!next) return;
    const source = location.hash;
    tracked = false;
    view = next.view;
    const visible = scope.visible(
      view.mode,
      view.mode === 'overview' ? scope.start : view.focus,
      compact(),
    );
    if (
      view.selected &&
      ![...visible.nodes, ...visible.edges].some((n) => n.id === view.selected)
    ) {
      view.mode = 'near';
      view.focus = g.edges.find((e) => e.id === view.selected)?.from ?? view.selected;
      next.same = false;
    }
    await render(next.same);
    if (source !== location.hash || !host.isConnected || abort.signal.aborted) return;
    focusTarget();
    tracked = true;
  }
  panel.addEventListener(
    'click',
    (event) => {
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
      if (link) {
        const href = link.hash.split('?')[0];
        if (href.startsWith('#' + d.topicId + '~e-' + g.id + '--'))
          link.href = href + '?' + viewQuery(view, width, query());
        else if (query().has('via'))
          link.href = href + '?via=' + encodeURIComponent(query().get('via')!);
        tracked = false;
      } else if ((event.target as Element).closest('button,[data-pick]')) tracked = true;
    },
    { ...opt, capture: true },
  );
  window.addEventListener(
    'hashchange',
    () => {
      tracked = location.hash.startsWith(address);
    },
    opt,
  );

  const modeControls = [...panel.querySelectorAll<HTMLButtonElement>('[data-mode]')];
  const name = (id: string) => shortName(id, g);
  const closeSearch = () => {
    find.hidden = true;
    search.value = '';
  };
  const resetTransform = () => {
    view.x = view.y = 0;
    view.zoom = 1;
  };
  function transform() {
    const world = svg.querySelector('g.fd-world');
    if (!drawing || !world) return;
    const x = (map.clientWidth - drawing.width * view.zoom) / 2 + view.x,
      y = (map.clientHeight - drawing.height * view.zoom) / 2 + view.y;
    world.setAttribute('transform', `translate(${x},${y}) scale(${view.zoom})`);
    get('.fd-percent').textContent = Math.round(view.zoom * 100) + '%';
  }
  function fit(exact = false) {
    resetTransform();
    if (!drawing || !map.clientWidth) return;
    const z = Math.min(
      (map.clientWidth - 28) / drawing.width,
      (map.clientHeight - 28) / drawing.height,
    );
    view.zoom = exact ? Math.min(view.mode === 'all' ? 1 : 1.6, z) : Math.max(0.82, Math.min(1, z));
    // 复杂全图在手机上从聚焦文件开始读，适配按钮另提供整图缩略视图。
    if (!exact && view.zoom > z) {
      const f = drawing.nodes.find((n) => n.id === view.focus) ?? drawing.nodes[0];
      view.x =
        Math.sign(drawing.width / 2 - f.x - f.w / 2) *
        Math.min(
          Math.abs(drawing.width / 2 - f.x - f.w / 2) * view.zoom,
          Math.max(0, (drawing.width * view.zoom - map.clientWidth + 28) / 2),
        );
      view.y =
        Math.sign(drawing.height / 2 - f.y - f.h / 2) *
        Math.min(
          Math.abs(drawing.height / 2 - f.y - f.h / 2) * view.zoom,
          Math.max(0, (drawing.height * view.zoom - map.clientHeight + 28) / 2),
        );
    }
    transform();
  }
  function zoom(factor: number, dx = 0, dy = 0) {
    const z = Math.min(3, Math.max(0.06, view.zoom * factor));
    view.x = dx + ((view.x - dx) * z) / view.zoom;
    view.y = dy + ((view.y - dy) * z) / view.zoom;
    view.zoom = z;
    transform();
  }
  function status(hover = '') {
    const pick = view.selected || hover;
    const edge = g.edges.find((e) => e.id === pick);
    const hint =
      view.mode === 'up'
        ? '上游 · 哪些文件引用它'
        : view.mode === 'down'
          ? '下游 · 它依赖哪些文件'
          : view.mode === 'near'
            ? '相邻 · 直接导入与被引'
            : '';
    get('.fd-status span').textContent = edge
      ? edgeLabel(edge, g)
      : pick
        ? name(pick) +
          ' · ' +
          (hint || guide.files[pick][1] + (view.selected === pick ? ' · 相关路径已高亮' : ''))
        : hint
          ? name(view.focus) + ' · ' + hint
          : compact() && view.mode === 'overview'
            ? '入口与直接邻居 · 点线查看依据'
            : '箭头指向来源文件 · 点线查看依据';
  }
  function paint() {
    const lit = view.selected ? scope.highlight(view.selected) : undefined;
    svg.querySelectorAll<SVGGElement>('[data-pick]').forEach((el) => {
      const key = el.dataset.pick!;
      el.classList.toggle('fd-dim', !!lit && !lit.has(key));
      el.classList.toggle('fd-lit', !!lit?.has(key));
      el.classList.toggle('fd-current', key === view.selected);
      el.setAttribute('aria-pressed', String(key === view.selected));
    });
    info.hidden = !view.selected;
    info.innerHTML = view.selected ? inspect(view.selected, g, d) : '';
    info.scrollTop = 0;
    status();
  }
  function controls() {
    const nf = g.nodes.length - graph.nodes.length,
      ne = g.edges.length - graph.edges.length;
    const hidden = g.nodes.filter((n) => !graph.nodes.includes(n)).map((n) => name(n.id));
    get('.fd-omitted').textContent =
      nf || ne
        ? '未显示 ' +
          ne +
          ' 条关系。' +
          (nf ? '收起的文件有 ' + hidden.join('、') + '。' : '其余关系见全图。')
        : '本页全部文件和关系均已展开。';
    const toggle = get<HTMLButtonElement>('.fd-scope');
    toggle.hidden = !nf && !ne && view.mode === 'overview';
    toggle.title = hidden.length ? '未显示的文件 · ' + hidden.join('、') : '返回入口概览';
    const fold =
      hidden.length <= 2 && hidden.join('').length <= 46 && !compact()
        ? hidden.map((n) => n.replace(/\.ts$/, '')).join('、') + ' · '
        : '';
    toggle.textContent = nf || ne ? `展开 ${fold}${nf} 个文件 · ${ne} 条关系` : '收起到入口';
    get('.fd-count').textContent = `${graph.nodes.length} 个文件 · ${graph.edges.length} 条关系`;
    for (const b of modeControls) {
      b.setAttribute('aria-pressed', String(b.dataset.mode === view.mode));
      b.title =
        (
          { up: '沿被引方向追溯', down: '沿导入方向追踪', near: '只看直接相连的文件' } as Record<
            string,
            string
          >
        )[b.dataset.mode!] ?? b.textContent!;
    }
    const button = get('[data-act="list"]');
    button.innerHTML = icon(view.list ? 'tree' : 'list', 16);
    button.title = view.list ? '返回画布' : '切换为关系列表';
    button.setAttribute('aria-label', button.title);
    map.hidden = view.list;
    list.hidden = !view.list;
    panel.classList.toggle('fd-table', view.list);
    list.innerHTML = view.list
      ? graph.edges.map((e) => relation(e, g)).join('') || '当前方向没有更多关系。'
      : '';
    const colours = (Object.keys(roles) as FileRole[]).filter((k) =>
      graph.nodes.some((n) => guide.files[n.id][0] === k),
    );
    const types = (['value', 'type', 'mixed', 'export', 'dynamic'] as const).filter((k) =>
      graph.edges.some((e) => lineKind(e.kind) === k),
    );
    get('.fd-legend').innerHTML =
      colours.map(legend).join('') +
      types
        .map(
          (k) =>
            `<i class="fd-${k}">${({ type: '仅类型', mixed: '混合', export: '再导出', value: '值导入', dynamic: '按需导入' } as Record<string, string>)[k]}</i>`,
        )
        .join('');
  }
  async function render(restore = false) {
    const stamp = ++generation;
    width = panel.clientWidth;
    graph = scope.visible(
      view.mode,
      view.mode === 'overview' ? scope.start : view.focus,
      compact(),
    );
    controls();
    if (view.list) {
      paint();
      storeView();
      return;
    }
    map.setAttribute('aria-busy', 'true');
    try {
      const layout = await arrange(graph, width, view.seed);
      if (stamp !== generation || abort.signal.aborted) return;
      drawing = layout;
      const fittedHeight =
        compact() && drawing.width > width
          ? (drawing.height * (width - 28)) / drawing.width
          : drawing.height;
      const height = full
        ? Math.max(230, window.innerHeight - (compact() ? 310 : 225))
        : Math.max(
            compact() ? 260 : 188,
            Math.min(555, fittedHeight + (fittedHeight < 190 ? 78 : 44)),
          );
      map.style.height = height + 'px';
      svg.innerHTML = `<defs><marker id="fd-tip" markerWidth="9" markerHeight="8" refX="8.8" refY="4" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0 L9 4 L0 8Z" fill="context-stroke"/></marker></defs><g class="fd-world">${drawing.edges.map((e) => edgePath(e.id, e.points, g, guide.files[g.edges.find((b) => b.id === e.id)!.to][0] === 'shared')).join('')}${drawing.nodes.map((n) => fileNode(n, g, d, measure)).join('')}</g>`;
      if (restore) transform();
      else fit(view.mode === 'all' || (compact() && drawing.width > width * 1.08));
      paint();
      map.dataset.nodeCount = String(graph.nodes.length);
      map.dataset.edgeCount = String(graph.edges.length);
      map.dataset.crossings = String(crossings(drawing.edges));
      map.dataset.layout = view.mode;
      map.setAttribute('aria-busy', 'false');
      storeView();
    } catch (err) {
      if (stamp !== generation || abort.signal.aborted) return;
      view.list = true;
      controls();
      get('.fd-status span').textContent = '布局失败，已切换列表 · ' + String(err);
    }
  }
  function remember() {
    if (!saved) {
      saved = { ...view };
      returnTop = window.scrollY;
    }
  }
  function revealInfo() {
    if (info.hidden || full || !host.isConnected) return;
    // 让选中边与调用锚点同时可见。仅向下补足详情首段，恢复时返回原阅读位置。
    const dy =
      info.getBoundingClientRect().top + Math.min(210, info.clientHeight) - window.innerHeight;
    if (dy > 0) window.scrollBy(0, dy + 10);
  }
  function restore() {
    closeSearch();
    view = saved ?? {
      ...view,
      mode: 'overview',
      focus: scope.start,
      seed: 1,
      selected: '',
      list: false,
    };
    const previous = !!saved,
      top = returnTop;
    saved = undefined;
    returnTop = undefined;
    void render(previous).then(() => {
      if (top !== undefined && !full && host.isConnected) window.scrollTo(0, top);
    });
  }
  async function pick(id: string, fromTable = false) {
    closeSearch();
    if (id.startsWith('@')) {
      exit();
      location.hash = d.topicId + '~e-' + id.slice(1);
      return;
    }
    remember();
    const e = g.edges.find((e) => e.id === id);
    view.focus = e?.from ?? id;
    view.selected = id;
    const hidden = !(e ? graph.edges.some((x) => x === e) : graph.nodes.some((n) => n.id === id));
    if (view.list || hidden) {
      view.list = false;
      if (hidden) view.mode = 'near';
      await render();
    } else paint();
    storeView();
    if (!fromTable) revealInfo();
  }
  function mode(next: Mode) {
    closeSearch();
    if (next === 'overview' || next === 'all') {
      saved = undefined;
      returnTop = undefined;
      view.focus = scope.start;
      view.selected = '';
    } else {
      remember();
      view.selected = view.focus;
    }
    view.mode = next;
    void render();
  }
  function fullscreen(on: boolean) {
    full = on;
    panel.classList.toggle('fd-full', on);
    const button = get('[data-act="screen"]');
    button.innerHTML = icon(on ? 'shrink' : 'expand', 16);
    button.title = on ? '退出全屏' : '全屏';
    button.setAttribute('aria-label', button.title);
    void render();
  }
  function exit() {
    if (document.fullscreenElement === panel) void document.exitFullscreen();
    else if (full) fullscreen(false);
  }
  document.addEventListener(
    'fullscreenchange',
    () => {
      if (document.fullscreenElement === panel || full)
        fullscreen(document.fullscreenElement === panel);
    },
    opt,
  );
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') {
        if (document.querySelector('#finder[open]')) return;
        if (!find.hidden) closeSearch();
        else if (full) exit();
        else if (view.selected) restore();
      }
    },
    opt,
  );
  const actions: Record<string, () => void> = {
    toggle: () =>
      mode(
        graph.edges.length === g.edges.length && graph.nodes.length === g.nodes.length
          ? 'overview'
          : 'all',
      ),
    minus: () => zoom(1 / 1.2),
    plus: () => zoom(1.2),
    layout: () => {
      view.seed++;
      void render();
    },
    fit: () => fit(true),
    restore,
    list: () => {
      if (!view.list) listOrigin = view.mode;
      view.list = !view.list;
      void render(listOrigin === view.mode);
    },
    screen: async () => {
      if (full) {
        exit();
        return;
      }
      try {
        await panel.requestFullscreen();
      } catch {
        fullscreen(true);
      }
    },
  };
  panel.addEventListener(
    'click',
    (e) => {
      const target = (e.target as Element).closest<HTMLElement>('button,[data-pick],a');
      if (target?.matches('a')) exit();
      if (!target) return;
      const { act, mode: next, pick: id } = target.dataset;
      if (id) void pick(id);
      else if (act) actions[act]?.();
      else if (next) mode(next as Mode);
      if (act === 'plus' || act === 'minus' || act === 'fit') storeView();
    },
    opt,
  );
  host.addEventListener(
    'atlas:locate',
    (event) => {
      void locateFromUrl((event as CustomEvent<URLSearchParams>).detail);
    },
    opt,
  );
  search.oninput = () => {
    const choices = locate(g, d, search.value);
    find.hidden = !search.value.trim();
    find.innerHTML =
      choices
        .map(
          (x) =>
            `<button data-pick="${h(x.id)}"><b>${h(x.label)}</b><small>${h(x.detail)}</small></button>`,
        )
        .join('') || '本页没有匹配。可试文件名、导入成员或 dep- 编号。';
  };
  panel.addEventListener(
    'keydown',
    (e) => {
      if (!find.hidden && ['Enter', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
        const results = [...find.querySelectorAll('button')];
        const index = results.indexOf(document.activeElement as HTMLButtonElement);
        e.preventDefault();
        if (e.key === 'Enter') results[Math.max(index, 0)]?.click();
        else
          results[
            (index + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length
          ]?.focus();
        return;
      }
      if (!map.contains(e.target as Element)) return;
      tracked = true;
      const id = (e.target as HTMLElement).dataset.pick;
      if (id && ['Enter', ' '].includes(e.key)) {
        e.preventDefault();
        pick(id);
      }
      if (e.key === '+' || e.key === '=') zoom(1.2);
      if (e.key === '-') zoom(1 / 1.2);
      if (['-', '+', '='].includes(e.key)) storeView();
      if (e.key.startsWith('Arrow')) {
        e.preventDefault();
        view.x += e.key === 'ArrowLeft' ? 32 : e.key === 'ArrowRight' ? -32 : 0;
        view.y += e.key === 'ArrowUp' ? 32 : e.key === 'ArrowDown' ? -32 : 0;
        transform();
        storeView();
      }
    },
    opt,
  );
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!panel.contains(e.target as Element)) closeSearch();
    },
    opt,
  );
  svg.onpointerover = (e) => {
    const id = (e.target as Element).closest<SVGElement>('[data-pick]')?.dataset.pick;
    status(id);
  };
  svg.onpointerleave = () => status();
  map.addEventListener(
    'wheel',
    (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const b = map.getBoundingClientRect();
      tracked = true;
      zoom(
        Math.exp(-e.deltaY * 0.003),
        e.clientX - b.left - b.width / 2,
        e.clientY - b.top - b.height / 2,
      );
      storeView();
    },
    { passive: false, signal: abort.signal },
  );
  let drag: { x: number; y: number; ox: number; oy: number; active: boolean } | undefined;
  map.onpointerdown = (e) => {
    if (e.button === 0)
      drag = { x: e.clientX, y: e.clientY, ox: view.x, oy: view.y, active: false };
  };
  map.onpointermove = (e) => {
    if (!drag || !e.buttons) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.active && Math.hypot(dx, dy) < 4) return;
    drag.active = true;
    map.setPointerCapture(e.pointerId);
    view.x = drag.ox + dx;
    view.y = drag.oy + dy;
    transform();
  };
  map.onpointerup = map.onpointercancel = () => {
    if (drag?.active) {
      tracked = true;
      storeView();
    }
    drag = undefined;
  };
  const observer = new ResizeObserver(() => {
    if (panel.clientWidth && panel.clientWidth !== width) {
      saved = undefined;
      returnTop = undefined;
      void render();
    }
  });
  observer.observe(panel);
  // 全屏和旋转会改变可用高度，即使容器宽度相同也要重算视口。
  window.addEventListener(
    'resize',
    () => {
      if (full && panel.clientWidth === width) void render();
    },
    opt,
  );
  await render();
  return () => {
    observer.disconnect();
    abort.abort();
    scope.destroy();
  };
}
