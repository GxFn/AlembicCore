import { bindLab, readingBoard, returnToScene, query, stopLink } from './reading-lab.ts';
import { flows, flowLink, type Proof } from './flow-model.ts';
import { dependencyEvidence } from './dependency-content.ts';
import { shell, pageFrame, contents } from './navigation.ts';
import { icon } from './visuals.ts';
import objectNotes from '../maps/00-core-objects.md?raw';
import designNotes from '../maps/00-design-principles.md?raw';
import overviewNotes from '../maps/00-project-overview.md?raw';
import {
  journeyIndex,
  journeyPage,
  objectsPage,
  failuresPage,
  runsPage,
  referenceLinks,
} from './book-content.ts';
import { affectedBookEntries } from './book-model.ts';
import type { BookIndex } from '../schemas/book.ts';
import { deepContentMarkdown } from './deep-content.ts';
import './styles.css';
import './reader.css';
import './reading-lab.css';
import './flows.css';
import {
  directory,
  guideMarkdown,
  home,
  trail,
  principles,
  objectGuide,
  caseIndex,
  comparisons,
  bindGuide,
} from './guide.ts';
import { siteConfig } from '../site.config.ts';
import bootstrap from 'virtual:atlas-bootstrap';
import type { AtlasDocument, Graph, SourceFile } from '../schemas/model.ts';
import type {
  TopicAsset,
  FileAsset,
  SearchAsset,
  ApiAsset,
  ImpactAsset,
} from '../schemas/browser.ts';
import { AtlasLoader } from './loader.ts';
import { escapeHtml as esc, renderMarkdown, headingSlug } from './content.ts';
const { summary, review, topics: topicIndex } = bootstrap;
const loader = new AtlasLoader();
let files: SourceFile[] = [],
  api: ApiAsset = { policyPath: '', entries: [] },
  impactData: ImpactAsset = { inputs: [], files: [], edges: [], unknownCount: 0 };
let book: BookIndex | null = null;
const app = document.querySelector<HTMLDivElement>('#app')!;
const statusLabel = (s: string) =>
  ({
    matched: '来源匹配',
    historical: '历史快照',
    'target-design': '目标设计',
    'source-drift': '源码已漂移',
    'context-drift': '上下文已漂移',
    stale: '待复审',
  })[s] ?? s;
const badge = (s: string) =>
  `<span class="badge ${s === 'matched' ? '' : s === 'historical' ? 'neutral' : 'warn'}">${esc(statusLabel(s))}</span>`;
const route = () => {
  let hash = location.hash.slice(1).split('?')[0] || 'overview';
  try {
    hash = decodeURIComponent(hash);
  } catch {
    console.warn('图谱链接编码无效，已回到总览。');
    hash = 'overview';
  }
  const [id = 'overview', ...parts] = hash.split('~');
  return { id, anchor: parts.join('~') };
};
let cleanups: Array<() => void> = [],
  generation = 0;
function toast(message: string) {
  const node = document.createElement('div');
  node.className = 'toast';
  node.role = 'status';
  node.textContent = message;
  document.body.append(node);
  setTimeout(() => node.remove(), 1800);
}
async function copy(value: string) {
  // 保持用户手势内同步复制，兼容未提供异步 Clipboard API 的内嵌浏览器。
  const field = document.createElement('textarea');
  field.value = value;
  field.style.position = 'fixed';
  field.style.opacity = '0';
  document.body.append(field);
  field.select();
  const copied = document.execCommand('copy');
  field.remove();
  if (copied) {
    toast(value.startsWith('http') ? '已复制页面链接' : '已复制源码定位');
    return;
  }
  try {
    await Promise.race([
      navigator.clipboard.writeText(value),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('clipboard-timeout')), 1500),
      ),
    ]);
    toast(value.startsWith('http') ? '已复制页面链接' : '已复制源码定位');
  } catch {
    toast(`复制未完成：${value}`);
  }
}
function sourceLink(path: string) {
  return `<a href="#files~${encodeURIComponent(path)}"><code>${esc(path)}</code></a>`;
}

