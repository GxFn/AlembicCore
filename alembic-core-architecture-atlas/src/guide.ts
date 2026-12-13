import { sceneLink } from './reading-lab.ts';
import type { TopicCard, AtlasBootstrap } from '../schemas/browser.ts';
import type { AtlasDocument, Comparison } from '../schemas/model.ts';
import type { Journey } from '../schemas/book.ts';
import { escapeHtml as h, renderMarkdown } from './content.ts';
import { icon, layerIllustration, topicIcons } from './visuals.ts';

export const reading = [
  ['intro', '项目总览', '宿主与内核各做什么'],
  ['10~timeout', '业务主线', '写入、检索与规则检查'],
  ['objects', '核心对象', '从一条记录追到源码'],
  ['principles', '设计原则', '为什么要分开确认'],
];
const groups = [
  ['01', '03', '架构基础'],
  ['04', '08', '源码分析'],
  ['09', '14', '知识与检索'],
  ['15', '17', '验证与交付'],
];
const n2 = (n: number) => String(n).padStart(2, '0');
export function trail(at: number) {
  return `<nav class="reading-path" aria-label="初读路线">${reading.map(([to, label, copy], i) => `<a href="#${to}" ${at === i ? 'aria-current="step"' : ''}><span>${n2(i + 1)}</span><strong>${label}</strong>${at < 0 ? '<small>' + copy + '</small>' : ''}</a>`).join('')}</nav>`;
}
export function home(b: AtlasBootstrap) {
  const s = b.summary;
  return `<section class="mast"><div class="mast-copy"><div class="mast-edition"><span class="edition-line"></span>ARCHITECTURE ATLAS<span id="edition-version">v${s.atlasVersion}</span></div>
 <h1>架构与代码图谱</h1><p id="project-intro">一条“请求超时 5 秒”的约定，写到了哪里？谁能读到？如果只写成了一半，怎样恢复？</p>
 <div class="mast-stats"><a href="#topics"><strong>${s.documentCount}</strong>专题</a><a href="#journeys"><strong>${s.journeyCount}</strong>旅程</a><a href="#diagrams"><strong>${s.diagramCount}</strong>图表</a></div>
 <div class="mast-links"><a class="action-primary" href="#14~details">追踪 5 秒超时 ${icon('arrow')}</a><a class="action-secondary" href="#intro">${icon('layers')} 项目总览</a><button id="case-open" data-find="cases">${icon('branch', 16)} 情境对照</button></div></div>
 <div class="mast-art">${layerIllustration('#files')}</div></section>
 ${trail(-1)}
 <section><div class="browse-header"><h2>浏览专题</h2><div class="category-tabs" role="group" aria-label="专题分类">${[['', '', '全部'], ...groups].map(([first, last, label], i) => `<button data-low="${first}" data-high="${last}" aria-pressed="${!i}">${label}</button>`).join('')}</div>
 <div class="view-switch"><button aria-label="卡片视图" title="卡片视图" data-view="grid" aria-pressed="true">${icon('grid', 16)}</button><button aria-label="列表视图" title="列表视图" data-view="list" aria-pressed="false">${icon('list', 16)}</button></div></div>
 <div id="topic-grid" data-layout="grid">${b.topics.map((t, i) => `<a class="subject" data-color="${i % 6}" data-number="${t.id}" href="#${t.id}"><span class="topic-icon">${icon(topicIcons[i] ?? 'book', 22)}</span><span class="topic-number">${t.id}</span><h3>${h(t.title)}</h3><p>${h(t.question)}</p><span class="topic-counts">${icon('page', 14)} ${t.moduleCount} 个功能 ${icon('tree', 14)} ${t.graphCount} 图</span><span class="topic-go">${icon('northeast', 17)}</span></a>`).join('')}</div></section>
 <footer class="atlas-footer"><a href="#api">公共入口</a><a href="#impact">变更影响</a><a href="#journeys">业务旅程</a><a href="#files">文件索引</a><a href="#runs">证据台账</a><a href="#history">${icon('git', 16)} Core ${s.baselineCommit.slice(0, 7)}</a></footer>`;
}
export function directory(topics: TopicCard[]) {
  return `<h1>专题目录</h1><p>从关心的问题进入。每个专题先解释实际结果，再展开调用过程和对应的源码。</p>${trail(-1)}${groups
    .map(
      ([a, b, title]) =>
        `<h2>${title}</h2><div class="catalog">${topics
          .filter((t) => t.id >= a && t.id <= b)
          .map(
            (t) =>
              `<a class="topic-row" href="#${t.id}"><span>${t.id}</span><div><b>${h(t.title)}</b><p>${h(t.question)}</p></div>${icon('right', 16)}</a>`,
          )
          .join('')}</div>`,
    )
    .join('')}`;
}
export function guideMarkdown(text: string) {
  return renderMarkdown(
    text
      .replace(
        /\]\((\d{2})-[^/]+\/README\.md(?:#([\w-]+))?\)/g,
        (_s, id, anchor) => '](#' + id + (anchor ? '~' + anchor : '') + ')',
      )
      .replace(
        /\]\(\.\.\/(journeys|objects)\/([jo]\d\d)\.md\)/g,
        (_s, group, id) => '](#' + group + '~' + id.toUpperCase() + ')',
      )
      .replaceAll('](00-design-principles.md)', '](#principles)')
      .replaceAll('](00-core-objects.md)', '](#objects)'),
  );
}
export function objectGuide(copy: string) {
  return trail(2) + guideMarkdown(copy);
}
export function principles(copy: string) {
  return trail(3) + guideMarkdown(copy) + '<p><a href="#cases">查看全部情境 →</a></p>';
}

