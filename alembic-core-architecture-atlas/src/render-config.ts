// 阅读与显式验证共用配置；修改配置将使旧渲染回执失效。
export const renderConfig = {
  startOnLoad: false,
  htmlLabels: false,
  securityLevel: 'strict' as const,
  theme: 'base' as const,
  fontFamily: 'system-ui, sans-serif',
  flowchart: {
    htmlLabels: false,
    curve: 'linear' as const,
    nodeSpacing: 24,
    rankSpacing: 52,
    padding: 12,
    useMaxWidth: false,
  },
  sequence: {
    useMaxWidth: false,
    actorMargin: 14,
    width: 120,
    height: 52,
    mirrorActors: false,
    showSequenceNumbers: true,
  },
  themeVariables: {
    primaryColor: '#e7f0ff',
    primaryBorderColor: '#718a99',
    primaryTextColor: '#142935',
    lineColor: '#607d8b',
    fontSize: '16px',
  },
};
