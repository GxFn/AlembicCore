import { deepContentMarkdown } from '../src/deep-content.ts';
import { mermaidSource, dependencyGraph } from '../src/graph-model.ts';
export const generatedStart = '<!-- atlas:generated:start -->';
export function graphMarkdown(doc, imports, navigation) {
  const dep = dependencyGraph(doc.topicId, doc.dependencySelection, imports, doc.dependencyNotes);
  const graphs = [...doc.diagrams, ...(dep ? [dep] : [])];
  const cell = (x) =>
    String(x ?? '')
      .replaceAll('|', '\\|')
      .replaceAll('\n', ' ');
  return (
    '\n' +
    generatedStart +
    (doc.compare ?? [])
      .map(
        (c) =>
          '\n\n<a id="' +
          c.id +
          '"></a>\n\n## 情境对照 · ' +
          c.title +
          '\n\n| 条件 | 结果 | 如何理解 | 依据 |\n| --- | --- | --- | --- |\n' +
          c.choices
            .map(
              (v) =>
                '| ' +
                cell(v.when) +
                ' | ' +
                cell(v.result) +
                ' | ' +
                cell(v.why) +
                ' | [' +
                v.edge.split('/')[1] +
                '](#e-' +
                v.edge.replace('/', '--') +
                ') |',
            )
            .join('\n'),
      )
      .join('') +
    (doc.businessFlows?.groups ?? [])
      .map(
        (g) =>
          '\n\n## 业务推演 · ' +
          g.question +
          '\n\n' +
          g.subject +
          '\n\n' +
          g.contract +
          '\n\n| 情境 | 改变的输入 | 步骤与原图 | 结束时可确认 | 还需核对 |\n| --- | --- | --- | --- | --- |\n' +
          g.cases
            .map((c) => {
              const linked = c.path
                .map((id) => {
                  const step = g.steps[id];
                  const diagram = doc.diagrams.find((graph) =>
                    graph.edges.some((e) => e.id === step.edge),
                  );
                  if (!diagram) throw Error('unknown flow anchor: ' + g.id + '/' + id);
                  return '[' + cell(step.action) + '](#e-' + diagram.id + '--' + step.edge + ')';
                })
                .join(' → ');
              return (
                '| ' +
                [
                  cell(c.title),
                  cell(c.inputs.map((v, i) => g.axes[i] + ' · ' + v).join('，')),
                  linked,
                  cell(c.final + ' ' + c.returned),
                  cell(c.remains),
                ].join(' | ') +
                ' |'
              );
            })
            .join('\n'),
      )
      .join('') +
    (doc.readingLab
      ? '\n\n## 5 秒超时约定 · ' +
        doc.readingLab.title +
        '\n\n' +
        doc.readingLab.record +
        '\n\n' +
        doc.readingLab.contract +
        '\n\n' +
        doc.readingLab.routes
          .map(
            (r) =>
              '### ' +
              r.title +
              '\n\n' +
              r.answer +
              '\n\n' +
              r.path
                .map(([id, title]) => {
                  const graph = doc.diagrams.find((g) => g.edges.some((e) => e.id === id));
                  if (graph) return '[' + title + '](#e-' + graph.id + '--' + id + ')';
                  const c = doc.readingLab.citations[id];
                  return title + ' (`' + c.path + ':' + c.start + '-' + c.end + '`)';
                })
                .join(' → ') +
              '\n\n| 核对对象 | 此前或输入 | 当前结果 | 回读位置 |\n| --- | --- | --- | --- |\n' +
              doc.readingLab.rows
                .map(
                  ([who, before, where], i) =>
                    '| ' +
                    [who, r.before?.[i] ?? before, r.values[i], where].map(cell).join(' | ') +
                    ' |',
                )
                .join('\n') +
              '\n\n' +
              r.stop +
              ' ' +
              r.check +
              '\n\n' +
              r.boundary +
              (r.run ? ' [' + r.run + '](../../evidence/README.md#case-' + r.run + ')' : ''),
          )
          .join('\n\n')
      : '') +
    deepContentMarkdown(doc, 'modules', navigation) +
    '\n\n## 生成的图与逐边依据\n\n此区域由同页结构化图模型生成；请修改 frontmatter，再显式运行 `npm run inventory:write`，不要单独修改表格或 Mermaid。\n\n' +
    graphs
      .map(
        (g) =>
          `<a id="graph-${g.id}"></a>\n\n### ${g.title}\n\n图 ID：\`${g.id}\` · ${g.viewType} · ${g.description}\n\n${
            g.viewType === 'F0' && doc.dependencyGuide
              ? [
                  '**' + doc.dependencyGuide.title + '**',
                  doc.dependencyGuide.lead,
                  doc.dependencyGuide.authority,
                  doc.dependencyGuide.failure,
                  doc.dependencyGuide.proof
                    .map((id) => '[' + id.split('/')[1] + '](#e-' + id.replace('/', '--') + ')')
                    .join(' · '),
                ].join('\n\n') + '\n\n'
              : ''
          }\`\`\`mermaid\n${mermaidSource(g)}\n\`\`\`\n\n| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |\n| --- | --- | --- | --- | --- | --- |\n` +
          g.edges
            .map(
              (e) =>
                `| <a id="e-${g.id}--${e.id}"></a>${cell(e.id)} | ${cell(e.label)} | \`${cell(e.source.path)}${e.dependency ? ':' + e.dependency.line + ' → ' + cell(e.to) : '#' + cell(e.source.symbol)}\` | ${e.test.relation} | ${cell(e.test.caseTitle ?? e.test.reason)} | ${(navigation?.backlinks[`${g.id}/${e.id}`] ?? []).map((b) => `[${cell(b.title)}](${b.route})`).join(' · ')} |`,
            )
            .join('\n'),
      )
      .join('\n\n') +
    (dep?.edges.some((e) => e.explanation)
      ? '\n\n### 导入与业务判断\n\n' +
        dep.edges
          .filter((e) => e.explanation)
          .map(
            (e) =>
              '**' +
              e.explanation.title +
              '**　' +
              e.explanation.text +
              ' [导入位置](#e-' +
              dep.id +
              '--' +
              e.id +
              ') · [业务分支](#e-' +
              e.explanation.edge.replace('/', '--') +
              ')',
          )
          .join('\n\n')
      : '') +
    deepContentMarkdown(doc, 'failures', navigation) +
    '\n\n<!-- atlas:generated:end -->\n'
  );
}
export function fileIndexMarkdown(files) {
  return (
    '# 文件库存\n\n由 `inventory:write` 从当前 Git 库存与既有阅读记录生成；不是本轮产品执行回执。原始 full/partial/asset 语义不升级。\n\n' +
    `总计 ${files.length} 项。\n\n| 路径 | 类别 | 主专题 | 原阅读 | 来源状态 |\n| --- | --- | --- | --- | --- |\n` +
    files
      .map(
        (f) =>
          `| \`${f.path}\` | ${f.category} | ${f.topicId ?? '支持材料'} | ${f.readLevel} | ${f.reviewStatus} |`,
      )
      .join('\n') +
    '\n'
  );
}
export function registerMarkdown(graphs) {
  return (
    '# 图谱登记\n\n由同页正典与静态导入选择集生成。所有 F0 都是明确选择集，不声称展示完整仓库图。\n\n| 图 ID | 问题视图 | 专题 | 节点 / 边 |\n| --- | --- | --- | --- |\n' +
    graphs
      .map(
        (g) =>
          `| \`${g.id}\` | ${g.viewType}：${g.title} | [${g.topicId}](${g.document.replace(/^maps\//, '')}) | ${g.nodes.length} / ${g.edges.length} |`,
      )
      .join('\n') +
    '\n'
  );
}