export function caseIndex(topics: TopicCard[]) {
  return `<div class="eyebrow">SCENARIOS / 条件与结果</div><h1>情境对照</h1><p class="lead">选择一个问题，再改变其中的条件。每个结论都能回到具体的源码分支。示例只用于讲解，不执行写入。</p>${groups
    .map(
      ([from, to, name]) =>
        `<h2>${name}</h2><div class="catalog list">${topics
          .filter((t) => t.id >= from && t.id <= to)
          .flatMap((t) =>
            t.cases.map(
              (c) =>
                `<a class="topic-row" href="#${t.id}~${h(c.id)}"><span>${t.id}</span><div><h3>${h(c.title)}</h3><p>${h(t.title)}</p></div><b>↗</b></a>`,
            ),
          )
          .join('')}</div>`,
    )
    .join('')}`;
}
export function comparisons(d: AtlasDocument) {
  return (d.compare ?? [])
    .map(
      (
        c,
      ) => `<section class="compare case-study" id="${h(c.id)}"><header>${icon('branch', 17)}<strong id="${h(c.id)}-title">${h(c.title)}</strong><button data-table aria-pressed="false">${icon('list', 15)}<span>全部对照</span></button></header>
 <div class="case-body"><div class="case-options" role="group" aria-labelledby="${h(c.id)}-title">${c.choices.map((v, i) => `<button aria-pressed="${i === 0}" data-option="${i}" data-ref="${h(v.edge.split('/')[1])}"><span>${n2(i + 1)}</span>${h(v.when)}${icon('right', 15)}</button>`).join('')}</div>
 <div aria-live="polite">${c.choices.map((v, i) => choice(d, c, v, i)).join('')}</div></div>
 <div class="table-wrap" hidden><table><thead><tr><th>条件</th><th>结果</th><th>为什么</th></tr></thead><tbody>${c.choices.map((v) => `<tr><td>${h(v.when)}</td><td>${h(v.result)}</td><td>${h(v.why)}</td></tr>`).join('')}</tbody></table></div></section>`,
    )
    .join('');
}
function choice(d: AtlasDocument, c: Comparison, v: Comparison['choices'][number], i: number) {
  const [graph, id] = v.edge.split('/');
  const edge = d.diagrams.find((g) => g.id === graph)?.edges.find((e) => e.id === id);
  if (!edge) throw Error('未解析情境依据 ' + c.id + '/' + v.edge);
  const scene = d.readingLab?.routes.find((r) => r.compare === id);
  return `<article class="case-answer" ${i ? 'hidden' : ''} data-result="${i}"><div class="case-result"><small>结果</small><strong>${h(v.result)}</strong></div><div><small>为什么</small>${h(v.why)}</div><div class="case-links"><small>查证</small><a href="#${d.topicId}~e-${h(graph)}--${h(id)}">${h(edge.source.symbol)} ↗</a><a href="#${d.topicId}~graph-${h(graph)}">在图中查看</a>${scene ? `<a href="${sceneLink(d.topicId, scene.id)}">按此条件逐项核对 →</a>` : ''}</div></article>`;
}

