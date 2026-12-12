import type { TopicCard, AtlasBootstrap } from '../schemas/browser.ts';
import type { AtlasDocument, Comparison, Graph } from '../schemas/model.ts';
import type { Journey } from '../schemas/book.ts';
import { escapeHtml as h, renderMarkdown } from './content.ts';

// 连续阅读和独立查询共用稳定路由。引用指向专题正典的证据行，不复制源文件或测试结论。
const reading = [
  ['overview', '项目总览', '理解宿主和 Core 的分工'],
  ['journeys~J01', '业务主线', '跟踪一条约定如何被搜到'],
  ['objects', '核心对象', '分清条目、索引和凭据'],
  ['principles', '设计取舍', '从失败现场理解边界'],
];
const areas = [
  ['workflows', '工作流', '规划分析，保存恢复点'],
  ['service', '业务服务', '校验、检索与规则检查'],
  ['repository', '仓储', '保存并读回运行记录'],
  ['infrastructure', '基础设施', '连接数据库和文件系统'],
  ['core', '代码分析', '语法与跨文件关系'],
  ['domain', '领域模型', '实体和状态转换'],
  ['types', '类型', '跨模块传递的数据结构'],
  ['shared', '共享工具', '路径、错误与输出预算'],
  ['daemon', '运行契约', '作业状态与展示数据'],
];
const groups = [
  ['01', '03', '系统边界'],
  ['04', '08', '读懂源码'],
  ['09', '14', '管理知识'],
  ['15', '17', '验证与交付'],
];
const n2 = (n: number) => String(n).padStart(2, '0');
export const mark = `<svg viewBox="0 0 38 40" width="34" height="36" fill="currentColor" aria-hidden="true"><path d="M2 27 19 18l17 9-17 10z" opacity=".42"/><path d="M2 19 19 10l17 9-17 10z" stroke="var(--surface)" stroke-width="1.8"/><path d="M2 11 19 2l17 9-17 10z" fill="#3565ed" stroke="var(--surface)" stroke-width="1.8"/><path d="M11 11 19 7l8 4-8 4z" fill="white"/></svg>`;
export function trail(at: number) {
  return `<nav class="trail" aria-label="入门路线">${reading.map(([to, label, description], i) => `<a href="#${to}" ${i === at ? 'aria-current="step"' : ''}><span>${n2(i + 1)}</span><div><b>${label}</b><small>${description}</small></div></a>`).join('')}</nav>`;
}
// 区域大小、叠放与颜色只用于选择目录，不代表调用方向。每一层都是普通链接。
function layers() {
  return `<figure class="layers"><svg viewBox="0 0 356 274" aria-label="九个源码目录，选择任一目录查看文件" role="group">
 <defs><pattern id="micro" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".8" fill="currentColor" opacity=".23"/></pattern></defs>
 <rect width="356" height="274" fill="url(#micro)"/>
 ${areas
   .map((_, index) => {
     const i = areas.length - 1 - index,
       [path, title, detail] = areas[i],
       y = 6 + i * 21;
     const color = [
       '#2f62e5',
       '#5c8aff',
       '#8cb3ff',
       '#b5ceff',
       '#42c2bd',
       '#85dfce',
       '#ffbc72',
       '#ff9664',
       '#f1754a',
     ][i];
     return `<a href="#files~src/${path}/" aria-label="${title} · ${path}" transform="translate(0 ${y})"><title>${detail}</title><path d="M16 40 108 0 200 40 108 80Z" fill="${color}" stroke="var(--surface)" stroke-width="1.5"/><path d="m16 40 92 40v7L16 47Z" fill="${color}" /><path d="m108 80 92-40v7l-92 40z" fill="${color}"/><path d="m16 40 92 40v7L16 47Z" fill="#131e4c" opacity=".29"/><path d="m108 80 92-40v7l-92 40z" fill="#14224e" opacity=".15"/><path d="M183 50h28l10 0" stroke="currentColor" stroke-dasharray="2 3"/><circle cx="183" cy="50" r="2.5" fill="currentColor"/><text x="226" y="54" fill="currentColor">${path}</text></a>`;
   })
   .join('')}
 </svg><figcaption>选择源码目录查看文件 · 按职责示意</figcaption></figure>`;
}
export function home(b: AtlasBootstrap, intro: string) {
  const s = b.summary;
  return `<section class="cover"><div><div class="kicker"><i></i> ALEMBIC CORE <span>/</span> 架构图谱</div><h1>从源码到<br/><em>可复用的知识</em></h1><p>${h(intro)}</p>
 <a class="primary" href="#journeys~J01">跟踪一条团队约定 <span>→</span></a> <a class="minor" href="#cases">情境对照 ↗</a></div>${layers()}</section>
 ${trail(0)}
 <section class="topics"><div class="chapter-title"><h2 id="directory">按问题查阅</h2><small>${s.documentCount} 个专题 · ${s.diagramCount} 张图</small><div class="switch"><button data-layout="cards" aria-pressed="true">卡片</button><button data-layout="list" aria-pressed="false">列表</button></div></div>
 <div class="group-tabs" role="group" aria-label="筛选专题">${[['', '', '全部'], ...groups].map(([first, last, label], i) => `<button data-low="${first}" data-high="${last}" aria-pressed="${!i}">${label}</button>`).join('')}</div>
 <div class="catalog">${b.topics.map((t) => `<a class="topic-row" data-number="${t.id}" href="#${t.id}"><span>${t.id}</span><div><h3>${h(t.title)}</h3><p>${h(t.question)}</p></div><b aria-hidden="true">↗</b></a>`).join('')}</div></section>
 <div class="footlinks"><a href="#journeys">${s.journeyCount} 条业务旅程</a><a href="#files">${s.sourceCount} 个源码文件</a><a href="#failures">${s.failureCount} 个恢复情境</a><a href="#history">历史来源与 ${b.review.knownRisks.length} 项已知问题</a></div>`;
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
// Git 阅读稿与浏览器共用一份叙述，专题的静态链接在页面内换成稳定锚点。
export function principles(markdown: string) {
  const body = markdown.replace(/\]\((\d{2})-[^/]+\/README\.md#([\w-]+)\)/g, '](#$1~$2)');
  return (
    trail(3) +
    '<section class="decision-notes">' +
    renderMarkdown(body) +
    '</section><a class="primary" href="#cases">浏览全部情境 →</a>'
  );
}
export function objectGuide() {
  return (
    trail(2) +
    `<div class="object-intro"><b>沿用同一条“网络请求设置超时”的约定</b><p>条目 ID 标识这条知识，Markdown 保存正文，数据库提供可查的记录。源码引用还要说明依据的是哪一版文件。严格评审的凭据另外绑定本轮输入与处置，不能用条目 ID 代替。</p><a href="#objects~O01">查看条目身份</a> · <a href="#10~graph-knowledge-lifecycle">探索六态转换</a> · <a href="#principles">下一章 · 设计取舍 →</a></div>`
  );
}
export function comparisons(d: AtlasDocument) {
  return (d.compare ?? [])
    .map(
      (
        c,
      ) => `<section class="compare" id="${h(c.id)}"><div class="kicker">情境对照 <span>/</span> 改变条件看结果</div><h2 id="${h(c.id)}-title">${h(c.title)}</h2><div class="options" role="group" aria-labelledby="${h(c.id)}-title">${c.choices.map((v, i) => `<button aria-pressed="${i === 0}" data-option="${i}">${h(v.when)}</button>`).join('')}</div>
 <div aria-live="polite">${c.choices.map((v, i) => choice(d, c, v, i)).join('')}</div></section>`,
    )
    .join('');
}
function choice(d: AtlasDocument, c: Comparison, v: Comparison['choices'][number], i: number) {
  const [graph, id] = v.edge.split('/');
  const edge = d.diagrams.find((g) => g.id === graph)?.edges.find((e) => e.id === id);
  if (!edge) throw Error('未解析情境依据 ' + c.id + '/' + v.edge);
  return `<article ${i ? 'hidden' : ''} data-result="${i}"><strong>${h(v.result)}</strong><p>${h(v.why)}</p><a href="#${d.topicId}~e-${h(graph)}--${h(id)}">查证 ${h(id)} · ${h(edge.source.symbol)} ↗</a><a href="#${d.topicId}~graph-${h(graph)}">在图中查看 →</a></article>`;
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
  const modes = get('[data-layout]'),
    groups = get('[data-low]');
  for (const b of modes)
    b.onclick = () => {
      press(modes, b);
      main.querySelector('.catalog')?.classList.toggle('list', b.dataset.layout === 'list');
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
    const options = Array.from(card.querySelectorAll<HTMLButtonElement>('[data-option]'));
    for (const b of options)
      b.onclick = () => {
        press(options, b);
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
