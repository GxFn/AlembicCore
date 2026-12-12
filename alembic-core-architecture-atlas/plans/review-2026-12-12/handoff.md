# AlembicCore Atlas 0.4 交付说明

产品基线 `84fa5b4`，图谱与阅读器提交 `71f2011`。变更限定在 `alembic-core-architecture-atlas/`。未改 Core 实现、根包、产品依赖、测试、外层仓库或发布快照，未同步 FigJam，未推送。

[计划](plan.md) · [逐页台账](ledger.md) · [346 条业务关系与断言定位](validation-provenance.md) · [运行证据](../../evidence/README.md) · [图表回执](../../data/render-receipt.json) · [阅读回执](../../data/reader-receipt.json)

## 读者入口

在本目录运行 `npm ci` 和 `npm run dev`。打开命令输出的本机地址，按以下顺序阅读。静态构建使用 `npm run build`、`npm run preview`。

| 入口 | 能回答的问题 |
| --- | --- |
| [项目总览](../../maps/00-project-overview.md) | 宿主和共享内核如何分工，哪些代码目录负责这些能力 |
| [业务主线](../../journeys/j01.md) | “网络请求设置超时”从候选到可检索记录，各步骤究竟确认了什么 |
| [核心对象](../../maps/00-core-objects.md) | 条目、索引代际、冻结输入与评审凭据怎样关联 |
| [设计取舍](../../maps/00-design-principles.md) | 写入分歧、过期引用、重试和规则缺席时怎样判断结果 |

新增三份入门稿，升级五份旅程及全部 17 个专题，未删除专题或变更既有稳定 ID。情境写在各专题 frontmatter，交接说明写在各旅程步骤。图、Markdown 对照表和搜索入口共用这些内容。业务图由 57 张增至 58 张，其中 55 张流程图、2 张时序图、1 张六态图。加上 17 张静态依赖图，共 75 张。9 个核心对象、121 个功能单元和 124 个失败情形保留原有证据与导航。

## 本次如何校准

与 `3530291` 对比，`src/`、`test/`、`scripts/`、`resources/` 均无文件字节变化。当前库存 944 项，新增 `.nvmrc`，移除旧工作区设置，另有 9 项修改。17 个专题中，前 16 页的上下文摘要已变，第 17 页另将根包清单作为源码输入。按专题重读相关分支、测试和调用方并核对新解释，沿用未变的原关系证据。没有重新逐字审阅全部库存。结构检查对图边、声明、源码片段、断言与消费者片段做静态复验。

- 根包和工具链由 Node 22 经 24 升到 26。Core 要求 Node.js ≥ 26.13.1。对照 CI、release、根包、`config/space-allowed-edges.json` 后，只更新 Atlas 的产品隔离快照中 `engines.node` 和 `devDependencies.@types/node` 两处值。根包和 tsconfig 与快照完整比对一致。
- 26 个外层引用来自 15 份文件。各页共列出 77 个不同的测试或辅助路径。346 条业务关系中直接断言 156 条、间接断言 120 条、未绑定静态断言 70 条。后者含动态生成标题的生命周期用例，另有 Atlas 自测逐项比较 14 对转换方向。
- 原工作区的 8 份固定来源与 3 份追加审阅原件均缺失。只有在原材料全部缺席时才读取 `637e77b` 中固定的历史投影，核对旧清单和追加索引。934 条记录仅供历史参考，9 条字节变化，1 条新文件。没有把未取得的原件、过去的产品测试或旧 FigJam 当成本次通过证据。
- 九个运行场景在 Node 26.13.1 下显式重跑。每轮的原始报告、控制台、探针观察和执行回执暂存在 `.build/local-runs/`，不提交。新回执单独标记本机来源，按原校验逻辑核对材料、环境、来源、用例与哈希。清除该目录或切换机器后须重新运行。本次图谱工作未另跑根包脚本。

## 验收

