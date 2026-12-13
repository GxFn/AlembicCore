import { escapeHtml as h } from './content.ts';
import { icon, type IconName } from './visuals.ts';
import { searchBook } from './book-model.ts';
import type { BookIndex } from '../schemas/book.ts';
import type { TopicCard, SearchAsset } from '../schemas/browser.ts';
import { LatestRequest } from './loader.ts';

const guide = [
  ['intro', '项目总览'],
  ['10~timeout', '业务主线'],
  ['objects', '核心对象'],
  ['principles', '设计原则'],
  ['topics', '专题目录'],
  ['journeys', '业务旅程'],
  ['flows', '业务推演'],
  ['cases', '情境对照'],
];
const reference = [
  ['diagrams', '全部图表'],
  ['files', '文件索引'],
  ['api', '公共入口'],
  ['impact', '变更影响'],
  ['failures', '失败与恢复'],
  ['runs', '证据台账'],
  ['history', '核验与边界'],
];
const mark = `<svg aria-hidden="true" width="30" height="30" viewBox="0 0 32 32"><path fill="#43d6c0" d="M1 18l15 8 15-8v4l-15 8-15-8z"/><path fill="#8585fb" d="M1 12l15 8 15-8v4l-15 8-15-8z"/><path fill="#9a93ff" d="M1 9l15-7 15 7-15 8z"/><path fill="#ebe9ff" d="m8 9 8-4 8 4-8 4z"/></svg>`;
const action = (id: string, glyph: IconName, label: string) =>
  `<button id="${id}" class="icon-button" title="${label}" aria-label="${label}">${icon(glyph)}</button>`;
const list = (title: string, glyph: IconName, links: string[][]) =>
  `<details class="navigation-group"><summary>${icon(glyph, 16)}${title}${icon('right', 15)}</summary>${links.map(([id, label]) => `<a class="navigation-item" href="#${id}">${label}</a>`).join('')}</details>`;
const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const command = (button: HTMLElement, label: string, glyph: IconName) => {
  button.setAttribute('aria-label', label);
  button.title = label;
  button.innerHTML = icon(glyph);
};
const saved = new Map<string, string>();
const requests = new LatestRequest();
const current = () => {
  try {
    return decodeURIComponent(location.hash.slice(1).split('?')[0] || 'overview');
  } catch {
    console.warn('图谱链接格式无效，已选择首页。');
    return 'overview';
  }
};
const store = (key: string, value: string) => {
  try {
    localStorage.setItem('core.atlas.' + key, value);
  } catch {
    console.warn('浏览器无法保存本地偏好，本次仅在当前页面生效。', key);
  }
};
const keyFor = (id: string, anchor: string) =>
  id + (anchor && ['journeys', 'objects', 'files', 'api', 'runs'].includes(id) ? '~' + anchor : '');
