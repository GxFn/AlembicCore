# 业务推演验收台账 · 0.7.0

2026-12-13。阅读器起点为 `b786032`，产品依据沿用 `84fa5b4` 的来源快照。本次变更仅限 Atlas。原专题的 19 种条件、5 条旅程、175 条精选导入和旧实验均保留。只通过已开放页面对照 Wakeflow 的交互。

## 从分歧追到证据

首页和相关专题均可进入 `#flows`。按“操作前、当步后、恢复后”分别回读。短路径在停止处冻结，恢复栏只在本例明示恢复时显示后续处理结果。路径和数据有时在不同步骤分开，终局对照独立列出。未确认的值不计作已知差异。

| 专题与流程 | 情境 | 步骤位置 | 本轮核对的判断 |
| --- | ---: | ---: | --- |
| [14 提案执行](../../maps/14-sustain-proposals/README.md#graph-proposal-update-and-failure) | 6 | 40 | 拒写与正常执行在第 3 步的 Markdown 分开。两种显式来源补丁到第 6 步才在桥表分开。 |
| [10 写入恢复](../../maps/10-knowledge-authoring-persistence/README.md#graph-knowledge-recovery) | 5 | 25 | 文件写完后 INSERT 被拒。第 5 步只有一侧排故，直到第 7 步才补回主行。 |
| [11 候选排名](../../maps/11-retrieval-recipe-context/README.md#graph-rank-after-readback) | 2 | 14 | 第 4 步只改 a.lifecycle。先排除孤立、弃用项，再重新编号。 |
| [11 检索预算](../../maps/11-retrieval-recipe-context/README.md#graph-r3-retrieval-stop-and-degrade) | 3 | 10 | 第 3 步扩至 8 或停在 4。回读异常在第 2 步即停止。 |
| [13 规则读取](../../maps/13-guard-feedback/README.md#graph-guard-source-selection) | 3 | 12 | 第 1 步选读取入口，第 2 步决定同一条 pattern 类型的边界记录能否入选。原始数据库路径在类型过滤处停止。 |
| [15 严格重放](../../maps/15-strict-production-authority/README.md#graph-strict-prepared-replay) | 4 | 21 | 第 4 步校验已有记录。十项匹配才复用，旧私有版本会冲突。 |
| [15 检查点](../../maps/15-strict-production-authority/README.md#graph-strict-wal-checkpoint) | 2 | 9 | 首次签发失败，第 3 步只有读端持有方释放事务，才有后续重试。 |
| [14 发布信息](../../maps/14-sustain-proposals/README.md#graph-r3-staging-two-phase-effects) | 2 | 9 | 第 4 步才写发布人和时间。上一步已提交 active。 |
| [15 公开切换](../../maps/15-strict-production-authority/README.md#graph-strict-final-serving) | 3 | 11 | 第 3 步核对路由字节。时间差一秒可以保持语义摘要相等，仍返回 conflict。 |
| 合计 | 30 | 151 | 每组独立。步骤位置按各条路径出现的次数计。 |

## 三条重点证据

1. **既有实验**　`#flows~proposal/refused/file-refused?against=changed&proof=test` 对应 V11-C。`probes/decision-paths.test.ts:274–304` 拒绝一次新条款写入。回读为 executed、active、文件和库都保留旧条款。来源表和对外可见性均未观测。
2. **仅源码推导**　`#flows~proposal/refs/bridge?against=with-refs&proof=source` 固定同时修改正文与来源。假设之前文件操作、数据库提交和删除旧引用都已完成，来源 upsert 抛错时桥表可能为空或不完整。未用拒写或成功同步的回执证明此情境。
3. **可复算的投影**　`#flows~rank/rank/RANK-08?against=retired&proof=source` 固定两路候选。原序列中 a 占向量第 3、4 位。排除 orphan 和 retired 后，a 为 1/2，b 为 2/1。两项同为 `0.5/61 + 0.5/62 ≈ 0.016261`，按 ID 排序。只将 a 设为 deprecated 后 b 为 1/1，得分 `1/61 ≈ 0.016393`。V12-A 覆盖前一种输入，后一种仅手算。

30 种情境中，11 种有局部直接断言，13 种有间接覆盖，6 种只有源码或手算。12 种可回到 10 个不同的既有实验编号，包括 V08-P1 至 P4、V09-W3、V11-B、V11-C 和 V12-A 至 C。同一实验可以支持两个切面。每个回链核对运行状态、观察结果、测试文件与用例名。K-05 为教学代号，各组未合并执行。

## 产品现象与核对位置

| 文件与符号 | 现象和限制 |
| --- | --- |
| `src/service/sustain/ProposalExecutor.ts` 的 `#tryApplyPatch` 和 `#executeUpdate` | 异常转换成空结果。普通更新恢复 active 后可标记 executed，合并无改动则拒绝。 |
| `src/service/sustain/ContentPatcher.ts` 的 `#persistRecipe` | 第 426–444 行先保存内容与理由，第 464–475 行删除并逐条重建来源。分别核对 reasoning.sources 与 recipe_source_refs。 |
| `src/service/knowledge/commitKnowledgeWrite.ts` 的 `commitKnowledgeWrite` | 文件成功后数据库出错，错误详情里的 reconcileVia 只给建议。单条创建没有隐式补偿。`KnowledgeSyncService.sync` 的 dryRun 可增加扫描计数而不执行 upsert。 |
| `src/service/search/KnowledgeRetrieval.ts` 的 `KnowledgeRetrievalPolicy.retrieve` | 读取异常和候选预算耗尽均可返回空数组。诊断分别为 knowledge-truth-failed 和 candidate-budget-exhausted。V12-B 的 4、8、10 是重叠窗口。 |
| `src/repository/knowledge/KnowledgeRepositoryImpl.ts` 与 `src/repository/search/SearchRepoAdapter.ts` 的 `findGuardRulesSync` | 两者都限定生命周期，注入仓储还允许 boundary-constraint，备用 SQL 只取 rule。V12-C 核对列表，不证明违规修复。 |
| `src/service/knowledge/RecipeProductionGateway.ts` 的 `persistPreparedReviewedCandidate` | V08-P3 的内存端口先保存再抛错，原身份重试 recovered。未验证真实进程崩溃后的磁盘。 |
| `src/service/production/ProductionPersistenceContracts.ts` 的 `createPrivateCorpusRevisionCheckpointV1` 和 `classifyPublicKnowledgeRouteRecoveryV1` | V09-W3 中旧读事务只见一行，写端已见两行。释放读事务再重试才能核对摘要。公开路由的分类函数只给决定，宿主负责安装和切换。 |
| `src/service/sustain/StagingManager.ts` 的 `#promote` 和 `checkAndPromote` | V11-B 第二次写入失败后发布人为空。下次扫描只选 staging，不再处理已转为 active 的条目。未直接断言 publishedAt。 |

## 浏览器与验证

- 1280 × 720 桌面逐组切换 30 种情境，逐步核对 151 个路径位置。14 正常执行原图只亮起 PR-01、02、03、09。原文件图可展开到 10 文件 16 关系。
- 390 × 844 手机深浅主题均逐组切换 30 种情境。推荐对照的首次分歧、末步、返回字段和证据入口均与桌面一致。实走互换、刷新、后退、步骤直达证据及回跳。未见长路径或错误码撑宽页面。
- 1440 × 900 检查浅色、完整错误码、互换、刷新与链接复制。865 × 900 逐组核对九组接口、原图选中与返回，使用方向键到达 RANK-08。另抽查 1024 × 768。实验精确搜索 V11-C 只指向文件拒写。
- 原预览连续打开专题时出现间歇性脚本加载失败。收拢图引擎公共静态依赖后，从渲染模块出发所需的静态脚本由 21 份降到 4 份。保持原进程，连续六次新标签加载和九组原图往返均成功。仅使用同一内嵌浏览器，未覆盖实体手机或其他浏览器内核。
- 便携站点解压后独立启动，打开九组，复验 V11-C 和 PR-04 原图。110 份文件校验通过，站点与最终构建逐字节一致。14 张截图及便携包保留在本机 Atlas 忽略目录。
- [阅读回执](../../data/reader-receipt.json)和[静态渲染回执](../../data/render-receipt.json)分别记录，未将页面可渲染视为产品测试通过。

| 命令 | 退出码 | 核验范围 |
| --- | ---: | --- |
| `npm run inventory:check` | 0 | 944 项输入无变化，124 份模块导出，143 个源码与断言定位键 |
| `npm run check` | 0 | 91 项测试通过。含 8 项新增测试，遍历 86 个有序对照、1,844 个步骤和页签链接组合。格式、两组类型、来源、结构、运行证据、渲染、交互、隔离、构建、产物检查均通过 |
| `npm run check:render` | 0 | `npm run render:verify` 的浏览器验证服务写入 80 张图的回执，缺失标签 0 |
| `npm run check:evidence` | 0 | 已有 12 组 73 个用例的原始材料及输入身份，未重跑产品测试 |
| `npm run check:portable` | 0 | 脱离产品源码和旧台账的副本构建及资产核对，复用已安装依赖 |
| `npm run check:provenance` | 1 | 11 份旧台账原件不可用，原有记录继续标记未核验 |
| `git diff --check` | 0 | 本仓改动仅在 Atlas 子项目 |

Vite 对部分延迟加载模块仍有超过 500 kB 的提示。首页 JavaScript 180,076 字节，22 份浏览器数据资源一致。未执行真实模型、产品写入或产品根脚本。无需变更下游依赖或 vendor。
