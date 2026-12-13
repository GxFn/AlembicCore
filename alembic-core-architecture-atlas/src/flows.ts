import { computation } from './flow-ranking.ts';
import type { AtlasDocument, ReadingSource } from '../schemas/model.ts';
import type { FlowCase, FlowGroup } from '../schemas/flows.ts';
import { icon } from './visuals.ts';
import { escapeHtml as h } from './content.ts';
import {
  flows,
  selection,
  resolveFlow,
  evidenceFor,
  originalEdge,
  flowLink,
  proofLabels,
  split,
  type Proof,
  type FlowSelection,
} from './flow-model.ts';

const n2 = (n: number) => String(n).padStart(2, '0');
const field = (g: FlowGroup, key: string) => g.fields.find(([id]) => id === key)?.[1] ?? '判断';
const stamp = (s: FlowSelection) => [s.group, s.current, s.step, s.against, s.proof].join('.');
const tag = (d: AtlasDocument, c: FlowCase) => {
  if (c.id === 'retired' || c.id === 'short') return '教学试算 · 未执行';
  const { run, test, missing } = evidenceFor(d, c);
  return missing
    ? '回执未验证'
    : run
      ? '既有实验 · ' + run
      : test
        ? test.relation === 'direct'
          ? '局部直接断言'
          : '间接覆盖'
        : '仅源码推导';
};
function codeBox(src: ReadingSource) {
  const path = src.path + ':' + src.start + (src.end === src.start ? '' : '–' + src.end);
  return `<div class="fx-codehead"><code>${h(path).replaceAll('/', '/<wbr>')}</code><button data-copy="${h(src.path + ':' + src.start + '#' + src.symbol)}" title="复制源码定位" aria-label="复制源码定位">${icon('files', 14)}</button></div>
 <div class="fx-symbol">${h(src.symbol)}</div><pre tabindex="0">${h(src.excerpt)}</pre>`;
}
function panel(d: AtlasDocument, s: FlowSelection, g: FlowGroup, c: FlowCase, baseline: string) {
  const node = g.steps[s.step],
    src = d.readingSources![node.source ?? node.edge];
  const { test, run, boundary, observed } = evidenceFor(d, c),
    { graph, edge } = originalEdge(d, g, s.step);
  const back = 'flow=' + stamp(s);
  const toEvidence = `#${d.topicId}~e-${graph.id}--${edge.id}?${back}`;
  const toGraph = `#${d.topicId}~graph-${graph.id}?edge=${edge.id}&${back}`;
  let body = '';
  if (s.proof === 'source') {
    body = `<p class="fx-support">${src.relation ? '夹具中的调用与断言 · ' : ''}${h(node.actor)} · ${h(node.rule)}</p>${codeBox(src)}`;
  } else if (s.proof === 'test') {
    body = `<b class="fx-proof-kind">${h(c.title)} · ${tag(d, c)}${test && run ? ' · ' + (test.relation === 'direct' ? '局部直接断言' : '间接覆盖') : ''}</b>
 <p>${h(boundary)}</p>${run && observed ? `<a class="fx-run" href="#runs~case-${run}?${back}">核对 ${run} 的观察值 ${icon('northeast', 14)}</a><small>${h(observed.time?.slice(0, 10) ?? '')} · ${h(observed.digest?.slice(0, 12) ?? '')}</small>` : ''}
 ${test ? codeBox(test) : '<p class="fx-missing">未验证 · 没有这个情境的执行断言。请按源码条件核对，不能据此确认实际存储值。</p>'}`;
  } else if (s.proof === 'contract') {
    body = `<b>输入与返回</b><p>${h(g.contract)}</p><p>${h(c.remains)}</p>
 <dl>${g.fields.map(([, name, field]) => `<div><dt>${h(name)}</dt><dd><code>${h(field)}</code></dd></div>`).join('')}</dl><a href="#${d.topicId}~consumers?${back}">核对本页消费方 ↗</a>`;
  } else {
    body = `<b>${h(graph.title)}</b><p>${h(edge.id + ' · ' + edge.label)}</p>
 <p>${h(graph.nodes.find((x) => x.id === edge.from)!.label)} → ${h(graph.nodes.find((x) => x.id === edge.to)!.label)}</p>
 <p>${h(graph.description)}</p>${node.source && node.source !== node.edge ? '<p>本步源码补充了原图分支的具体操作。原图只覆盖所标关系。</p>' : ''}<a href="${toGraph}">定位业务图中的 ${h(edge.id)} ↗</a>
 <a href="${toEvidence}">核对原始依据 ↗</a>${g.id === 'proposal' ? `<p>dep-14-8 是类型导入。实际调用在 PR-02，异常捕获见 PR-04。</p><a href="#14~graph-dependencies-14?edge=dep-14-8&${back}">查看依赖图 ↗</a>` : ''}`;
  }
  return `<section class="fx-proof fx-box" id="flow-proof" tabindex="-1"><header><nav aria-label="证据页签">${Object.entries(
    proofLabels,
  )
    .map(
      ([key, title]) =>
        `<a data-proof="${key}" ${s.proof === key ? 'aria-current="true"' : ''} href="${flowLink({ ...s, proof: key as Proof })}&at=proof">${title}</a>`,
    )
    .join(
      '',
    )}</nav><small>基线 ${h(baseline.slice(0, 7))}</small></header><div class="fx-proof-body">${body}</div>
 <footer><a href="${flowLink(s)}&at=steps">↑ 返回所选步骤</a><a href="${toGraph}">${edge.id} · 原图 ↗</a></footer></section>`;
}

