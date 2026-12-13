import type { FlowGroup, FlowCase } from '../schemas/flows.ts';
import { escapeHtml as h } from './content.ts';

// 只对图谱给出的封闭候选集做手算。保留首个排除原因，把每路重编号放在当前行过滤之后。
export function rankingTrace(g: FlowGroup, c: FlowCase) {
  const { dense, sparse, alpha, k, records } = g.ranking!;
  const current = new Map(Object.entries(records));
  current.set('a', c.lifecycle!);
  const ids = [...new Set([...dense, ...sparse])];
  const reason = (id: string) =>
    !current.has(id) ? '缺少当前记录' : current.get(id) === 'deprecated' ? '已弃用' : '';
  const renumber = (lane: string[]) => [...new Set(lane)].filter((id) => !reason(id));
  const vector = renumber(dense),
    keyword = renumber(sparse);
  const result = ids.map((id) => {
    const d = vector.indexOf(id) + 1,
      s = keyword.indexOf(id) + 1;
    const score = (d ? alpha / (k + d) : 0) + (s ? (1 - alpha) / (k + s) : 0);
    return {
      id,
      raw: [dense, sparse].map((l) => l.flatMap((x, i) => (x === id ? [i + 1] : []))),
      state: current.get(id),
      d,
      s,
      score,
      reason: reason(id),
    };
  });
  const kept = result
    .filter((row) => !row.reason)
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  return {
    result,
    kept,
    changes: {
      $rank: kept.map((x) => x.id + ' ' + x.d + '/' + x.s).join('，'),
      $score: kept.map((x) => x.id + ' ' + x.score.toFixed(6)).join('，'),
      $order: kept.map((x) => x.id).join(' → '),
    } as Record<string, string>,
  };
}
export function computation(g: FlowGroup, c: FlowCase, index: number) {
  if (g.id === 'window') {
    const windows = c.path
      .slice(0, index + 1)
      .map((id) => g.steps[id].changes.window)
      .filter(Boolean);
    return `<section class="fx-box fx-compute"><header><strong>每轮从头取候选</strong><span>预算 ${c.budget} · K = 1</span></header>
 <div class="fx-rounds">${windows.map((w, i) => `<div><span>第 ${i + 1} 轮</span><div class="fx-blocks">${Array.from({ length: Number(w) }, (_, j) => `<i class="${j < Number(windows[i - 1] ?? 0) ? 'fx-repeat' : ''}">${j + 1}</i>`).join('')}</div><b>取前 ${w} 项</b></div>`).join('')}</div>
 <p>初始取 min(预算, max(1, 4 × K))，每次扩到 min(预算, 上轮 × 2)。浅色块是重复读取的前缀，只计最后一轮。${c.id === 'read-error' ? '读取抛错时诊断被重置，不推断孤立 ID 数。' : '此例没有一条当前记录，首名始终不稳定。'}</p></section>`;
  }
  if (!g.ranking) return '';
  const { result, kept } = rankingTrace(g, c);
  const { dense, sparse, alpha, k } = g.ranking;
  const stage = c.path[index];
  const reached = (step: string) => index >= c.path.indexOf(step);
  const showRank = reached('RANK-06'),
    showScore = reached('RANK-07');
  const filter = index >= 3;
  return `<section class="fx-box fx-compute"><header><strong>逐项复算 · ${h(g.steps[stage].action)}</strong><span>${c.run || c.route === 'rank' ? '按 V12-A 输入手算' : '教学反事实 · 没有实验回执'} · α = ${alpha}，k = ${k}</span></header>
 <p>向量　${h(dense.join(' → '))}　　关键词　${h(sparse.join(' → '))}。同一 ID 在每路只保留最早名次，原始命中位置从 1 开始。</p>
 <div class="fx-grid fx-ranks" role="table" aria-label="候选排名复算"><div role="row"><b>条目</b><b>原位 · 向量 / 关键词</b><b>当前记录</b><b>重排 · 向量 / 关键词</b><b>加权贡献或首个排除条件</b></div>
 ${result
   .map(
     (
       x,
     ) => `<div role="row" data-candidate="${h(x.id)}"><b>${h(x.id)}</b><span>${x.raw[0].join('、') || '—'} / ${index ? x.raw[1].join('、') || '—' : '待读取'}</span>
 <span>${reached('RANK-03') ? h(x.state ?? '无此 ID') : '未回读'}</span>
 <span>${filter && x.reason ? '不入选' : showRank ? x.d + ' / ' + x.s : '未重排'}</span>
 <span>${filter && x.reason ? '排除 · ' + x.reason : showScore ? `<code>${alpha} / ${k + x.d} + ${1 - alpha} / ${k + x.s} = ${x.score.toFixed(6)}</code>${reached('RANK-08') ? ' · 第 ' + (kept.indexOf(x) + 1) + ' 名' : ''}` : filter ? '保留 · 未计分' : '尚未筛选'}</span></div>`,
   )
   .join('')}</div>
 <p>每项贡献 = α / (k + 向量名次) + (1 − α) / (k + 关键词名次)。无命中的通道贡献为零。排序使用未舍入值。${showScore ? '' : '选择“按名次融合”查看两路贡献。'}</p></section>`;
}
