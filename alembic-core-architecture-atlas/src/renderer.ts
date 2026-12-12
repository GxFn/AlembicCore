import mermaid from 'mermaid';
import DOMPurify from 'dompurify';
import type cytoscape from 'cytoscape';
import type { Graph } from '../schemas/model.ts';
import { mermaidSource } from './graph-model.ts';
import { renderConfig } from './render-config.ts';
mermaid.initialize(renderConfig);
let sequence = 0;
export interface RenderObservation {
  id: string;
  svgBytes: number;
  width: number;
  height: number;
  missingLabels: string[];
}
export async function renderSvg(graph: Graph, container: HTMLElement): Promise<RenderObservation> {
  const result = await mermaid.render(`atlas-${++sequence}`, mermaidSource(graph));
  container.innerHTML = DOMPurify.sanitize(result.svg, {
    USE_PROFILES: { svg: true, svgFilters: true },
    ADD_ATTR: ['aria-roledescription'],
  });
  const svg = container.querySelector('svg');
  if (!svg) throw new Error(`empty-svg:${graph.id}`);
  const view = svg.viewBox.baseVal;
  const text = (svg.textContent ?? '').replace(/\s/g, '');
  const missingLabels = [
    ...graph.nodes.map((n) => n.label),
    ...graph.edges.map((e) => e.label),
  ].filter((s) => !text.includes(s.replace(/\s/g, '')));
  return {
    id: graph.id,
    svgBytes: result.svg.length,
    width: view.width,
    height: view.height,
    missingLabels,
  };
}
const button = (label: string, fn: () => void) => {
  const b = document.createElement('button');
  b.textContent = label;
  b.type = 'button';
  b.addEventListener('click', fn);
  return b;
};
export async function mountDiagram(
  graph: Graph,
  host: HTMLElement,
  onEvidence: (id: string) => void,
): Promise<() => void> {
  let alive = true,
    cy: cytoscape.Core | undefined,
    zoom = 1;
  const abort = new AbortController();
  const toolbar = document.createElement('div');
  toolbar.className = 'diagram-toolbar';
  const stage = document.createElement('div');
  stage.className = 'diagram-stage';
  const canvas = document.createElement('div');
  canvas.className = 'svg-canvas';
  stage.append(canvas);
  host.append(toolbar, stage);
  const observation = await renderSvg(graph, canvas);
  if (observation.missingLabels.length) throw new Error(`missing-labels:${graph.id}`);
  let mode: 'mermaid' | 'interactive' = 'mermaid';
  const setZoom = (scale: number) => {
    zoom = Math.max(0.15, Math.min(3, scale));
    if (cy) {
      cy.zoom(zoom);
      return;
    }
    canvas.style.width = `${observation.width * zoom}px`;
    canvas.style.height = `${observation.height * zoom}px`;
    const svg = canvas.querySelector('svg');
    if (svg) {
      svg.style.width = '100%';
      svg.style.height = '100%';
      svg.style.maxWidth = 'none';
    }
  };
  const fit = () => {
    if (cy) cy.fit(undefined, 32);
    else {
      setZoom(
        Math.min(
          1,
          (stage.clientWidth - 42) / observation.width,
          (stage.clientHeight - 42) / observation.height,
        ),
      );
      stage.scrollTo(0, 0);
    }
  };
  // 阅读模式优先避免横裁，同时保留可读字号。全图才允许缩到完整画布。
  const read = () => {
    if (cy) {
      cy.zoom(1);
      cy.center();
    } else setZoom(Math.min(1, Math.max(0.82, (stage.clientWidth - 42) / observation.width)));
  };
  // 原生全屏需浏览器授权。拒绝时改用同一文档的模态层，保留图形、缩放和焦点。
  const card = host.closest<HTMLElement>('.graph-card') ?? host;
  const modal = document.createElement('dialog');
  modal.className = 'expanded-graph';
  modal.setAttribute('aria-label', graph.title);
  const restore = () => {
    if (modal.contains(card)) modal.before(card);
    modal.remove();
    fullscreen.textContent = '全屏';
  };
  const closeModal = () => {
    if (modal.open) {
      modal.close();
      restore();
    }
  };
  const fullscreen = button('全屏', async () => {
    if (modal.open) {
      closeModal();
      fullscreen.focus();
      return;
    }
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }
    try {
      await card.requestFullscreen();
    } catch {
      if (!alive || !card.isConnected || modal.open) return;
      console.info('图谱全屏请求未获许可，改用页内全屏，可按 Escape 退出。', graph.id);
      card.before(modal);
      modal.append(card);
      modal.showModal();
      fullscreen.textContent = '退出全屏';
      fullscreen.focus();
    }
  });
  modal.addEventListener(
    'close',
    () => {
      if (!modal.open) restore();
    },
    { signal: abort.signal },
  );
  document.addEventListener(
    'fullscreenchange',
    () => {
      if (!modal.open)
        fullscreen.textContent = document.fullscreenElement === card ? '退出全屏' : '全屏';
    },
    { signal: abort.signal },
  );
  // 点击同一页面的证据时不会卸载专题；要先退回文档流，才能正确滚动到锚点。
  window.addEventListener('hashchange', closeModal, { signal: abort.signal });
  modal.addEventListener(
    'click',
    (e) => {
      if (
        (e.target as Element).closest(
          'a,[data-edge],.node-detail button:not(:last-child),.mobile-relations button,[aria-label^="证据 ·"]',
        )
      )
        closeModal();
    },
    { signal: abort.signal },
  );
  toolbar.append(
    button('阅读', read),
    button('全图', fit),
    button('−', () => setZoom((cy?.zoom() ?? zoom) / 1.2)),
    button('＋', () => setZoom((cy?.zoom() ?? zoom) * 1.2)),
    button('1:1', () => setZoom(1)),
    fullscreen,
  );
  if (graph.viewType === 'F0') {
    const toggle = button('交互依赖图', async () => {
      if (stage.hidden) toggleList.click();
      if (mode === 'interactive') {
        cy?.destroy();
        cy = undefined;
        mode = 'mermaid';
        canvas.style.display = '';
        stage.querySelector('.cy-canvas')?.remove();
        toggle.textContent = '交互依赖图';
        fit();
        return;
      }
      toggle.disabled = true;
      toggle.textContent = '正在载入交互图…';
      let target: HTMLElement | undefined;
      try {
        const { createInteractive } = await import('./interactive-graph.ts');
        if (!alive || !host.isConnected) return;
        target = document.createElement('div');
        target.className = 'cy-canvas';
        stage.append(target);
        cy = createInteractive(graph, target, onEvidence, showNode);
        if (cy.nodes().length !== graph.nodes.length || cy.edges().length !== graph.edges.length)
          throw Error('projection-mismatch');
        target.dataset.nodeCount = String(cy.nodes().length);
        target.dataset.edgeCount = String(cy.edges().length);
        canvas.style.display = 'none';
        mode = 'interactive';
        toggle.textContent = 'Mermaid 文本图';
      } catch (error) {
        cy?.destroy();
        cy = undefined;
        target?.remove();
        if (!alive) return;
        const message = document.createElement('p');
        message.className = 'note warning';
        message.textContent = `交互图加载失败，保留完整Mermaid图：${error instanceof Error ? error.message : String(error)}`;
        host.append(message);
        toggle.textContent = '重试交互依赖图';
      } finally {
        if (alive) toggle.disabled = false;
      }
    });
    toolbar.append(toggle);
  }
  const counts = document.createElement('span');
  counts.className = 'graph-count';
  counts.textContent = `${graph.viewType} · ${graph.nodes.length} 节点 / ${graph.edges.length} 边`;
  toolbar.append(counts);

  const detail = document.createElement('div');
  detail.className = 'node-detail';
  detail.hidden = true;
  detail.setAttribute('aria-live', 'polite');
  toolbar.after(detail);
  const showNode = (nodeId: string) => {
    const node = graph.nodes.find((n) => n.id === nodeId);
    if (!node) return;
    detail.hidden = false;
    const title = document.createElement('strong');
    title.textContent = node.label;
    detail.replaceChildren(title);
    if (node.path) {
      const link = document.createElement('a');
      link.href = '#files~' + encodeURIComponent(node.path);
      link.textContent = node.path + (node.symbol ? '#' + node.symbol : '');
      link.onclick = () => {
        if (document.fullscreenElement) void document.exitFullscreen();
      };
      detail.append(link);
    }
    const related = graph.edges.filter((e) => e.from === node.id || e.to === node.id);
    for (const e of related) {
      detail.append(
        button((e.from === node.id ? '发出 · ' : '接收 · ') + e.label, () => onEvidence(e.id)),
      );
    }
    detail.append(
      button('收起', () => {
        detail.hidden = true;
      }),
    );
  };
  // Mermaid 的 DOM 顺序可能与正典相反；以图中 n 序号和边 ID 定位，时序消息以唯一文本绑定。
  const bind = (el: Element | null | undefined, label: string, activate: () => void) => {
    if (!el) return;
    el.setAttribute('tabindex', '0');
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', label);
    el.addEventListener('click', activate, { signal: abort.signal });
    el.addEventListener(
      'keydown',
      (event) => {
        const key = (event as KeyboardEvent).key;
        if (key === 'Enter' || key === ' ') {
          event.preventDefault();
          activate();
        }
      },
      { signal: abort.signal },
    );
  };
  graph.nodes.forEach((n, i) => {
    const el =
      graph.format === 'sequence'
        ? canvas.querySelector(`rect.actor[name="n${i}"]`)?.parentElement
        : canvas.querySelector(`.nodes .node[id*="-n${i}-"]`);
    bind(el, '查看节点 · ' + n.label, () => showNode(n.id));
  });
  graph.edges.forEach((e, i) => {
    const id = graph.format === 'state' ? 'edge' + i : 'e' + i;
    const message =
      graph.format === 'sequence'
        ? [...canvas.querySelectorAll('text.messageText')].find(
            (m) => m.textContent?.trim() === e.label,
          )
        : canvas.querySelector(`.edgeLabels [data-id="${id}"]`);
    const path = canvas.querySelector(`.edgePaths [data-id="${id}"]`);
    bind(message ?? path, '证据 · ' + e.label, () => onEvidence(e.id));
    if (path && message)
      path.addEventListener('click', () => onEvidence(e.id), { signal: abort.signal });
  });
  // 窄屏按正典逐条读，避免把完整依赖图缩成无法辨认的小字。分支不当作连续调用。
  const list = document.createElement('div');
  list.className = 'mobile-relations';
  const names = new Map(graph.nodes.map((n) => [n.id, n.label]));
  for (const e of graph.edges) {
    const row = button(e.label, () => onEvidence(e.id));
    const line = document.createElement('small');
    line.textContent = names.get(e.from) + ' → ' + names.get(e.to);
    row.prepend(line);
    list.append(row);
  }
  const toggleList = button('逐条读', () => {
    list.hidden = !list.hidden;
    stage.hidden = !list.hidden;
    for (const control of toolbar.querySelectorAll('button')) {
      if (
        control !== toggleList &&
        control !== fullscreen &&
        !['交互依赖图', 'Mermaid 文本图'].includes(control.textContent ?? '')
      )
        control.hidden = !list.hidden;
    }
    toggleList.textContent = list.hidden ? '逐条读' : '查看图形';
    if (list.hidden) {
      if (cy) cy.resize();
      else read();
    }
  });
  toolbar.prepend(toggleList);
  stage.after(list);
  list.hidden = true;
  read();
  if (matchMedia('(max-width:600px)').matches) toggleList.click();
  let drag: { x: number; y: number; left: number; top: number } | null = null;
  stage.addEventListener(
    'pointerdown',
    (e) => {
      if (
        mode === 'interactive' ||
        (e.target as Element).closest('button,[role="button"],[data-edge]')
      )
        return;
      drag = { x: e.clientX, y: e.clientY, left: stage.scrollLeft, top: stage.scrollTop };
      stage.setPointerCapture(e.pointerId);
    },
    { signal: abort.signal },
  );
  stage.addEventListener(
    'pointermove',
    (e) => {
      if (drag) {
        stage.scrollLeft = drag.left - e.clientX + drag.x;
        stage.scrollTop = drag.top - e.clientY + drag.y;
      }
    },
    { signal: abort.signal },
  );
  stage.addEventListener(
    'pointerup',
    () => {
      drag = null;
    },
    { signal: abort.signal },
  );
  const media = matchMedia('(max-width:600px)');
  media.addEventListener(
    'change',
    (e) => {
      if (e.matches === list.hidden) toggleList.click();
    },
    { signal: abort.signal },
  );
  const resize = new ResizeObserver(() => {
    if (alive) cy?.resize();
  });
  resize.observe(host);
  return () => {
    alive = false;
    closeModal();
    abort.abort();
    resize.disconnect();
    cy?.destroy();
    host.replaceChildren();
  };
}