export function flowPage(d: AtlasDocument, hash: string, baseline: string) {
  const { state: s, group: g, a, b } = resolveFlow(d, hash);
  const diff = split(g, a, b),
    i = a.path.indexOf(s.step),
    step = g.steps[s.step];
  const left = diff.left,
    right = diff.right,
    at = left.series[i + 1];
  const where = field(g, diff.field);
  const firstA = g.steps[a.path[diff.index]],
    firstB = g.steps[b.path[diff.index]];
  const original = originalEdge(d, g, s.step);
  const back = stamp(s);
  const mode = (id: string) => flowLink(selection(g, { current: id, proof: s.proof }));
  const implicit = b.path.includes(s.step) ? s.step : undefined;
  const swapped = flowLink(
    selection(g, { current: b.id, against: a.id, step: implicit, proof: s.proof }),
  );
  const toProof = flowLink(s) + '&at=proof';
  const switcher = (current: boolean) =>
    `<label><span>${current ? '当前' : '对照'}</span><select aria-label="${current ? '当前情境' : '对照情境'}" data-choice="${current ? 'a' : 'b'}">${g.cases
      .filter((c) => current || c.id !== a.id)
      .map(
        (c) =>
          `<option value="${current ? mode(c.id) : flowLink(selection(g, { current: a.id, against: c.id, proof: s.proof }))}" ${c.id === (current ? a.id : b.id) ? 'selected' : ''}>${h(c.title)}</option>`,
      )
      .join('')}</select></label>`;
  const comparable = (key: string) =>
    ![left.final[key], right.final[key]].some((x) => /未验证|未单独验证|未观测/.test(x));
  const changed = g.fields.filter(
    ([k]) => comparable(k) && left.final[k] !== right.final[k],
  ).length;
  const status = (c: FlowCase) =>
    `<div><small>${tag(d, c)}</small><b>${h(c.final)}</b><code>${h(c.returned)}</code></div>`;
  const first = (key: string) =>
    diff.field === key ? '<small class="fx-first">首处分歧</small>' : '';
  const active = flows.find((x) => x[0] === g.id)!;
  const proof = panel(d, s, g, a, baseline);
  const recover = a.recover ? left.final : null;
  const firstStep = a.path[Math.min(diff.index, a.path.length - 1)];
  return `<div class="fx" data-first="${diff.index + 1}" data-first-field="${diff.field}" data-change-at="${diff.at + 1}" data-group="${g.id}" data-current="${a.id}" data-peer="${b.id}" data-step="${s.step}" data-proof-tab="${s.proof}">
 <nav class="fx-nav" aria-label="切换业务流程">${flows.map(([id, , label], idx) => `<a href="#flows~${id}" ${id === s.group ? 'aria-current="page"' : ''}><small>${n2(idx + 1)}</small>${label}</a>`).join('')}</nav>
 <div class="fx-mobile"><label>业务推演<select aria-label="选择业务流程" data-choice="group">${flows.map(([id, , label], idx) => `<option value="#flows~${id}" ${id === g.id ? 'selected' : ''}>${n2(idx + 1)}　${label}</option>`).join('')}</select></label>
 ${flows[flows.indexOf(active) - 1] ? `<a href="#flows~${flows[flows.indexOf(active) - 1][0]}">上一组</a>` : ''}${flows[flows.indexOf(active) + 1] ? `<a href="#flows~${flows[flows.indexOf(active) + 1][0]}">下一组</a>` : ''}</div>
 <div class="fx-head"><div><div class="fx-kicker">业务推演　/　专题 ${d.topicId} · ${h(g.label)} · ${g.cases.length} 种情境</div><h1>${h(g.question)}</h1></div>
 <div class="fx-tools"><button data-find="flows">${icon('search', 15)} 查找情境</button><button data-flow-copy>${icon('link', 15)} 复制链接</button></div></div>
 <p class="fx-subject">${h(g.subject)}</p>
 <div class="fx-choose">${switcher(true)}<a class="fx-swap" href="${swapped}" aria-label="互换当前情境与对照情境">⇄ 互换</a>${switcher(false)}<span>${diff.inputs.length === 1 ? '只改一项' : '同时改变 ' + diff.inputs.length + ' 项'} · ${diff.inputs.map((v) => h(v.label)).join('、')}</span></div>
 <div class="fx-box fx-result">
 <header><a class="fx-diverge" href="${flowLink({ ...s, step: firstStep })}&at=steps">${!firstA ? '第 ' + (diff.index + 1) + ' 步仅对照继续' : !firstB ? '第 ' + (diff.index + 1) + ' 步仅当前继续' : '第 ' + (diff.index + 1) + ' 步分歧'}</a>
 <strong>${diff.at > diff.index ? '第 ' + (diff.at + 1) + ' 步才改变' : ''}${h(where)}</strong><span>${h(firstA?.action ?? '当前已停止')} / ${h(firstB?.action ?? '对照已停止')}</span>
 <a class="fx-compare-link" href="${flowLink(s)}&at=compare">终局 ${changed} 项不同 ↓</a></header>
 <div class="fx-versus">${[a, b].map((c, k) => `<section><div class="fx-side"><strong>${k ? '对照' : '当前'} · ${h(c.title)}</strong> <span>${diff.inputs.map((v) => h((diff.inputs.length > 1 ? v.label + ' · ' : '') + (k ? v.b : v.a))).join(' / ')}</span></div>${status(c)}</section>`).join('')}</div></div>
 <section id="flow-steps" class="fx-box fx-route" tabindex="-1"><header><strong>${icon('route', 16)} ${h(a.title)}</strong><span>第 ${i + 1} / ${a.path.length} 步 · 按发生顺序</span><a href="${toProof}">查看本步证据 ↓</a></header>
 <div class="fx-track" role="group" aria-label="执行路径">${a.path
   .map((key, j) => {
     const x = g.steps[key];
     return `<a data-fx-step="${key}" href="${flowLink({ ...s, step: key })}&at=steps" ${i === j ? 'aria-current="step"' : ''}><small>${n2(j + 1)} ${j === diff.index ? '· 分歧' : j === a.path.length - 1 ? '· 结束' : ''}</small><strong>${h(x.action)}</strong></a>`;
   })
   .join('')}</div>
 <div class="fx-judgment"><div><b>${h(step.actor)}</b>　${h(step.rule)} <span>${h(step.result)}</span></div>
 <a data-to-graph href="#${d.topicId}~graph-${original.graph.id}?edge=${step.edge}&flow=${back}">${h(step.edge)} · 原图 ↗</a></div></section>
 ${computation(g, a, i)}
 <div class="fx-columns">
 <section class="fx-box fx-timeline"><header><strong>第 ${i + 1} 步后的事实</strong><span>${a.recover ? '恢复后 · 计至本例结束' : '本例未执行恢复'}</span></header>
 <div class="fx-grid fx-times" role="table" aria-label="操作前、当步后、恢复后"><div role="row"><b>核对位置</b><b>操作前</b><b>当步后</b><b>恢复后</b></div>
 ${g.fields.map(([key, label, field, before]) => `<div role="row" data-stage-field="${key}" class="${at[key] !== left.series[i][key] ? 'fx-delta' : ''}"><b title="${h(field)}">${h(label)}${at[key] !== left.series[i][key] ? '<small>本步</small>' : ''}</b><span>${h(before)}</span><span>${h(at[key])}</span><span>${h(recover?.[key] ?? '未执行')}</span></div>`).join('')}</div><p>${h(a.remains)}</p>
 <a class="fx-touch" href="${toProof}">查看本步证据 ↓</a></section>
 ${proof}</div>
 <section class="fx-box fx-compare" id="flow-compare" tabindex="-1"><header><strong>输入与最终结果</strong><span>不同项用文字标明 · 步骤切换不改变终局</span><a href="${swapped}&at=compare">⇄ 互换</a></header>
 <div class="fx-grid fx-finals" role="table" aria-label="情境逐项对照"><div role="row"><b>字段</b><b>当前 · ${h(a.title)}</b><b>对照 · ${h(b.title)}</b></div>
 ${g.axes.map((key, j) => `<div role="row"><b>${h(key)}<small>${a.inputs[j] === b.inputs[j] ? '固定' : '输入不同'}</small></b><span>${h(a.inputs[j])}</span><span>${h(b.inputs[j])}</span></div>`).join('')}
 ${g.fields.map(([key, label, field]) => `<div role="row" data-result-field="${key}" class="${key === diff.field ? 'fx-div-row' : ''}"><b>${h(label)}${first(key)}<code>${h(field)}</code></b><span>${h(left.final[key])}</span><span>${!comparable(key) ? '<small>待核对</small>' : left.final[key] !== right.final[key] ? '<small>不同</small>' : '<small>相同</small>'}${h(right.final[key])}</span></div>`).join('')}
 <div role="row"><b>返回或停止原因</b><span>${h(a.returned)}</span><span>${h(b.returned)}</span></div>
 <div role="row"><b>剩余核对</b><span>${h(a.remains)}</span><span>${h(b.remains)}</span></div></div></section>
 <footer class="fx-footer"><span>脱敏推演 · 各组独立，只读已存材料</span><a href="${flowLink(s)}&at=steps">↑ 返回步骤</a><a href="#${d.topicId}~${d.topicId === '14' ? 'details' : 'timeout'}?flow=${back}">阅读专题 ${d.topicId} ↗</a></footer></div>`;
}