function bindShell() {
  shell(
    app,
    topicIndex,
    () => loader.load<SearchAsset>(bootstrap.assets.search),
    (value) => void copy(value),
  );
  window.addEventListener('hashchange', () => {
    const r = route();
    const same = document.querySelector<HTMLElement>('#main')?.dataset.contentReady === r.id;
    if (same && !['flows', 'files', 'api', 'journeys', 'objects'].includes(r.id)) {
      pageFrame(r.id, r.anchor, topicIndex);
      restorePosition(r.id);
    } else void renderPage(r.id);
  });
  app.addEventListener('click', (e) => {
    const copyButton = (e.target as Element).closest<HTMLElement>('[data-copy]');
    if (copyButton) void copy(copyButton.dataset.copy!);
    // 同一条证据进入受控实验后仍可返回原条件。
    const link = (e.target as Element).closest<HTMLAnchorElement>('a.run-reference');
    const via = query().get('via');
    if (link) {
      const from = query().get('flow');
      link.href =
        link.hash.split('?')[0] +
        (from ? '?flow=' + encodeURIComponent(from) : via ? '?via=' + encodeURIComponent(via) : '');
    }
  });
}
function fileIndex(anchor: string) {
  const selected = files.find((f) => f.path === anchor);
  return `<h1>文件索引</h1><p>输入文件名或目录，查看源码归属。选择具体文件可以复制路径，或从对应专题追踪调用。</p>${selected ? `<section class="evidence"><h3>${esc(selected.path)}</h3><p class="status-line">${selected.bytes} 字节 · SHA ${selected.sha256.slice(0, 16)}</p>${selected.topicId ? `<a href="#${selected.topicId}">查看专题 ${selected.topicId} →</a>` : ''} <button data-copy="${esc(selected.path)}">复制路径</button></section>` : ''}<div class="filter-row"><input id="file-filter" aria-label="筛选文件" placeholder="输入文件名或目录"/><select id="file-category" aria-label="筛选文件类别"><option value="">全部类别</option>${['source', 'test', 'script', 'resource', 'config', 'support'].map((c) => `<option>${c}</option>`).join('')}</select></div><div id="file-results"></div>`;
}
function fileRows(query = '', category = '') {
  const found = files.filter(
    (f) =>
      (!category || f.category === category) && f.path.toLowerCase().includes(query.toLowerCase()),
  );
  document.querySelector('#file-results')!.innerHTML =
    `<p class="status-line">匹配 ${found.length} 项，当前展示前 150 项；输入完整路径可直接定位。</p><div class="table-wrap"><table><thead><tr><th>文件</th><th>归属 / 类别</th><th>大小</th></tr></thead><tbody>${found
      .slice(0, 150)
      .map(
        (f) =>
          `<tr><td>${sourceLink(f.path)}</td><td>${f.topicId ? `<a href="#${f.topicId}">${f.topicId} · ${esc(topicIndex.find((t) => t.id === f.topicId)?.title)}</a>` : esc(f.category)}</td><td>${Math.max(1, Math.round(f.bytes / 1024))} KB</td></tr>`,
      )
      .join('')}</tbody></table></div>`;
}
function publicIndex() {
  return `<div class="eyebrow">PACKAGE CONTRACT / NODE NEXT</div><h1>公共包入口</h1><p class="lead">${api.entries.length} 条 exports 规则来自当前 package.json。通配入口保留为过渡内部契约；公开符号通过 TypeScript checker 解析到原声明。</p><div class="note">分类权威：${esc(api.policyPath)}。此索引没有恢复 ./recipe-context 或 ./source-graph 入口。</div><input id="api-filter" aria-label="搜索公共入口或导出符号" placeholder="搜索入口、符号、源文件…"/><div id="api-results"></div>`;
}
function apiRows(q = '', exact = false) {
  const entries = api.entries.filter((e) =>
    exact ? e.name === q : JSON.stringify(e).toLowerCase().includes(q.toLowerCase()),
  );
  document.querySelector('#api-results')!.innerHTML =
    entries
      .map(
        (e) =>
          `<details class="evidence ${exact ? 'selected' : ''}" ${exact ? 'open' : ''}><summary><strong>@alembic/core${e.name === '.' ? '' : e.name.slice(1)}</strong> <span class="badge ${e.policy === 'stable-public' ? '' : 'neutral'}">${e.policy}</span></summary>${(
            api.journeys ?? []
          )
            .filter((j) => j.entryApis.includes(e.name))
            .map((j) => `<a class="pill" href="#journeys~${j.id}">${esc(j.title)}</a>`)
            .join(
              '',
            )}${e.modules.map((m) => `<p>${sourceLink(m.path)}</p><div class="table-wrap"><table><thead><tr><th>公开名</th><th>种类</th><th>原声明</th></tr></thead><tbody>${m.exports.map((s) => `<tr><td><code>${esc(s.name)}</code></td><td>${s.kind}</td><td><code>${esc(s.origin)}#${esc(s.declaredName)}</code></td></tr>`).join('')}</tbody></table></div>`).join('')}</details>`,
      )
      .join('') || '<p class="empty">没有匹配的公开入口。</p>';
}
function impact() {
  return `<div class="eyebrow">CHANGE / REVIEW CANDIDATES</div><h1>变更影响</h1><p class="lead">选择一个路径，查看直接导入方与需要复核的专题。静态依赖是阅读线索，无法证明动态运行覆盖。</p><input id="impact-input" list="source-paths" aria-label="选择变更路径" placeholder="例如 src/service/knowledge/KnowledgeService.ts"/><datalist id="source-paths">${impactData.files
    .map((f) => `<option value="${esc(f.path)}">`)
    .join(
      '',
    )}</datalist><div id="impact-results"></div><h2>当前来源状态</h2>${summary.documents.map((d) => `<p><a href="#${d.topicId}">专题 ${d.topicId}</a> ${badge(d.status)}</p>`).join('')}<div class="note">全量导入索引保留 ${impactData.unknownCount} 条动态未知引用；不会把它们当作“无依赖”。</div>`;
}
function impactRows(path: string) {
  const linked = impactData.book ? affectedBookEntries(impactData.book, path) : null;
  const related = impactData.inputs.filter((d) => d.paths.includes(path));
  const edges = impactData.edges.filter((e) => e.to === path);
  const groups =
    linked && impactData.book
      ? [
          [
            '功能',
            referenceLinks(
              impactData.book,
              linked.modules.map((x) => x.id),
              'module',
            ),
          ],
          [
            '恢复',
            referenceLinks(
              impactData.book,
              linked.failures.map((x) => x.id),
              'failure',
            ),
          ],
          [
            '对象',
            referenceLinks(
              impactData.book,
              linked.objects.map((x) => x.id),
              'object',
            ),
          ],
          [
            '旅程',
            linked.journeys
              .map((j) => `<a class="pill" href="#journeys~${j.id}">${esc(j.title)}</a>`)
              .join(''),
          ],
          [
            '运行材料',
            referenceLinks(
              impactData.book,
              linked.runs.map((x) => x.id),
              'run',
            ),
          ],
        ]
      : [];
  document.querySelector('#impact-results')!.innerHTML = `${groups
    .filter(([, v]) => v)
    .map(([label, v]) => `<p><b>${label}</b> ${v}</p>`)
    .join(
      '',
    )}<h2>复核候选</h2><p>${related.map((d) => `<a class="pill" href="#${d.topicId}">${d.topicId} ${esc(d.title)}</a>`).join('') || '尚无匹配专题'}</p><h3>直接导入方 · ${edges.length}</h3><div class="table-wrap"><table><thead><tr><th>路径</th><th>关系类别</th></tr></thead><tbody>${edges
    .slice(0, 100)
    .map((e) => `<tr><td>${sourceLink(e.from)}</td><td>${e.kind}</td></tr>`)
    .join('')}</tbody></table></div>`;
}
function historyPage() {
  return `<h1>核验与边界</h1>${summary.originalAvailability === 'original-unavailable' ? '<p class="note warning">旧审阅原件未核验。历史结论不计入本次运行证据。</p>' : ''}<p>当前静态图谱以 Core <code>${esc(summary.baselineCommit.slice(0, 7))}</code> 为依据。点击下面的专题可以核对具体实现，选定场景的执行结果另见<a href="#runs">运行证据</a>。</p>
 <h2>怎样读一条证据</h2><p>选择图上的关系可以看对应源码。有直接断言的关系会列出测试，间接断言会说明经过哪个调用方。只有源码的条目不代表已运行验证。</p>
 <h2>已经观察到的行为</h2>${review.knownRisks.map((r) => `<details class="evidence"><summary>${esc(r.title)}</summary><p>${esc(r.detail)}</p><a href="#${r.topicId}">查看专题 ${r.topicId} →</a></details>`).join('')}`;
}
function graphList(book: BookIndex) {
  return (
    '<h1>全部图表</h1><p>按业务问题找图。每个专题末尾的文件依赖图只描述导入关系。</p>' +
    topicIndex
      .map(
        (t) =>
          `<h2>${t.id}　${esc(t.title)}</h2><div class="catalog">${book.graphs
            .filter((g) => g.topicId === t.id)
            .map(
              (g) =>
                `<a class="topic-row" href="${esc(g.route)}">${icon('branch', 16)} <b>${esc(g.title)}</b>${icon('right', 15)}</a>`,
            )
            .join(
              '',
            )}<a class="topic-row" href="#${t.id}~graph-dependencies-${t.id}">${icon('tree', 16)}文件依赖图</a></div>`,
      )
      .join('')
  );
}
function graphCard(
  g: Graph,
  nav: TopicAsset['navigation'],
  guide?: AtlasDocument['dependencyGuide'],
) {
  if (guide)
    return `<section class="figure fd-figure" id="graph-${g.id}">
  <h3 id="heading-${g.id}">${esc(guide.title)}</h3><p>${esc(guide.lead)}</p>
  <div class="graph-host" data-graph="${g.id}"></div>
  <details class="sources"><summary>${icon('files', 16)} 导入依据<small>${g.nodes.length} 个文件 · ${g.edges.length} 条关系</small>${icon('right', 16)}</summary>${evidence(g, nav)}</details></section>`;
  return `<section class="figure" id="graph-${esc(g.id)}">
 <h3 id="heading-${esc(g.id)}">${esc(g.title)}</h3>
 <p>${esc(g.description)}</p><div class="arrow-hint">${icon('arrow', 14)} ${g.format === 'state' ? '箭头表示允许的状态变化，需另查转换是否成功。' : g.format === 'sequence' ? '按消息顺序阅读，标注调用方和返回方。' : g.viewType === 'F1' ? '按线上条件阅读调用和结果，分支互相独立。' : '按箭头旁的说明阅读，区分引用、传递和实际执行。'}</div>
 <div class="graph-card"><div class="graph-host" data-graph="${esc(g.id)}"></div>
 <div class="edge-links" aria-label="图边证据" hidden>${g.edges.map((e) => `<button data-edge="${esc(g.id)}--${esc(e.id)}">${esc(e.id)} · ${esc(e.label)}</button>`).join('')}</div></div>
 <details class="sources"><summary>${icon('files', 16)} 源码与测试证据<small>${g.nodes.length} 个节点 · ${g.edges.length} 条关系</small>${icon('right', 16)}</summary>${evidence(g, nav)}</details></section>`;
}
function evidence(g: Graph, navigation: TopicAsset['navigation']) {
  return g.edges
    .map((e) => {
      const verified = navigation.runsByEdge?.[g.id + '/' + e.id] ?? [];
      const t = e.test,
        key = esc(g.id) + '--' + esc(e.id);
      const back = `<a class="graph-back" href="#${route().id}~graph-${esc(g.id)}" data-return-edge="${key}">返回原图 ↑</a>`;
      if (e.dependency) {
        return `<article class="evidence" id="e-${key}"><header><h4>${esc(e.from.split('/').pop())} → ${esc(e.to.split('/').pop())}</h4><span class="tag">${esc(e.id)} · ${esc(e.label)}</span>${back}</header>${dependencyEvidence(e, route().id)}</article>`;
      }
      const locator =
        e.source.path + (e.source.line ? ':' + e.source.line : '') + '#' + e.source.symbol;
      const from = g.nodes.find((n) => n.id === e.from)?.label,
        to = g.nodes.find((n) => n.id === e.to)?.label;
      return `<article class="evidence" id="e-${key}"><header><h4>${esc(e.label)}</h4><span class="tag">${t.relation === 'none' ? '源码依据' : t.relation === 'direct' ? '直接断言' : '间接断言'}</span><a class="graph-back" href="#${route().id}~graph-${esc(g.id)}" data-return-edge="${key}">返回原图 ↑</a></header>
 <p class="edge-pair">${esc(from)} → ${esc(to)}</p>
 <p class="locator">${sourceLink(e.source.path)}${e.source.line ? ':' + e.source.line : ''}#${esc(e.source.symbol)} <button data-copy="${esc(locator)}">复制定位</button></p>
 ${verified.map((v) => `<a class="run-reference" href="#runs~case-${esc(v.id)}"><span>${esc(v.id)} · ${v.outcome === 'risk-observed' ? '观察到风险' : v.outcome === 'rejected' ? '验证拒绝路径' : '查看实测'}</span>${esc(v.claim)} ↗</a>`).join('')}
 <details><summary>查看源码${t.relation === 'none' ? '' : '和断言'}</summary><pre>${esc(e.source.excerpt)}</pre>
 ${(navigation.backlinks[g.id + '/' + e.id] ?? []).map((b) => `<a class="pill" href="${esc(b.route)}">返回 ${esc(b.title)}</a>`).join('')}
 ${t.relation === 'none' ? '' : `<p>${t.path?.startsWith('alembic-core-architecture-atlas/') ? `<code>${esc(t.path)}</code>` : sourceLink(t.path!)}${t.line ? ': ' + t.line : ''}<br/><code>${esc(t.caseTitle)}</code></p><p>${esc(t.assertedBehavior)}</p><pre>${esc(t.assertionExcerpt)}</pre>`}</details></article>`;
    })
    .join('');
}
function documentsIndex(
  d: AtlasDocument,
  section: 'modules' | 'failures',
  nav: TopicAsset['navigation'],
) {
  const entries = section === 'modules' ? d.moduleDetails : d.failureModes;
  return (entries ?? [])
    .map((item) => {
      const module = 'entry' in item;
      const target = module ? 'm-' + item.id : 'f-' + item.id;
      const text = deepContentMarkdown(
        module ? { moduleDetails: [item] } : { failureModes: [item] },
        section,
        nav,
      );
      const content = text.slice(text.indexOf('### ')).split('\n').slice(1).join('\n');
      // 单元和错误 ID 保持原样。只在读者打开时展开具体字段，不复制或拼凑没有来源的关联。
      const fragment = renderMarkdown(
        content
          .replace(/\n\n断言关系：\*\*none\*\*。[\s\S]*$/, '')
          .replace(/断言关系：\*\*direct\*\*。/g, '直接断言来自 ')
          .replace(/断言关系：\*\*indirect\*\*。/g, '间接断言来自 '),
      );
      return `<details class="unit" id="${esc(target)}"><summary>${icon('right', 15)} <span>${esc(module ? item.name : item.trigger)}</span><small>${esc(item.id)}</small></summary>${(item.aliases ?? []).map((a) => `<a id="${esc(a)}"></a>`).join('')}<div class="prose">${fragment}</div></details>`;
    })
    .join('');
}
function documentPage(d: AtlasDocument, graphs: Graph[], navigation: TopicAsset['navigation']) {
  const [lead, follow] = d.body.split('<!-- atlas:decision -->');
  const [intro, context, ...body] = lead.trim().split('\n\n');
  const [decision, details] = follow?.split('<!-- atlas:detail -->') ?? [];
  // 标记只把手写技术解读从附录中分离。原始 Markdown 仍可直接在 Git 内顺序阅读。
  const appendix = details?.trim() ?? body.join('\n\n');

  const dep = graphs.find((g) => g.viewType === 'F0');
  const narrative = graphs.filter((g) => g.viewType !== 'F0');
  const prev = topicIndex[Number(d.topicId) - 2],
    next = topicIndex[Number(d.topicId)];
  const compare = (i: number) =>
    d.compare?.[i] ? comparisons({ ...d, compare: [d.compare[i]] }) : '';
  // 维护页另有一张提案、状态、正文的对照表，先讲清三种记录再展示状态流转。
  const article = d.topicId === '14';
  const flow =
    narrative.map((g, i) => graphCard(g, navigation) + compare(i)).join('') +
    (d.compare ?? [])
      .slice(narrative.length)
      .map((_, i) => compare(narrative.length + i))
      .join('');
  // 先让读者理解场景与分歧，再按需查看每个实现函数、输入输出和定位。
  return `<h1>${esc(d.question)}</h1><p>${esc(intro)}</p><p>${esc(context)}</p>
 ${article ? '<div class="prose">' + renderMarkdown(appendix) + '</div>' : ''}
 <nav class="jump">${d.readingLab ? `<a href="${stopLink(d.topicId)}">5 秒超时约定</a>` : ''}<a href="#${d.topicId}~graphs">图解</a>${d.compare?.length ? `<a href="#${d.topicId}~${esc(d.compare[0].id)}">情境对照</a>` : ''}${decision ? `<a href="#${d.topicId}~code-walk">沿源码核对</a>` : ''}${dep ? `<a href="#${d.topicId}~graph-${dep.id}">文件依赖</a>` : ''}<a href="#${d.topicId}~${article ? 'implementation' : 'details'}">实现与调用</a><a href="#${d.topicId}~recovery">失败后怎么办</a></nav>
 ${article ? '' : readingBoard(d)}<div id="graphs">${flow}</div>
 ${decision ? `<section class="prose code-walk" id="code-walk"><div class="section-kicker">${icon('terminal', 16)} 沿源码核对</div>${renderMarkdown(decision)}</section>` : ''}
 <div id="details">${article ? readingBoard(d) : ''}${dep ? graphCard(dep, navigation, d.dependencyGuide) : ''}<h2 id="implementation">实现与调用</h2></div>${!article ? `<details class="unit"><summary>${icon('book', 15)}深入阅读实现细节</summary><div class="prose">${renderMarkdown(appendix)}</div></details>` : ''}
 ${documentsIndex(d, 'modules', navigation)}
 <h2 id="recovery">失败后怎么办</h2>${documentsIndex(d, 'failures', navigation)}
 ${d.risks.length ? `<details id="limitations" class="unit"><summary>${icon('shield', 16)}使用时要留意的边界</summary>${d.risks.map((r) => `<p>${esc(r)}</p>`).join('')}</details>` : ''}
 <section id="evidence"><h2>从代码继续查证</h2>
 ${d.consumerRefs.length ? `<details id="consumers" class="unit"><summary>${icon('plug', 16)}外层如何调用</summary>${d.consumerRefs.map((c) => `<p><code>${esc(c.repository)}/${esc(c.path)}</code></p><p>${esc(c.meaning)}</p><pre>${esc(c.excerpt)}</pre>`).join('')}</details>` : ''}
 <details class="unit" id="files"><summary>${icon('files', 16)}本页源码与测试 <small>${d.sourcePaths.length + d.testPaths.length} 份</small></summary>${[...d.sourcePaths, ...d.testPaths].map((p) => `<p>${sourceLink(p)}</p>`).join('')}</details>
 </section>
 <nav class="chapter-links">${prev ? `<a href="#${prev.id}">← ${esc(prev.title)}</a>` : '<a href="#intro">← 项目总览</a>'}${next ? `<a href="#${next.id}">${esc(next.title)} →</a>` : '<a href="#topics">返回专题目录 →</a>'}</nav>`;
}
function reveal(element: HTMLElement) {
  for (let p: HTMLElement | null = element; p; p = p.parentElement)
    if (p instanceof HTMLDetailsElement) p.open = true;
}
function focusEvidence(id: string) {
  const element = document.getElementById('e-' + id);
  if (!element) return;
  if (document.fullscreenElement) void document.exitFullscreen();
  const [graph, edge] = id.split('--');
  const q = query();
  q.set('edge', edge);
  const host = document.getElementById('graph-' + graph)?.querySelector<HTMLElement>('.graph-host');
  if (host?.dataset.graphZoom) q.set('zoom', host.dataset.graphZoom);
  if (host?.querySelector('.diagram-stage')?.hasAttribute('hidden')) q.set('list', '1');
  const from = '#' + route().id + '~graph-' + graph + '?' + q;
  history.replaceState(null, '', from);
  location.hash = '#' + route().id + '~e-' + id + '?' + q;
  restorePosition(route().id);
}
function restorePosition(id: string) {
  const current = route();
  if (current.id !== id) return;
  // 详情直达链接保留原有 ID，前往旅程步骤时直接展开对应条目。
  if (
    !current.anchor ||
    ['files', 'api'].includes(id) ||
    (id === 'journeys' && /^J\d\d$/.test(current.anchor))
  ) {
    window.scrollTo(0, 0);
    return;
  }
  const main = document.getElementById('main')!;
  main.dispatchEvent(new Event('atlas:location'));
  returnToScene(main, current.anchor);
  document.querySelector('.fx-return')?.remove();
  const flow = query().get('flow')?.split('.');
  if (flow && flow.length === 5 && flow.every((k) => /^[a-zA-Z0-9_-]+$/.test(k))) {
    const [group, scene, step, against, proof] = flow;
    const back = document.createElement('a');
    back.className = 'fx-return';
    back.textContent = '← 返回业务推演 · 保留当前对照';
    back.href =
      flowLink({ group, current: scene, step, against, proof: proof as Proof }) + '&at=steps';
    document.querySelector('.topbar .brand')?.after(back);
  }
  const card = query().get('condition');
  if (card) {
    const chosen = Array.from(
      main.querySelectorAll<HTMLButtonElement>('.case-options button'),
    ).find((b) => b.dataset.ref === card);
    if (chosen && chosen.getAttribute('aria-pressed') !== 'true') chosen.click();
  }
  const element = document.getElementById(current.anchor);
  if (!element) return;
  reveal(element);
  if (current.anchor.startsWith('e-')) {
    document.querySelectorAll('.evidence.selected').forEach((e) => e.classList.remove('selected'));
    element.classList.add('selected');
    element.querySelector('details')?.setAttribute('open', '');
  }
  element.scrollIntoView({ block: 'start' });
  const q = query(),
    edge = q.get('edge');
  if (current.anchor.startsWith('e-')) {
    const [graph, identity] = current.anchor.slice(2).split('--');
    const back = element.querySelector<HTMLAnchorElement>('[data-return-edge]');
    q.set('edge', identity);
    if (back) back.href = '#' + id + '~graph-' + graph + '?' + q;
  }
  if (current.anchor.startsWith('graph-') && main.dataset.ready === id) {
    const host = element.querySelector<HTMLElement>('[data-graph]');
    if (host && (edge || q.has('view')))
      host.dispatchEvent(new CustomEvent('atlas:locate', { detail: q }));
  }
  if (current.anchor === 'details' || current.anchor === 'timeout') {
    const selected = element.querySelector<HTMLElement>(
      query().has('step') ? '[data-hop][aria-pressed=true]' : '[data-scene][aria-pressed=true]',
    );
    selected?.focus({ preventScroll: true });
  }
  if (
    current.anchor.startsWith('timeout-') ||
    current.anchor.startsWith('e-') ||
    current.anchor.startsWith('case-')
  ) {
    element.tabIndex = -1;
    element.focus({ preventScroll: true });
  }
}
function finishPage(main: HTMLElement, id: string) {
  for (const a of main.querySelectorAll<HTMLAnchorElement>('.prose a[href]')) {
    const ref = a.getAttribute('href') ?? '';
    const topic = ref.match(/^\.\.\/(\d\d)-[^/]+\/README\.md(?:#(.+))?$/);
    if (topic) a.href = '#' + topic[1] + (topic[2] ? '~' + topic[2] : '');
    else if (ref.startsWith('#') && !ref.includes('~') && !ref.startsWith('#runs'))
      a.href = '#' + id + '~' + ref.slice(1);
    else if (ref.startsWith('../../evidence/README.md#')) a.href = '#runs~' + ref.split('#')[1];
    else if (ref.startsWith('../../objects/'))
      a.href = '#objects~' + ref.split('/').pop()!.split('.')[0].toUpperCase();
    else if (ref === '../../evidence/README.md') a.href = '#runs';
    else if (ref.startsWith('../../journeys/'))
      a.href = '#journeys~' + ref.split('/').pop()!.split('.')[0].toUpperCase();
  }
  const headings = new Map<string, number>();
  const known = new Set([...main.querySelectorAll('[id]')].map((n) => n.id));
  for (const heading of main.querySelectorAll<HTMLElement>('h2,h3')) {
    if (
      heading.id ||
      heading.closest('.evidence,.topic-card,.topic-row,.walk,details,.compare,.subject')
    )
      continue;
    const slug = headingSlug(heading.textContent ?? ''),
      i = headings.get(slug) ?? 0;
    headings.set(slug, i + 1);
    const candidate = slug + (i ? '-' + i : '');
    heading.id = known.has(candidate) ? candidate + '-heading' : candidate;
  }
  for (const table of main.querySelectorAll('table')) {
    if (!table.closest('.table-wrap')) {
      const wrap = document.createElement('div');
      wrap.className = 'table-wrap';
      table.before(wrap);
      wrap.append(table);
    }
    const titles = Array.from(table.querySelectorAll('thead th'), (e) => e.textContent ?? '');
    if (titles.length >= 3 && !table.closest('.unit')) {
      table.classList.add('responsive-table');
      for (const row of table.querySelectorAll('tbody tr'))
        [...row.children].forEach((cell, i) => {
          cell.setAttribute('data-label', titles[i] ?? '');
          const wrap = document.createElement('div');
          wrap.append(...cell.childNodes);
          cell.append(wrap);
        });
    }
  }
  // 保留可追溯的字段。缺少可展示值的段落不占用读者的页面。
  for (const p of main.querySelectorAll<HTMLElement>('.prose p')) {
    if (/^关联：未声明跨项关联/.test(p.textContent ?? '')) {
      const node = p.firstChild;
      if (node?.nodeType === Node.TEXT_NODE)
        node.textContent = node.textContent?.replace(/^关联：未声明跨项关联( · )?/, '') ?? '';
      if (!p.textContent?.trim()) p.remove();
    }
  }
  contents(main, id);
}

async function renderPage(id: string) {
  const token = ++generation;
  cleanups.forEach((f) => f());
  cleanups = [];
  const main = document.querySelector<HTMLElement>('#main')!;
  delete main.dataset.ready;
  delete main.dataset.contentReady;
  let positioned = false;
  const position = () => {
    if (positioned) return;
    positioned = true;
    main.dataset.contentReady = id;
    document.title = `${d?.title ?? main.querySelector('h1')?.textContent ?? '总览'} · ${siteConfig.name}`;

    restorePosition(id);
  };
  let d: AtlasDocument | undefined, topic: TopicAsset | undefined;
  const descriptor = topicIndex.find((t) => t.id === id);
  pageFrame(id, route().anchor, topicIndex);
  const anchor = route().anchor;
  if (id === 'flows') {
    const entry = flows.find(([key]) => key === anchor.split('/')[0]) ?? flows[0];
    try {
      const [topic, { mountFlow }] = await Promise.all([
        loader.load<TopicAsset>(bootstrap.assets['topic:' + entry[1]]),
        import('./flows.ts'),
      ]);
      if (token !== generation) return;
      mountFlow(
        main,
        topic.document,
        location.hash,
        summary.baselineCommit,
        (value) => void copy(value),
      );
    } catch (error) {
      if (token !== generation) return;
      main.innerHTML =
        '<h1>业务推演未能载入</h1><p>' + esc(String(error)) + '</p><a href="#topics">查看专题</a>';
    }
    return;
  }
  const key = descriptor
    ? `topic:${id}`
    : ['files', 'api', 'impact'].includes(id)
      ? id
      : ['journeys', 'objects', 'failures', 'runs', 'diagrams'].includes(id)
        ? 'book'
        : null;
  if (key) {
    main.innerHTML = '<p class="status-line" role="status">正在读取当前快照的页面资料…</p>';
    try {
      const data = await loader.load(bootstrap.assets[key]);
      if (token !== generation) return;
      if (descriptor) {
        topic = data as TopicAsset;
        d = topic.document;
      } else if (id === 'files') files = (data as FileAsset).files;
      else if (id === 'api') api = data as ApiAsset;
      else if (id === 'impact') impactData = data as ImpactAsset;
      else if (key === 'book') book = data as BookIndex;
    } catch (error) {
      if (token !== generation) return;
      main.innerHTML = `<h1>页面资料尚未加载</h1><p class="note warning">${esc(error instanceof Error ? error.message : String(error))}</p><p>可重试；若本地快照刚更新，请刷新页面以读取新索引。</p><button id="retry-page">重试读取</button>`;
      main.querySelector('#retry-page')!.addEventListener('click', () => void renderPage(id));
      return;
    }
  }
  if (d && topic) {
    const graphs = [...d.diagrams, ...(topic.dependency ? [topic.dependency] : [])];
    main.innerHTML = documentPage(d, graphs, topic.navigation);
    bindGuide(main);
    const disposeLab = bindLab(main, d);
    if (disposeLab) cleanups.push(disposeLab);
    finishPage(main, id);
    main
      .querySelectorAll<HTMLButtonElement>('[data-edge]')
      .forEach((b) => (b.onclick = () => focusEvidence(b.dataset.edge!)));
    position();
    let mountDiagram: typeof import('./renderer.ts').mountDiagram;
    try {
      ({ mountDiagram } = await import('./renderer.ts'));
    } catch (error) {
      if (token !== generation) return;
      main
        .querySelectorAll('.graph-host')
        .forEach(
          (host) =>
            (host.textContent = `图引擎加载失败，请刷新重试：${error instanceof Error ? error.message : String(error)}`),
        );
      return;
    }
    if (token !== generation) return;
    for (const g of graphs) {
      const host = main.querySelector<HTMLElement>(`[data-graph="${CSS.escape(g.id)}"]`)!;
      try {
        const cleanup =
          g.viewType === 'F0'
            ? await (await import('./interactive-graph.ts')).mountDependencies(g, host, d)
            : await mountDiagram(g, host, (id) => focusEvidence(`${g.id}--${id}`));
        if (token !== generation) {
          cleanup();
          return;
        }
        cleanups.push(cleanup);
      } catch (e) {
        if (token !== generation) return;
        host.textContent = `图形未完成：${e instanceof Error ? e.message : String(e)}`;
      }
    }
  } else if (id === 'journeys' && book) {
    const j = book.journeys.find((j) => j.id === anchor || j.steps.some((s) => s.id === anchor));
    main.innerHTML = j
      ? (j.id === 'J01' ? trail(1) : '') + journeyPage(book, j)
      : journeyIndex(book);
  } else if (id === 'objects' && book)
    main.innerHTML = (!anchor ? objectGuide(objectNotes) : '') + objectsPage(book, anchor);
  else if (id === 'runs' && book) main.innerHTML = runsPage(book, summary.baselineCommit);
  else if (id === 'failures' && book) {
    main.innerHTML =
      '<h1>失败与恢复</h1><p>选择遇到的问题，先确认哪些操作已生效，再看怎样继续。</p><input id="failure-filter" aria-label="筛选失败与恢复" placeholder="查找错误、状态或源码路径"/><div id="failure-results"></div>';
    const results = main.querySelector('#failure-results')!;
    results.innerHTML = failuresPage(book);
    const filter = main.querySelector<HTMLInputElement>('#failure-filter')!;
    filter.addEventListener('input', () => {
      results.innerHTML = failuresPage(book!, filter.value);
    });
  } else if (id === 'files') {
    main.innerHTML = fileIndex(anchor);
    fileRows(anchor);
    const q = document.querySelector<HTMLInputElement>('#file-filter')!,
      c = document.querySelector<HTMLSelectElement>('#file-category')!;
    q.value = anchor;
    const update = () => fileRows(q.value, c.value);
    q.addEventListener('input', update);
    c.addEventListener('change', update);
  } else if (id === 'api') {
    main.innerHTML = publicIndex();
    apiRows(anchor, Boolean(anchor));
    document.querySelector<HTMLInputElement>('#api-filter')!.value = anchor;
    document
      .querySelector<HTMLInputElement>('#api-filter')!
      .addEventListener('input', (e) => apiRows((e.target as HTMLInputElement).value));
  } else if (id === 'impact') {
    main.innerHTML = impact();
    document
      .querySelector<HTMLInputElement>('#impact-input')!
      .addEventListener('input', (e) => impactRows((e.target as HTMLInputElement).value));
  } else if (id === 'history') main.innerHTML = historyPage();
  else if (id === 'principles') main.innerHTML = principles(designNotes);
  else if (id === 'cases') main.innerHTML = caseIndex(topicIndex);
  else if (id === 'saved') {
    main.innerHTML = '<h1>我的收藏</h1><button data-find="saved">打开收藏列表</button>';
    document.querySelector<HTMLButtonElement>('#saved-open')!.click();
  } else if (id === 'intro') main.innerHTML = trail(0) + guideMarkdown(overviewNotes);
  else if (id === 'topics') main.innerHTML = directory(topicIndex);
  else if (id === 'diagrams' && book) main.innerHTML = graphList(book);
  else main.innerHTML = home(bootstrap);
  if (!d) {
    bindGuide(main);
    finishPage(main, id);
  }
  if (token !== generation) return;
  position();
  main.dataset.ready = id;
  main.dispatchEvent(new Event('atlas:paint-path'));
  if (d && anchor && anchor === route().anchor) restorePosition(id);
}
if (new URLSearchParams(location.search).has('verify')) {
  void import('./verify.ts').then((m) => m.startVerification(app));
} else {
  bindShell();
  void renderPage(route().id);
}
