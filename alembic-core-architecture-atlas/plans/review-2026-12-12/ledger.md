# 专题重审台账

基线 `84fa5b4`。下表 17 页及其投影统一在 `71f2011` 提交。复核的是每页业务问题、相关源码分支、调用与断言，不将原始逐文件阅读提升为本次完整阅读。专题图边的完整定位见各页生成表。

| 专题 | 本轮复核问题 | 关键源码与断言依据 | 调用方 | 初始差异 |
| --- | --- | --- | --- | --- |
| [01 总体、公开包与宿主边界](../../maps/01-overall-package-boundaries/README.md) | 宿主和 Core 各做哪一步？ | `knowledge.ts` · `commitKnowledgeWrite.ts` · `KnowledgeServicePersistence.test.ts` · `WorkflowResultPersistence.ts` · `PublicHostAgentWorkflowEntrypoints.test.ts` | Alembic | context-drift → 已复核 |
| [02 工作区、配置与 IO](../../maps/02-workspace-config-io/README.md) | 代码和知识要写到同一个目录吗？ | `WriteZone.ts` · `WorkspaceResolver.ts` · `ProjectScopeRegistryLoader.test.ts` · `PathGuard.ts` | Alembic | context-drift → 已复核 |
| [03 数据库与仓储](../../maps/03-database-and-repositories/README.md) | 数据库已经连上，为什么还不能交给仓储？ | `openAlembicDatabase.ts` · `PublicDatabaseRepositoryEntrypoints.test.ts` · `KnowledgeUnitOfWork.ts` · `FailureSemanticsCO3.test.ts` | Alembic | context-drift → 已复核 |
| [04 语法、文件事实与链接](../../maps/04-syntax-facts-linking/README.md) | 看到了函数，能断定它调用了谁吗？ | `importBindingLinker.ts` · `ImportBindingLinker.test.ts` · `strictAnalysisBackend.ts` · `ProjectContextStrictSession.test.ts` | 本页无直接接线声明 | context-drift → 已复核 |
| [05 发现、框架与架构信号](../../maps/05-discovery-and-intelligence/README.md) | 一个仓库有多套构建配置，按哪套分析？ | `DiscovererRegistry.ts` · `MultiFileAstAndDiscovery.test.ts` | Alembic | context-drift → 已复核 |
| [06 项目上下文：从范围导航到冻结读取](../../maps/06-project-context/README.md) | 两次查询读到的是同一版代码吗？ | `ProjectContextService.ts` · `FileAnalysisSession.ts` · `ProjectContextFileFlow.test.ts` · `ProjectContextEndToEnd.test.ts` | Alembic | context-drift → 已复核 |
| [07 源码图：代际构建、关系查询与新鲜度](../../maps/07-source-graph/README.md) | 文件已经改了，旧关系还能用吗？ | `SourceGraphLifecycle.ts` · `SourceGraphIndexer.test.ts` · `ProjectRelations.test.ts` · `ProjectRelations.ts` | AlembicPlugin | context-drift → 已复核 |
| [08 认证项目事实](../../maps/08-certified-project-facts/README.md) | 换一个进程，怎样确认看到的是同一批事实？ | `capture.ts` · `ProjectContextFoundation.test.ts` · `store.ts` | Alembic | context-drift → 已复核 |
| [09 计划、宿主任务与可恢复工作流](../../maps/09-planning-host-workflows/README.md) | 分析结束后，什么时候可以清掉恢复点？ | `WorkflowResultPersistence.ts` · `PublicHostAgentWorkflowEntrypoints.test.ts` | Alembic | context-drift → 已复核 |
| [10 知识创作与持久化](../../maps/10-knowledge-authoring-persistence/README.md) | 约定已经写进文件，为什么还搜不到？ | `commitKnowledgeWrite.ts` · `KnowledgeServicePersistence.test.ts` · `KnowledgeService.ts` · `persistence-recovery.test.ts` | Alembic | context-drift → 已复核 |
| [11 检索与RecipeContext](../../maps/11-retrieval-recipe-context/README.md) | 向量命中了，为什么结果里没有这条约定？ | `KnowledgeRetrieval.ts` · `KnowledgeRetrievalPolicy.test.ts` | Alembic | context-drift → 已复核 |
| [12 向量与代际](../../maps/12-vector-generations/README.md) | 索引重建中，读者能搜到半成品吗？ | `RecipeVectorGeneration.ts` · `RecipeVectorGeneration.test.ts` | Alembic | context-drift → 已复核 |
| [13 Guard与反馈](../../maps/13-guard-feedback/README.md) | 检查没有报错，代码就符合约定吗？ | `GuardCheckEngine.ts` · `GuardFeedbackLoop.ts` · `GuardImmuneSystem.test.ts` | Alembic | context-drift → 已复核 |
| [14 维护与提案](../../maps/14-sustain-proposals/README.md) | 暂存期到了，约定就发布了吗？ | `StagingManager.ts` · `StagingManager.test.ts` | Alembic | context-drift → 已复核 |
| [15 严格生产：事实分母、评审授权与发布恢复](../../maps/15-strict-production-authority/README.md) | 提交后连接中断，再试一次会多出一条吗？ | `RecipeProductionGateway.ts` · `StrictPreparedRecipeGateway.test.ts` · `ProductionPersistenceContracts.ts` · `ProductionPersistenceContracts.test.ts` · `persistence-recovery.test.ts` | Alembic | context-drift → 已复核 |
| [16 运行时契约与观测](../../maps/16-runtime-events-lifecycle/README.md) | 任务取消了，迟到的成功消息还能改结果吗？ | `JobStore.ts` · `JobStore.test.ts` | Alembic | context-drift → 已复核 |
| [17 契约、工具与验证](../../maps/17-contracts-tooling-verification/README.md) | 本地能导入，发布后也能用吗？ | `lint-consumer-core-imports.mjs` · `ConsumerImportScannerMultiline.test.ts` · `check-release-readiness.mjs` | AlembicAgent | source-drift → 已复核 |


