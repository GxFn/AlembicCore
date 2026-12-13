import type { AtlasDocument, ReadingBranch, ReadingSource } from '../schemas/model.ts';
import { escapeHtml as h } from './content.ts';
import { icon } from './visuals.ts';

// 五条独立的观察路径。页签只切换阅读对象，不构造跨仓调用或依赖边。
export const stops = [
  ['10', '写到哪里', '文件与数据库'],
  ['11', '谁能搜到', '检索投影'],
  ['13', '规则生效吗', 'Guard 消费'],
  ['14', '提案改了什么', '单条维护'],
  ['15', '何时公开', '严格生产'],
] as const;
export const stopLink = (id: string) => '#' + id + '~' + (id === '14' ? 'details' : 'timeout');
export const query = () => new URLSearchParams(location.hash.split('?')[1] ?? '');
export const sceneLink = (topic: string, scene: string, step?: string) =>
  stopLink(topic) +
  '?scene=' +
  encodeURIComponent(scene) +
  (step ? '&step=' + encodeURIComponent(step) : '');
function codeRef(x: ReadingSource) {
  const ref = x.path + ':' + x.start + (x.end > x.start ? '-' + x.end : '');
  return `<div class="trace-file"><code>${h(ref)}</code><button data-copy="${h(ref + '#' + x.symbol)}">复制定位</button></div><b class="trace-symbol">${h(x.symbol)}</b><pre>${h(x.excerpt)}</pre>`;
}
export function readingBoard(d: AtlasDocument) {
  const lab = d.readingLab;
  if (!lab) return '';
  return `<section id="timeout" class="timeout" aria-label="5 秒超时约定">
 <nav class="trace-stops" aria-label="按问题阅读">${stops.map(([id, label, desc]) => `<a href="${stopLink(id)}" ${id === d.topicId ? 'aria-current="page"' : ''} title="${desc}"><span>${id}</span>${label}</a>`).join('')}</nav>
 <div class="trace-flow-links">${(d.businessFlows?.groups ?? []).map((g) => `<a href="#flows~${g.id}">${icon('route', 15)} 业务推演 · ${h(g.label)} ↗</a>`).join('')}</div><div class="trace-heading"><div class="trace-kicker">${icon('branch', 15)} 5 秒超时约定 <span>教学示例 · 各页独立核验</span></div>
 <h2 id="trace-question">${h(lab.title)}</h2><p>${h(lab.record)}</p></div>
 <div class="trace-panel">
 <div class="trace-options" role="group" aria-label="选择条件">${lab.routes.map((r) => `<button data-scene="${r.id}">${h(r.title)}</button>`).join('')}</div>
 <div class="trace-live" aria-live="polite"></div>
 </div>
 <details class="trace-contract"><summary>${icon('plug', 15)} 接口与验证范围</summary><p>${h(lab.contract)}</p>
 <p>各页展示不同输入下的判断。页面只读已保存的快照，切换条件不会写文件、调用宿主或执行测试。</p>
 <a href="#${d.topicId}~consumers">查本页宿主接入</a> · <a href="#api">查包的公开入口</a> · <a href="#journeys">查看五条旅程</a></details>
 <div id="timeout-proof"></div></section>`;
}
// 与 V12-A 相同的两条通道。只做示意算术，不读取或重排任何产品数据。
export function scoreRows(weight: number) {
  return [
    ['a', 1, 2],
    ['b', 2, 1],
  ]
    .map(([id, dense, sparse]) => ({
      id,
      dense,
      sparse,
      score: weight / (60 + Number(dense)) + (1 - weight) / (60 + Number(sparse)),
    }))
    .sort((a, b) => b.score - a.score || String(a.id).localeCompare(String(b.id)));
}
function scores(alpha: number) {
  return `<div class="trace-formula"><span>${alpha === 0.5 ? 'V12-A 的两路等权算例' : '同一组名次的教学试算'} · k = 60</span>${scoreRows(
    alpha,
  )
    .map(
      (x) =>
        `<code>${x.id}　${alpha} / ${60 + Number(x.dense)} + ${+(1 - alpha).toFixed(2)} / ${60 + Number(x.sparse)} = ${x.score.toFixed(6)}</code>`,
    )
    .join(
      '',
    )}<span>${alpha === 0.5 ? '同分时按 ID 排序。' : '只调权重，未重新运行检索。'}</span></div>`;
}
const badge = (x?: ReadingSource) =>
  x?.relation === 'direct' ? '直接断言' : x?.relation === 'indirect' ? '间接证据' : '仅源码';