export function mountFlow(
  main: HTMLElement,
  d: AtlasDocument,
  hash: string,
  baseline: string,
  copy: (value: string) => void,
) {
  const previous = main.querySelector<HTMLElement>('.fx')?.dataset;
  const oldY = window.scrollY;
  const { group: g, state: s } = resolveFlow(d, hash);
  const at = new URLSearchParams(hash.split('?')[1]).get('at');
  main.innerHTML = flowPage(d, hash, baseline);
  const fx = main.querySelector<HTMLElement>('.fx')!;
  fx.querySelectorAll<HTMLSelectElement>('[data-choice]').forEach(
    (select) =>
      (select.onchange = () => {
        location.hash = select.value;
      }),
  );
  const selected = fx.querySelector<HTMLElement>('[aria-current=step]')!;
  // 手机选择任一步都能就近直达证据，减少来回滚动。
  const mobileProof = fx.querySelector<HTMLAnchorElement>('.fx-touch')!;
  const jump = mobileProof.cloneNode(true) as HTMLAnchorElement;
  jump.classList.add('fx-near-proof');
  jump.textContent = '看证据 ↓';
  selected.after(jump);
  fx.querySelector<HTMLButtonElement>('[data-flow-copy]')!.onclick = () =>
    copy(location.href.split('#')[0] + flowLink(s));
  fx.querySelector<HTMLElement>('.fx-track')!.onkeydown = (e) => {
    if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const nav = [...fx.querySelectorAll<HTMLAnchorElement>('[data-fx-step]')];
    const next =
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? nav.length - 1
          : nav.indexOf(selected as HTMLAnchorElement) +
            (['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : -1);
    if (nav[next]) nav[next].click();
  };
  const section =
    at === 'compare' ? 'compare' : at === 'proof' ? 'proof' : at === 'steps' ? 'steps' : '';
  if (section) {
    const target = fx.querySelector<HTMLElement>('#flow-' + section)!;
    const focus =
      section === 'steps'
        ? selected
        : section === 'proof'
          ? fx.querySelector<HTMLElement>('[data-proof][aria-current]')!
          : target;
    focus.focus({ preventScroll: true });
    if (previous?.group === g.id && section === 'steps' && previous.current === s.current)
      window.scrollTo(0, oldY);
    const rect = target.getBoundingClientRect();
    if (!previous || section !== 'steps' || rect.top < 64 || rect.top > window.innerHeight * 0.65)
      target.scrollIntoView({ block: 'start' });
    const activeBox = focus.getBoundingClientRect();
    if (section === 'steps' && (activeBox.top < 68 || activeBox.bottom > window.innerHeight - 48))
      focus.scrollIntoView({ block: 'center' });
  } else {
    window.scrollTo(0, 0);
    if (previous?.group === s.group)
      fx.querySelector<HTMLElement>('[data-choice=a]')?.focus({ preventScroll: true });
  }
  main.dataset.contentReady = 'flows';
  main.dataset.ready = 'flows';
  document.title = g.label + ' · 业务推演 · AlembicCore';
}