| 命令或操作 | 退出码 | 结果 |
| --- | --- | --- |
| `npm ci --no-fund --no-audit` | 0 | 使用 Node 24.22.3 按锁文件安装 145 个包，后续验证用 Node 26.13.1 |
| 初始 `npm run check:structure` | 1 | 旧原始报告缺失，6 处证据投影不一致 |
| 初始 `npm run check:current`、`npm run check:evidence`、`npm run check:isolation` | 各 1 | 分别缺旧审阅台账、缺 9 个运行场景材料、开发依赖基线变化 |
| `npm run evidence:run -- all --local` | 0 | V01–V09 共 62 个用例，8 条探针观察。签发使用最后一次完整运行 |
| `npm run inventory:write`、`npm run inventory:check` | 各 0 | 944 项库存，665 项唯一主归属，68 个 exports 规则 |
| `npm run check:structure`、`npm run check:current` | 各 0 | 17 个专题来源匹配，结构无错误 |
| `npm run check:provenance` | **1** | 11 份旧原件均为 `original-unavailable`。此项单独执行，未纳入成功计数 |
| `npm run test`、`npm run format:check`、`npm run typecheck`、`npm run typecheck:probes` | 各 0 | 62 个 Atlas 自测通过，格式与两套类型检查通过 |
| `npm run check:evidence` | 0 | 9 份本机材料重新核验通过 |
| `npm run render:verify` | 本地服务 | 在浏览器点击实际渲染，75/75 张通过，已保存新回执 |
| `npm run check:render`、`npm run check:reader`、`npm run check:isolation` | 各 0 | 渲染身份、交互身份与产品隔离检查通过 |
| `npm run build`、`npm run check:build`、`npm run check:portable` | 各 0 | 独立副本无需产品源码、台账、消费者，复用安装依赖。首屏图引擎未静态加载 |
| `npm run check` | 0 | Atlas 组合检查通过，仍有延迟加载分块超过 500 kB 的警告 |
| `git diff --check`、`git diff --cached --check` | 各 0 | 无空白问题 |

## 浏览器与验证边界

桌面和手机分别打开全部 17 页，没有发现页面级横向溢出。桌面实际切换 19 组情境的 53 个选项，检查对应图、证据目标和结论。逐个操作 5 条旅程的 36 步，检查讲解与原文链接。知识页流程区在原视口距页首约 6,259 像素，新版在 1440 宽视口约 991 像素，首屏同时提供“看图”入口。两次视口宽度不同，仅用于描述阅读顺序的变化。

浏览器覆盖 1440×900、1024×768 和 390×844。检查节点、图边、返回、复制提示、搜索、收藏、主题、专注、手机目录、键盘与依赖图。内嵌浏览器拒绝原生全屏，实测页内模态全屏可用，Esc 可退出。未验证物理手机、其他浏览器的原生全屏或真实陌生读者的理解效果。探针只证明声明场景。未执行外层模型分析、真实发布或远程 CI。

## 留给维护方的差异

| 文件 | 符号或范围 | 观察 |
| --- | --- | --- |
| 根 `README.md`、`README.zh-CN.md` | `runHostAgentDimensionCompletionWorkflow` | 示例从 Core 导入，当前实现位于 AlembicPlugin。Core 提供 `saveDimensionCheckpoint`、`writeCoverageLedgerForCompletion` 等可复用入口 |
| 根 `AGENTS.md` | 旧的知识仓储与项目智能深路径示例 | 当前清单没有 `./repository/knowledge` 和 `./workflows/capabilities/project-intelligence`。下游按所需符号核对 `./repositories` 与 `./project-context` |
| [历史问题登记](../../data/known-risks.json) | R01–R11 | 原有观察保留，本轮未作产品修复 |

本轮只升级文档工具。现有消费者无需更换包版本、vendor 指针或发布工件。后续拿到旧工作区时，可单独运行 `npm run check:provenance` 逐项核对。