const currentRef = (d: AtlasDocument, id: string) =>
  d.diagrams.find((g) => g.edges.some((e) => e.id === id));
function inspection(d: AtlasDocument, r: ReadingBranch, index: number) {
  const refs = d.readingSources!;
  const key = r.path[index][0],
    src = refs[key],
    test = refs['assert-' + r.assertion];
  const gid = currentRef(d, key)?.id;
  const via = `?via=${d.topicId}.${r.id}.${key}`;
  const observed = r.run && d.observedCases?.[r.run];
  const run = r.run
    ? observed
      ? `<a class="trace-run" href="#runs~case-${r.run}${via}">${r.run} · 读实验回执 ${icon('northeast', 13)}</a><small>${h(observed.time?.slice(0, 10) ?? '')} · 输入摘要 ${h(observed.digest?.slice(0, 12) ?? '')}</small>`
      : '<small>该次运行未核验，不能支持当前结论。</small>'
    : '';
  return `<div class="trace-read"><div class="trace-read-head"><strong>${icon('terminal', 16)} 路径第 ${index + 1} 步 · ${h(r.path[index][1])}</strong><a href="${sceneLink(d.topicId, r.id, key)}">返回所选路径 ↑</a></div>
 ${codeRef(src)}
 <div class="trace-links">${gid ? `<a href="#${d.topicId}~e-${gid}--${key}${via}">查 ${key} 业务依据</a>` : ''}
 <a href="#${d.topicId}~graph-dependencies-${d.topicId}${via}${d.topicId === '14' ? '&edge=dep-14-8' : ''}">${d.topicId === '14' ? '定位 dep-14-8' : '文件依赖图'}</a><a href="#${d.topicId}~code-walk${via}">沿源码核对</a></div>
 <div class="trace-test" id="timeout-assertion"><div class="trace-read-head"><strong>${icon('test', 16)} 本条件的验证范围</strong><span>${badge(test)}</span></div>
 <p>${h(r.boundary)}</p>${test ? codeRef(test) : '<p class="trace-warning">缺少这个故障条件下的逐项断言，结果按源码分支推演。</p>'}
 <div class="trace-links">${run}<a href="${sceneLink(d.topicId, r.id, key)}">返回所选路径 ↑</a></div></div></div>`;
}
function readback(d: AtlasDocument, r: ReadingBranch) {
  const lab = d.readingLab!;
  const before = r.before;
  return `<div class="trace-rows" role="table" aria-label="前后状态与回读位置"><div role="row" class="trace-column"><span role="columnheader">核对对象</span><span role="columnheader">此前 / 输入</span><span role="columnheader">当前结果</span><span role="columnheader">回读位置</span></div>
 ${lab.rows.map(([name, initial, where], i) => `<div role="row"><strong role="cell">${h(name)}</strong><span role="cell">${h(before?.[i] ?? initial)}</span><b role="cell">${h(r.values[i])}</b><code role="cell">${h(where)}</code></div>`).join('')}</div>`;
}
export function renderBranch(d: AtlasDocument, r: ReadingBranch, index: number) {
  const test = d.readingSources!['assert-' + r.assertion];
  const path = r.path;
  const via = `?scene=${r.id}&step=${path[index][0]}`;
  const run = r.run && d.observedCases?.[r.run] ? r.run : '';
  const group = d.businessFlows?.groups.find((group) => group.cases.some((c) => c.route === r.id));
  const scenario = group?.cases.find((c) => c.route === r.id);
  return `<div class="trace-conclusion"><b>${h(r.answer)}</b><span>${run ? run + ' · ' : ''}${badge(test)}</span></div>
 <div class="trace-path" aria-label="当前条件的执行路径" role="group">${path.map(([k, title], i) => `<button data-hop="${k}" aria-pressed="${index === i}"><small>${(i + 1).toString().padStart(2, '0')}</small><strong>${h(title)}</strong></button>`).join('')}</div>
 <div class="trace-caption">${scenario && group ? `<a href="#flows~${group.id}/${scenario.id}">推演此条件 ↗</a>` : ''}<span>箭头表示本分支的处理顺序，点步骤查实现</span><a href="#${d.topicId}~timeout-proof${via}">查看实现 ↓</a><a href="#${d.topicId}~timeout-assertion${via}">${test ? '查看断言' : '查看证据边界'} ↓</a></div>
 ${readback(d, r)}
 ${r.id === 'rank' ? `<div class="trace-rrf"><label>向量权重 α <select aria-label="调整向量权重"><option value="0.5">0.5 · 等权</option><option value="0.25">0.25 · 偏关键词</option><option value="0.75">0.75 · 偏向量</option></select></label><div data-scores>${scores(0.5)}</div></div>` : ''}
 <div class="trace-next"><p><b>最后确认到哪</b>${h(r.stop)}</p><p><b>接下来核对</b>${h(r.check)}</p></div>
 ${d.topicId === '14' ? `<div class="trace-chain"><a href="#14~graph-dependencies-14?edge=dep-14-8&via=14.${r.id}.${path[index][0]}">dep-14-8 · 类型声明 L35</a><a href="#14~e-proposal-update-and-failure--PR-02?via=14.${r.id}.${path[index][0]}">PR-02 · 实例调用 L770</a><a href="#14~timeout-assertion${via}">${run ? 'V11-C · 拒写断言' : '当前条件的证据边界'}</a></div>` : ''}`;
}
export function bindLab(main: HTMLElement, d: AtlasDocument) {
  const board = main.querySelector<HTMLElement>('.timeout'),
    lab = d.readingLab;
  if (!board || !lab) return;
  const live = board.querySelector<HTMLElement>('.trace-live')!,
    proof = board.querySelector<HTMLElement>('#timeout-proof')!;
  let last = '';
  function show(scene?: string | null, step?: string | null) {
    const r = lab!.routes.find((x) => x.id === scene) ?? lab!.routes[0];
    const i = r.path.findIndex(([key]) => key === step),
      index = i < 0 ? (r.id === 'refs' ? 2 : r.path.length - 1) : i;
    const selected = r.path[index][0],
      key = r.id + '/' + selected;
    if (key === last) return;
    last = key;
    for (const b of board!.querySelectorAll<HTMLButtonElement>('[data-scene]'))
      b.setAttribute('aria-pressed', String(b.dataset.scene === r.id));
    live.innerHTML = renderBranch(d, r, index);
    proof.innerHTML = inspection(d, r, index);
    highlight(r);
    if (r.compare) {
      const target = main.querySelector<HTMLButtonElement>(`.compare [data-ref="${r.compare}"]`);
      if (target && target.getAttribute('aria-pressed') !== 'true') target.click();
    }
  }
  function highlight(r: ReadingBranch) {
    for (const rel of main.querySelectorAll<HTMLElement>('.trace-branch'))
      rel.classList.remove('trace-branch');
    // 从推演回原图时沿用同页分支引用，避免页面的初始情境点亮另一条路径。
    const [flowId, caseId] = (query().get('flow') ?? '').split('.');
    const flow = d.businessFlows?.groups.find((g) => g.id === flowId);
    const selected = flow?.cases.find((c) => c.id === caseId);
    const edges =
      flow && selected ? selected.path.map((k) => flow.steps[k].edge) : r.path.map(([key]) => key);
    for (const edge of new Set(edges)) {
      const parent = currentRef(d, edge);
      if (parent)
        main
          .querySelectorAll(`[data-rel="${parent.id}--${edge}"]`)
          .forEach((el) => el.classList.add('trace-branch'));
    }
  }
  function repaint() {
    const active = lab!.routes.find((r) => r.id === last.split('/')[0]);
    if (active) highlight(active);
  }
  function restore() {
    const q = query(),
      from = q.get('via')?.split('.');
    const [group, id, key] = (q.get('flow') ?? '').split('.');
    const mapped = d.businessFlows?.groups
      .find((x) => x.id === group)
      ?.cases.find((c) => c.id === id);
    const scene = mapped?.route ?? (from?.[0] === d.topicId ? from[1] : q.get('scene'));
    if (scene || !last) show(scene, key ?? from?.[2] ?? q.get('step'));
    repaint();
    const alpha = q.get('alpha');
    updateScore(alpha && ['0.25', '0.5', '0.75'].includes(alpha) ? alpha : '0.5');
  }
  // 试算权重不改写受控实验。标题、排名、回跳链接和公式必须一起更新。
  function updateScore(value: string) {
    const select = live.querySelector<HTMLSelectElement>('.trace-rrf select');
    const rank = lab!.routes.find((r) => r.id === 'rank');
    if (!select || !rank) return;
    select.value = value;
    const weight = Number(value),
      example = weight === 0.5;
    const rows = scoreRows(weight);
    live.querySelector('[data-scores]')!.innerHTML = scores(weight);
    live.querySelector('.trace-conclusion b')!.textContent = example
      ? rank.answer
      : `向量权重 ${value} 时，${rows[0].id} 排在 ${rows[1].id} 之前。`;
    live.querySelector('.trace-conclusion span')!.textContent =
      example && d.observedCases?.['V12-A'] ? 'V12-A · 间接证据' : '教学试算 · 未运行';
    live.querySelector('.trace-rows div:last-child b')!.textContent =
      rows.map((row) => row.id).join(' → ') + ' · 各一次';
    for (const link of board!.querySelectorAll<HTMLAnchorElement>('.trace-live a,.trace-read a')) {
      const [address, params] = link.hash.split('?');
      if (!params) continue;
      const q = new URLSearchParams(params);
      if (example) q.delete('alpha');
      else q.set('alpha', value);
      link.href = address + '?' + q;
    }
  }
  board.addEventListener('click', (ev) => {
    const b = (ev.target as Element).closest<HTMLButtonElement>('[data-scene],[data-hop]');
    if (!b) return;
    const scene = b.dataset.scene ?? last.split('/')[0],
      step = b.dataset.hop;
    const alpha = board.querySelector<HTMLSelectElement>('.trace-rrf select')?.value ?? '0.5';
    show(scene, step);
    if (scene === 'rank') updateScore(alpha);
    const anchor =
      sceneLink(d.topicId, scene, last.split('/')[1]) +
      (scene === 'rank' && alpha !== '0.5' ? '&alpha=' + alpha : '');
    history.replaceState(null, '', anchor);
    if (step) location.hash = anchor.replace(/~(?:details|timeout)\?/, '~timeout-proof?');
  });
  board.addEventListener('change', (e) => {
    if (e.target instanceof HTMLSelectElement) {
      const v = e.target.value;
      updateScore(v);
      history.replaceState(
        null,
        '',
        sceneLink(d.topicId, last.split('/')[0], last.split('/')[1]) + '&alpha=' + v,
      );
    }
  });
  main.addEventListener('atlas:location', restore);
  main.addEventListener('atlas:paint-path', repaint);
  restore();
  return () => {
    main.removeEventListener('atlas:location', restore);
    main.removeEventListener('atlas:paint-path', repaint);
  };
}
export function returnToScene(main: HTMLElement, anchor: string) {
  main.querySelector('.trace-back')?.remove();
  const via = query().get('via')?.split('.');
  if (
    !via ||
    via.length !== 3 ||
    !stops.some(([id]) => id === via[0]) ||
    !via.slice(1).every((v) => /^[a-zA-Z0-9-]+$/.test(v))
  )
    return;
  const target = document.getElementById(anchor);
  if (!target) return;
  const link = document.createElement('a');
  link.className = 'trace-back';
  const alpha = query().get('alpha');
  link.href =
    sceneLink(via[0], via[1], via[2]) +
    (alpha && ['0.25', '0.75'].includes(alpha) ? '&alpha=' + alpha : '');
  link.textContent = '← 回到超时约定 · 保留所选条件';
  if (target.tagName === 'A') target.after(link);
  else target.prepend(link);
}