export function walk(j: Journey) {
  const steps = j.steps;
  if (!steps.every((s) => s.exchange)) return '';
  const roles = [...new Set(steps.flatMap((s) => [s.exchange!.from, s.exchange!.to]))];
  return `<section class="walk" aria-label="分步讲解" id="walk-${j.id}" tabindex="0">
 <div class="walk-heading"><b>分步讲解</b><small>${j.id === 'J02' ? '三条独立读取路径，按需选择' : '业务阅读顺序 · 含调用方显式操作'}</small></div>
 <div class="lanes">${roles.map((r, i) => `<strong data-role="${i}">${h(r)}</strong>`).join('')}</div>
 <div class="messages">${steps
   .map((s, i) => {
     const x = s.exchange!,
       from = roles.indexOf(x.from),
       to = roles.indexOf(x.to);
     return `<button data-step="${i}" data-from="${from}" data-to="${to}" aria-label="第 ${i + 1} 步 ${h(x.from)} 到 ${h(x.to)}，${h(x.message)}" aria-pressed="${i === 0}"><span>${n2(i + 1)}</span><i class="${from === to ? 'self' : from > to ? 'reverse' : ''}" style="--start:${12.5 + 25 * Math.min(from, to)}%;--width:${Math.abs(from - to) * 25}%"><b>${h(x.message)}</b></i></button>`;
   })
   .join('')}</div>
 <div class="walk-notes" aria-live="polite">${steps.map((s, i) => `<section data-note="${i}" ${i ? 'hidden' : ''}><small>${h(s.exchange!.from)}${s.exchange!.from === s.exchange!.to ? ' · 内部处理' : ' → ' + h(s.exchange!.to)}</small><h3>${h(s.exchange!.message)}</h3><p>${h(s.exchange!.meaning)}</p><a href="#journeys~${s.id}">查看第 ${i + 1} 步的依据 · ${h(s.source.symbol)} ↘</a></section>`).join('')}</div>
 <div class="walk-controls"><button data-move="-1">← 上一步</button><span aria-live="polite"></span><button data-move="1">下一步 →</button></div></section>`;
}
export function bindGuide(main: HTMLElement) {
  const get = (sel: string) => Array.from(main.querySelectorAll<HTMLButtonElement>(sel));
  const press = (items: HTMLElement[], selected: HTMLElement) =>
    items.forEach((b) => b.setAttribute('aria-pressed', String(b === selected)));
  const modes = get('[data-view]'),
    groups = get('[data-low]');
  for (const b of modes)
    b.onclick = () => {
      press(modes, b);
      const grid = main.querySelector<HTMLElement>('#topic-grid');
      if (grid) grid.dataset.layout = b.dataset.view;
    };
  for (const b of groups)
    b.onclick = () => {
      press(groups, b);
      main.querySelectorAll<HTMLElement>('[data-number]').forEach((row) => {
        const id = row.dataset.number!;
        row.hidden = !!b.dataset.low && (id < b.dataset.low || id > b.dataset.high!);
      });
    };
  for (const card of main.querySelectorAll('.compare')) {
    const toggle = card.querySelector<HTMLButtonElement>('[data-table]')!;
    toggle.onclick = () => {
      const all = toggle.getAttribute('aria-pressed') !== 'true';
      toggle.setAttribute('aria-pressed', String(all));
      toggle.querySelector('span')!.textContent = all ? '逐个查看' : '全部对照';
      card.querySelector<HTMLElement>('.case-body')!.hidden = all;
      card.querySelector<HTMLElement>('.table-wrap')!.hidden = !all;
    };
    const options = Array.from(card.querySelectorAll<HTMLButtonElement>('[data-option]'));
    for (const b of options)
      b.onclick = (event) => {
        press(options, b);
        const ref = b.dataset.ref;
        if (ref && event.isTrusted) {
          const id = main.dataset.contentReady;
          if (id)
            history.replaceState(
              null,
              '',
              '#' + id + '~' + card.id + '?condition=' + encodeURIComponent(ref),
            );
          for (const a of card.querySelectorAll<HTMLAnchorElement>('.case-links a')) {
            const route = a.hash.split('?')[0];
            if (!/~(?:graph-|e-)/.test(route)) continue;
            const key = a.closest<HTMLElement>('[data-result]')?.dataset.result;
            const edge = options[Number(key)]?.dataset.ref;
            if (edge)
              a.href =
                route +
                '?condition=' +
                encodeURIComponent(edge) +
                '&edge=' +
                encodeURIComponent(edge);
          }
        }
        card
          .querySelectorAll<HTMLElement>('[data-result]')
          .forEach((r) => (r.hidden = r.dataset.result !== b.dataset.option));
      };
  }
  const walk = main.querySelector<HTMLElement>('.walk');
  if (!walk) return;
  const steps = get('[data-step]'),
    [prev, next] = get('[data-move]');
  let at = 0;
  function move(i: number) {
    at = Math.max(0, Math.min(i, steps.length - 1));
    const b = steps[at];
    press(steps, b);
    walk!
      .querySelectorAll<HTMLElement>('[data-note]')
      .forEach((r) => (r.hidden = r.dataset.note !== String(at)));
    walk!
      .querySelectorAll<HTMLElement>('[data-role]')
      .forEach((r) =>
        r.classList.toggle('lit', [b.dataset.from, b.dataset.to].includes(r.dataset.role)),
      );
    prev.disabled = at === 0;
    next.disabled = at === steps.length - 1;
    walk!.querySelector('.walk-controls span')!.textContent = n2(at + 1) + ' / ' + n2(steps.length);
  }
  steps.forEach((b, i) => (b.onclick = () => move(i)));
  prev.onclick = () => move(at - 1);
  next.onclick = () => move(at + 1);
  walk.onkeydown = (e) => {
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
      e.preventDefault();
      move(
        e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? steps.length - 1
            : at + (e.key === 'ArrowRight' ? 1 : -1),
      );
      if ((e.target as HTMLElement).matches('[data-step],:disabled'))
        steps[at].focus({ preventScroll: true });
    }
  };
  move(0);
}