## 其他阅读入口

| 路径 | 状态 | 依据 | 提交 |
| --- | --- | --- | --- |
| maps/README.md、00-diagram-standard.md | 已更新 | 稳定导航、图模型、关系和降级说明 | `71f2011` |
| maps/00-project-overview.md、00-core-objects.md、00-design-principles.md | 新增 | 业务主线、九个对象和专题中的具名情境 | `71f2011` |
| maps/01-file-index.md、02-diagram-register.md | 已再生成 | 944 项来源与 75 张图，历史材料另列 | `71f2011` |
| journeys/j01.md 至 j05.md | 已复核 | 36 个步骤各自的输入、状态、源码与交接关系 | `71f2011` |
| objects/o01.md 至 o09.md | 保留 | 对象身份与源码定位通过结构检查 | `71f2011` 中未改原文 |
| evidence/README.md、runs/V01 至 V09 | 已再生成 | 实际执行 62 个用例与 8 条观察，复验原始报告 | `71f2011` |

已完成逐页导读和引用核对。旧台账原件仍未核验，详见[交付说明](handoff.md)。

## 0.5.0 文件依赖图复验

在 0.4.2 之后继续复核专题文件图，沿用原有导入编号和产品证据。新增 [17 张图的职责、折叠、交叉与双向定位台账](dependencies.md)，与上表的历史审阅和运行记录分开维护。

## 0.6.0 超时约定阅读与全图复验

在 `92a3120` 的基础上加入五专题共 19 种独立情境。[本轮分支、原始来源、交叉对比和验收台账](timeout.md)记录文件拒写和来源更新中断的不同证明边界，保留上轮图谱和实验记录。本轮复验已有实验材料，没有新增产品实验。