let focus = false;
function toggleFocus(on: boolean) {
  focus = on;
  document.body.classList.toggle('focus-mode', on);
  command(byId('focus-mode'), on ? '退出专注' : '专注阅读', 'panel');
  byId('focus-mode').setAttribute('aria-pressed', String(on));
}
function outline(show: boolean) {
  byId('aside').classList.toggle('open', show);
  byId('outline-toggle').setAttribute('aria-expanded', String(show));
}
function drawer(show: boolean) {
  byId('sidebar').classList.toggle('open', show);
  byId('menu-toggle').setAttribute('aria-expanded', String(show));
  byId('nav-scrim').hidden = !show;
  if (show) byId('nav-close').focus();
}
export function shell(
  app: HTMLElement,
  topics: TopicCard[],
  loadSearch: () => Promise<SearchAsset>,
  copy: (text: string) => void,
) {
  const sections = topics
    .map(
      (
        t,
      ) => `<details class="navigation-group"><summary><span>${t.id}</span>${h(t.title)}${icon('right', 15)}</summary>
 <a class="navigation-item" href="#${t.id}">${h(t.question)}</a>
 ${['10', '11', '13', '14', '15'].includes(t.id) ? `<a class="navigation-item" href="#${t.id}~${t.id === '14' ? 'details' : 'timeout'}">5 秒超时约定</a>` : ''}
 <a class="navigation-item" href="#${t.id}~graphs">图解与分支</a>
 <a class="navigation-item" href="#${t.id}~code-walk">沿源码核对</a>\n <a class="navigation-item" href="#${t.id}~graph-dependencies-${t.id}">文件依赖图</a>\n <a class="navigation-item" href="#${t.id}~${t.id === '14' ? 'implementation' : 'details'}">实现与调用</a>
 <a class="navigation-item" href="#${t.id}~recovery">失败后怎么办</a></details>`,
    )
    .join('');
  app.innerHTML = `<header class="topbar"><div class="topbar-inner">${action('menu-toggle', 'menu', '打开图谱导航')}
  <a href="#overview" class="brand" aria-label="AlembicCore 图谱首页">${mark}AlembicCore</a>
  <nav class="primary-nav" aria-label="主导航"><a href="#overview">图谱首页</a><a href="#topics">专题目录</a><a href="#flows">业务推演</a><a href="#files">文件索引</a></nav>
  <div class="utilities"><button id="search-open" aria-label="搜索图谱" data-find="maps">${icon('search', 16)}<span>搜索图谱</span><kbd>⌘ K</kbd></button>
  ${action('saved-open', 'bookmark', '我的收藏')}${action('theme-toggle', 'moon', '切换到深色主题')}</div></div></header>
  <div class="workspace"><div id="nav-scrim" hidden></div>
  <aside id="sidebar" class="sidebar" aria-label="图谱导航"><div class="sidebar-heading">图谱导航${action('nav-close', 'close', '关闭导航')}</div><nav id="doc-navigation">${list('阅读路线', 'book', guide)}${sections}${list('查证与维护', 'tool', reference)}</nav></aside>
  <main class="main-content"><div id="doc-bar"><nav class="crumbs" aria-label="当前位置"></nav><div class="doc-actions">${action('favorite', 'bookmark', '收藏本页')}${action('copy-url', 'link', '复制页面链接')}${action('focus-mode', 'panel', '专注阅读')}${action('outline-toggle', 'list', '本页目录')}</div></div><article class="article" id="main" tabindex="-1"></article></main>
  <aside id="aside" class="context-panel" aria-label="本页目录"><section class="context-section"><h2>本页目录</h2><nav class="toc" id="toc"></nav></section></aside></div>
  <dialog id="finder" aria-label="查找图谱"><div class="search-wrap">${icon('search')}<input id="doc-search" type="search" aria-label="搜索专题、路径或符号" autocomplete="off" placeholder="搜索专题、文件、符号或证据编号"><button id="finder-close" aria-label="关闭搜索">Esc</button></div>
  <div class="finder-tabs">${[
    ['maps', '当前图谱'],
    ['flows', '业务推演'],
    ['cases', '情境对照'],
    ['files', '文件与符号'],
    ['saved', '我的收藏'],
  ]
    .map(([key, label]) => `<button data-search-scope="${key}">${label}</button>`)
    .join('')}<span id="search-count" role="status"></span></div>
  <div id="search-results" class="search-results"></div><div class="search-footer"><span>↑ ↓　选择</span><span>↵　打开</span><span>Esc　关闭</span></div></dialog>
  ${action('back-top', 'up', '回到页首')}`;
  const theme = (dark: boolean) => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    command(
      byId('theme-toggle'),
      dark ? '切换到浅色主题' : '切换到深色主题',
      dark ? 'sun' : 'moon',
    );
  };
  try {
    const mode = localStorage.getItem('core.atlas.theme');
    theme(mode ? mode === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
    for (const [key, title] of JSON.parse(localStorage.getItem('core.atlas.saved') ?? '[]'))
      if (typeof key === 'string' && typeof title === 'string') saved.set(key, title);
  } catch {
    theme(false);
    console.warn('本地偏好不可读，按浅色模式打开图谱。');
  }
  byId('theme-toggle').onclick = () => {
    theme(document.documentElement.dataset.theme !== 'dark');
    store('theme', document.documentElement.dataset.theme!);
  };
  byId('menu-toggle').onclick = () => drawer(true);
  byId('nav-close').onclick = () => drawer(false);
  byId('nav-scrim').onclick = () => drawer(false);
  byId('focus-mode').onclick = () => toggleFocus(!focus);
  byId('copy-url').onclick = () => copy(location.href);
  byId('outline-toggle').onclick = () => outline(!byId('aside').classList.contains('open'));
  byId('favorite').onclick = () => {
    const [id, ...rest] = current().split('~');
    const key = keyFor(id, rest.join('~'));
    if (saved.has(key)) saved.delete(key);
    else
      saved.set(
        key,
        (document.querySelector('#main h1')?.textContent ?? id) +
          (['files', 'api', 'journeys', 'runs'].includes(id) && rest.length
            ? ' · ' + rest.join('~')
            : ''),
      );
    store('saved', JSON.stringify([...saved]));
    favoriteState(key);
  };
  const top = byId('back-top');
  const scroll = () => {
    top.hidden = window.scrollY < 400;
  };
  scroll();
  window.addEventListener('scroll', scroll, { passive: true });
  top.onclick = () => window.scrollTo(0, 0);
  const dialog = byId<HTMLDialogElement>('finder'),
    input = byId<HTMLInputElement>('doc-search'),
    out = byId('search-results');
  let scope = 'maps',
    index = 0;
  type Item = [string, string, string, IconName];
  function highlight(n: number) {
    const links = Array.from(out.querySelectorAll('a'));
    index = (n + links.length) % (links.length || 1);
    links.forEach((a, i) => a.setAttribute('aria-selected', String(i === index)));
    links[index]?.scrollIntoView({ block: 'nearest' });
  }
  function display(items: Item[]) {
    byId('search-count').textContent = items.length + ' 项';
    out.innerHTML =
      items
        .map(
          ([ref, title, detail, glyph]) =>
            `<a href="${h(ref)}">${icon(glyph, 17)}<div><strong>${h(title)}</strong><small>${h(detail)}</small></div>${icon('right', 15)}</a>`,
        )
        .join('') ||
      `<div class="search-empty">${scope === 'saved' && !input.value ? '点击文章右上角的书签，保存常读页面。' : '没有匹配项，试试换一个关键词。'}</div>`;
    highlight(0);
  }
  function search() {
    const q = input.value.trim().toLowerCase();
    const matches = (...text: string[]) => text.join(' ').toLowerCase().includes(q);
    requests.cancel();
    if (scope === 'cases')
      return display(
        topics.flatMap((t) =>
          t.cases
            .filter((c) => matches(t.title, c.title, c.id))
            .map((c) => ['#' + t.id + '~' + c.id, c.title, t.title, 'branch'] as Item),
        ),
      );
    if (scope === 'saved')
      return display(
        [...saved]
          .filter((a) => matches(...a))
          .map(([key, title]) => ['#' + encodeURIComponent(key), title, '已收藏', 'bookmark']),
      );
    const pages: Item[] = topics
      .filter((t) => matches(t.id, t.title, t.question))
      .map((t) => ['#' + t.id, t.id + '  ' + t.title, t.question, 'page']);
    if (!q && scope === 'maps')
      return display(
        [...guide, ...reference]
          .map(([key, label]) => ['#' + key, label, '阅读入口', 'book'] as Item)
          .concat(pages),
      );
    out.innerHTML = '<div class="search-empty">正在读取索引…</div>';
    void requests.run(
      loadSearch,
      (data) => {
        const files: Item[] = data.files
          .filter((f) => matches(f.path, ...f.symbols, ...f.publicNames))
          .slice(0, 30)
          .map((f) => [
            '#files~' + encodeURIComponent(f.path),
            f.path,
            (f.topicId ? '专题 ' + f.topicId : '文件') +
              (q && f.publicNames.some((n) => matches(n))
                ? ' · 匹配公开导出名'
                : q && f.symbols.some((n) => matches(n))
                  ? ' · 匹配声明'
                  : ''),
            'files',
          ]);
        if (scope === 'files') return display(files);
        if (scope === 'flows') {
          const entries = data.entries.filter(
            (e) => e.kind === '业务推演' && matches(e.id, e.detail, e.title, e.text),
          );
          // 反例说明也可能提及某个实验编号。精确编号只命中明确关联的步骤或用例。
          // 查询精确编号时定位步骤或实验页签，普通文字仍一项情境只列一行。
          const exact = data.entries.filter(
            (e) => e.kind === '推演定位' && e.id.toLowerCase() === q,
          );
          if (exact.length) return display(exact.map((e) => [e.route, e.title, e.id, 'branch']));
          return display(entries.map((e) => [e.route, e.title, e.detail, 'branch']));
        }
        const exact = searchBook(
          { search: data.entries.filter((e) => e.kind !== '推演定位') } as BookIndex,
          q,
        ).map(
          (e) =>
            [
              e.route,
              e.title,
              e.kind + ' · ' + e.id + '  ' + e.detail.slice(0, 95),
              'tree',
            ] as Item,
        );
        const docs = data.documents
          .filter((d) => d.text.includes(q) && !pages.some((p) => p[0] === '#' + d.topicId))
          .map((d) => ['#' + d.topicId, d.title, d.question, 'page'] as Item);
        display([...pages, ...files.slice(0, 4), ...exact, ...docs]);
      },
      () => {
        out.innerHTML = '<button id="retry-search">索引读取失败，重试</button>';
        byId('retry-search').onclick = search;
      },
    );
  }
  function open(mode: string) {
    scope = mode;
    dialog
      .querySelectorAll<HTMLElement>('[data-search-scope]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.searchScope === mode)));
    if (!dialog.open) {
      input.value = '';
      dialog.showModal();
    }
    input.focus();
    search();
  }
  byId('saved-open').onclick = () => open('saved');
  byId('finder-close').onclick = () => dialog.close();
  input.oninput = search;
  dialog.onclose = () => requests.cancel();
  dialog.onclick = (e) => {
    const target = e.target as Element,
      tab = target.closest<HTMLElement>('[data-search-scope]');
    if (tab) open(tab.dataset.searchScope!);
    if (target === dialog || target.closest('a')) dialog.close();
  };
  input.onkeydown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      highlight(index + (e.key === 'ArrowDown' ? 1 : -1));
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      out.querySelector<HTMLAnchorElement>('a[aria-selected=true]')?.click();
    }
  };
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]') || document.fullscreenElement) return;
    const typing = (e.target as Element).closest('input,textarea,[contenteditable],select');
    if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') || (!typing && e.key === '/')) {
      e.preventDefault();
      open('maps');
    }
    if (e.key === 'Escape') {
      drawer(false);
      outline(false);
      if (focus) toggleFocus(false);
    }
  });
  document.addEventListener('click', (e) => {
    const target = e.target as Element;
    const find = target.closest<HTMLElement>('[data-find]');
    if (find) open(find.dataset.find!);
    if (target.closest('a[href]')) drawer(false);
    if (!target.closest('#outline-toggle,#aside') || target.closest('#aside a')) outline(false);
  });
  window.addEventListener('hashchange', () => {
    drawer(false);
    outline(false);
    if (dialog.open) dialog.close();
  });
}
function favoriteState(key: string) {
  const chosen = saved.has(key);
  command(byId('favorite'), chosen ? '取消收藏' : '收藏本页', 'bookmark');
  byId('favorite').setAttribute('aria-pressed', String(chosen));
}
export function pageFrame(id: string, anchor: string, topics: TopicCard[]) {
  document.querySelector('.fx-return')?.remove();
  const home = id === 'overview' || id === 'flows';
  document.body.classList.toggle('home', home);
  byId('doc-bar').hidden = home;
  const descriptor = topics.find((t) => t.id === id);
  const label =
    descriptor?.title ??
    [...guide, ...reference, ['topics', '专题目录']].find(([k]) => k === id)?.[1] ??
    '图谱';
  document.querySelector('.crumbs')!.innerHTML =
    `<a href="#overview">首页</a>${icon('right', 13)}<a href="#topics">${h(descriptor ? id + '  ' + label : label)}</a>`;
  document.querySelectorAll('.primary-nav a').forEach((a) => {
    if (a.getAttribute('href') === '#' + (descriptor ? 'topics' : id))
      a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  const root = byId('doc-navigation');
  const picked =
    root.querySelector<HTMLAnchorElement>(`[href="#${CSS.escape(id)}~${CSS.escape(anchor)}"]`) ??
    root.querySelector<HTMLAnchorElement>(`[href="#${CSS.escape(id)}"]`);
  root.querySelectorAll('a').forEach((a) => a.classList.toggle('active', a === picked));
  for (const box of root.querySelectorAll('details')) box.open = !!picked && box.contains(picked);
  if (picked) {
    const sidebar = byId('sidebar');
    sidebar.scrollTop +=
      picked.getBoundingClientRect().top - sidebar.getBoundingClientRect().top - 180;
  }
  favoriteState(keyFor(id, anchor));
}
export function contents(main: HTMLElement, id: string) {
  const toc = byId('toc');
  const titles = [...main.querySelectorAll('h2[id], h3[id]')].filter(
    (n) => !n.closest('details') && !!n.id,
  );
  toc.innerHTML = titles
    .map((n) => `<a href="#${h(id)}~${h(n.id)}">${h(n.textContent)}</a>`)
    .join('');
  byId('outline-toggle').hidden = !titles.length;
}
