import type { BookIndex, RunRecord, CaseEvidenceLink, CaseOutcome } from '../schemas/book.ts';

export const outcomeLabels: Record<CaseOutcome, string> = {
  normal: '正常路径',
  recovered: '恢复验证',
  rejected: '拒绝验证',
  'observed-boundary': '边界观察',
  'risk-observed': '风险观察',
};
const fixtureLabels = {
  'real-io': '真实文件或数据库',
  'port-contract': '内存或注入端口',
  mixed: '真实存储与受控输入',
};
const cell = (value: unknown) =>
  String(value ?? '')
    .replaceAll('|', '\\|')
    .replaceAll('\n', ' ');
const fenced = (value: string, language = '') => {
  const fence = '`'.repeat(Math.max(3, ...[...value.matchAll(/`+/g)].map((m) => m[0].length + 1)));
  return `${fence}${language}\n${value}\n${fence}`;
};
export function caseLinksMarkdown(links: CaseEvidenceLink[] = []) {
  return links.length
    ? '\n\n相关运行证据\n\n' +
        links
          .map(
            (l) =>
              `- [${l.id} · ${cell(l.title)}](${l.href}) — ${outcomeLabels[l.outcome]}；${l.verified ? '所列断言已核验' : `本记录不支持当前结论（${l.runStatus}）`}`,
          )
          .join('\n')
    : '';
}
// Markdown与浏览器共用同一解释；测试pass和业务结论保持两个独立字段。
export function caseEvidenceMarkdown(
  run: RunRecord,
  book: BookIndex,
  convert = (href: string) => href,
): string {
  if (!run.caseEvidence?.length)
    return '\n\n本场景保留run级证据，尚未声明逐case到失败/步骤的精确映射。\n';
  const failureLink = (id: string) => book.failures.find((f) => f.id === id)?.route;
  const moduleLink = (id: string) => book.modules.find((m) => m.id === id)?.route;
  const refs = (ids: string[], resolve: (id: string) => string | undefined) =>
    ids.map((id) => (resolve(id) ? `[${id}](${convert(resolve(id)!)})` : `\`${id}\``)).join(' · ');
  return (
    '\n\n## 逐case业务结论与观察\n\n' +
    run.caseEvidence
      .map((c) => {
        const verified =
          run.status === 'passed' &&
          run.caseResults?.some((x) => x.id === c.id && x.status === 'supported') === true;
        const actual = (run.probeObservations ?? []).filter(
          (o) => o && typeof o === 'object' && o.caseId === c.id,
        );
        const sections = [
          `<a id="case-${c.id}"></a>`,
          `### ${c.id} · ${c.claim}`,
          `**${outcomeLabels[c.outcome]}** · ${verified ? '测试与所列观察相符' : `本记录不支持当前结论（${run.status}）`} · ${fixtureLabels[c.fixture]}`,
          `| 核对项 | 本次验证范围 |\n| --- | --- |\n| 前提或故障 | ${cell(c.fault)} |\n| 执行动作 | ${cell(c.action)} |\n| 测试用例 | \`${c.testFile}\` · ${cell(c.caseTitle)} |`,
          c.limitations.map((x) => '- ' + x).join('\n'),
        ];
        if (actual.length) {
          const read = (o: unknown, field: string) =>
            field
              .split('.')
              .reduce<unknown>(
                (v, k) =>
                  v && typeof v === 'object' && Object.hasOwn(v, k)
                    ? (v as Record<string, unknown>)[k]
                    : undefined,
                o,
              );
          const rows = c.observationChecks.flatMap((check) => {
            const record = actual.find((o) => o.observationId === check.observationId);
            if (!record) return [];
            const expected =
              'equals' in check
                ? JSON.stringify(check.equals)
                : check.equalsField
                  ? '等于 ' + check.equalsField
                  : check.notEqualsField
                    ? '不同于 ' + check.notEqualsField
                    : '大于 ' + check.greaterThanField;
            return [
              `| \`${cell(check.field)}\` | \`${cell(JSON.stringify(read(record, check.field)))}\` | \`${cell(expected)}\` |`,
            ];
          });
          if (rows.length)
            sections.push(
              '| 观察字段 | 实际读回 | 预期或比较条件 |\n| --- | --- | --- |\n' + rows.join('\n'),
            );
          sections.push(
            `<details><summary>展开原始观察字段</summary>\n\n${fenced(JSON.stringify(actual, null, 2), 'json')}\n\n</details>`,
          );
        }
        sections.push(`**断言摘录**\n\n${fenced(c.assertion.assertionExcerpt ?? '', 'ts')}`);
        if (c.moduleRefs.length) sections.push('相关功能　' + refs(c.moduleRefs, moduleLink));
        if (c.failureRefs.length) sections.push('失败与恢复　' + refs(c.failureRefs, failureLink));
        if (c.stepRefs.length)
          sections.push('回到旅程　' + refs(c.stepRefs, (id) => '#journeys~' + id));
        return sections.join('\n\n');
      })
      .join('\n\n')
  );
}
