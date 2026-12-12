# 逐页来源和证据

按专题列出本次解释及每条正典边的真实锚点。断言关系保留原分级。静态锚点不等同执行通过。

## 01 总体、公开包与宿主边界

团队想把“网络请求要设置超时”保存为项目约定。宿主决定检查哪个仓库、怎样提取候选和何时展示结果。Core 提供读取代码、校验知识、写入和查询的公共入口。沿着包名向下读，可以看清哪一步已经发生。

配置与契约：`package.json`、`tsconfig.json`、`config/layer-contract.json`、`config/public-api-boundary.json`

消费者：`Alembic/lib/injection/modules/KnowledgeModule.ts`

| 图与证据 | 源码 | 测试 |
| --- | --- | --- |
| [package-knowledge](../../maps/01-overall-package-boundaries/README.md#e-core-package-facades--package-knowledge) | `src/knowledge.ts#KnowledgeService` | 无静态断言绑定 |
| [package-project](../../maps/01-overall-package-boundaries/README.md#e-core-package-facades--package-project) | `src/project-context.ts#ProjectContext` | indirect · `test/CorePackage.test.ts` |
| [package-workspace](../../maps/01-overall-package-boundaries/README.md#e-core-package-facades--package-workspace) | `src/workspace.ts#WorkspaceResolver` | 无静态断言绑定 |
| [r3-owner-knowledge](../../maps/01-overall-package-boundaries/README.md#e-r3-core-recovery-owners--r3-owner-knowledge) | `src/service/knowledge/commitKnowledgeWrite.ts#commitKnowledgeWrite` | indirect · `test/KnowledgeServicePersistence.test.ts` |
| [r3-owner-index](../../maps/01-overall-package-boundaries/README.md#e-r3-core-recovery-owners--r3-owner-index) | `src/service/source-graph/SourceGraphIndexer.ts#SourceGraphIndexer` | direct · `test/SourceGraphIndexer.test.ts` |
| [r3-owner-workflow](../../maps/01-overall-package-boundaries/README.md#e-r3-core-recovery-owners--r3-owner-workflow) | `src/workflows/surfaces/persistence/WorkflowResultPersistence.ts#persistWorkflowResult` | direct · `test/PublicHostAgentWorkflowEntrypoints.test.ts` |

## 02 工作区、配置与 IO

分析要能找到仓库里的源码，写知识还需要一个允许保存数据的位置。普通工作区两个根可以重合，Ghost 模式可把数据放到外部目录。判断写入位置时，先分清操作的是项目文件还是运行数据。

配置与契约：`package.json`、`tsconfig.json`、`config/layer-contract.json`、`config/public-api-boundary.json`

消费者：`Alembic/lib/injection/modules/InfraModule.ts`

| 图与证据 | 源码 | 测试 |
| --- | --- | --- |
| [scope-coordinates](../../maps/02-workspace-config-io/README.md#e-workspace-write-coordinate--scope-coordinates) | `src/shared/WorkspaceResolver.ts#WorkspaceResolver` | direct · `test/ProjectScopeRegistryLoader.test.ts` |
| [coordinates-zone](../../maps/02-workspace-config-io/README.md#e-workspace-write-coordinate--coordinates-zone) | `src/infrastructure/io/WriteZone.ts#WriteZone` | 无静态断言绑定 |
| [zone-guard](../../maps/02-workspace-config-io/README.md#e-workspace-write-coordinate--zone-guard) | `src/infrastructure/io/WriteZone.ts#WriteZone` | 无静态断言绑定 |
| [zone-disk](../../maps/02-workspace-config-io/README.md#e-workspace-write-coordinate--zone-disk) | `src/infrastructure/io/WriteZone.ts#WriteZone` | 无静态断言绑定 |
| [guard-rejected](../../maps/02-workspace-config-io/README.md#e-workspace-write-coordinate--guard-rejected) | `src/shared/PathGuard.ts#PathGuard` | 无静态断言绑定 |
| [WZ-R1](../../maps/02-workspace-config-io/README.md#e-writezone-cross-device-move--WZ-R1) | `src/infrastructure/io/WriteZone.ts#WriteZone` | 无静态断言绑定 |
| [WZ-R2](../../maps/02-workspace-config-io/README.md#e-writezone-cross-device-move--WZ-R2) | `src/infrastructure/io/WriteZone.ts#WriteZone` | 无静态断言绑定 |
| [WZ-R3](../../maps/02-workspace-config-io/README.md#e-writezone-cross-device-move--WZ-R3) | `src/infrastructure/io/WriteZone.ts#WriteZone` | 无静态断言绑定 |
| [WZ-R4](../../maps/02-workspace-config-io/README.md#e-writezone-cross-device-move--WZ-R4) | `src/infrastructure/io/WriteZone.ts#WriteZone` | 无静态断言绑定 |

## 03 数据库与仓储

连接只说明 SQLite 已打开。默认打开流程还要完成迁移，再把可用的连接交给仓储。仓储工厂复用这个连接，文件写入和 SQL 事务各自有完成条件。

配置与契约：`package.json`、`tsconfig.json`、`config/layer-contract.json`、`config/public-api-boundary.json`

消费者：`Alembic/lib/injection/modules/InfraModule.ts`

| 图与证据 | 源码 | 测试 |
| --- | --- | --- |
| [open-connect](../../maps/03-database-and-repositories/README.md#e-database-open-and-bind--open-connect) | `src/infrastructure/database/openAlembicDatabase.ts#openAlembicDatabase` | indirect · `test/PublicDatabaseRepositoryEntrypoints.test.ts` |
| [open-migrate](../../maps/03-database-and-repositories/README.md#e-database-open-and-bind--open-migrate) | `src/infrastructure/database/openAlembicDatabase.ts#openAlembicDatabase` | indirect · `test/PublicDatabaseRepositoryEntrypoints.test.ts` |
| [connection-bundle](../../maps/03-database-and-repositories/README.md#e-database-open-and-bind--connection-bundle) | `src/repositories.ts#createAlembicRepositories` | direct · `test/PublicDatabaseRepositoryEntrypoints.test.ts` |
| [bundle-knowledge](../../maps/03-database-and-repositories/README.md#e-database-open-and-bind--bundle-knowledge) | `src/repositories.ts#createAlembicRepositories` | direct · `test/PublicDatabaseRepositoryEntrypoints.test.ts` |
| [migration-close](../../maps/03-database-and-repositories/README.md#e-database-open-and-bind--migration-close) | `src/infrastructure/database/openAlembicDatabase.ts#openAlembicDatabase` | 无静态断言绑定 |
| [migration-read-tracking](../../maps/03-database-and-repositories/README.md#e-migration-replay-state--migration-read-tracking) | `src/infrastructure/database/DatabaseConnection.ts#DatabaseConnection` | direct · `test/MigrationsRerunIdempotency.test.ts` |
| [migration-missing-apply](../../maps/03-database-and-repositories/README.md#e-migration-replay-state--migration-missing-apply) | `src/infrastructure/database/DatabaseConnection.ts#DatabaseConnection` | direct · `test/MigrationsRerunIdempotency.test.ts` |
| [migration-transaction-record](../../maps/03-database-and-repositories/README.md#e-migration-replay-state--migration-transaction-record) | `src/infrastructure/database/DatabaseConnection.ts#DatabaseConnection` | direct · `test/MigrationsRerunIdempotency.test.ts` |
| [UOW-R1](../../maps/03-database-and-repositories/README.md#e-knowledge-uow-partial-compensation--UOW-R1) | `src/repository/knowledge/KnowledgeUnitOfWork.ts#KnowledgeUnitOfWork` | 无静态断言绑定 |
| [UOW-R2](../../maps/03-database-and-repositories/README.md#e-knowledge-uow-partial-compensation--UOW-R2) | `src/repository/knowledge/KnowledgeUnitOfWork.ts#KnowledgeUnitOfWork` | 无静态断言绑定 |
| [UOW-R3](../../maps/03-database-and-repositories/README.md#e-knowledge-uow-partial-compensation--UOW-R3) | `src/repository/knowledge/KnowledgeUnitOfWork.ts#KnowledgeUnitOfWork` | direct · `test/FailureSemanticsCO3.test.ts` |
| [UOW-R4](../../maps/03-database-and-repositories/README.md#e-knowledge-uow-partial-compensation--UOW-R4) | `src/repository/knowledge/KnowledgeUnitOfWork.ts#KnowledgeUnitOfWork` | direct · `test/FailureSemanticsCO3.test.ts` |
| [UOW-R5](../../maps/03-database-and-repositories/README.md#e-knowledge-uow-partial-compensation--UOW-R5) | `src/repository/knowledge/KnowledgeUnitOfWork.ts#KnowledgeUnitOfWork` | direct · `test/FailureSemanticsCO3.test.ts` |

## 04 语法、文件事实与链接

解析器先在单个文件里找声明与调用位置。链接器再沿导入和导出寻找目标。一个名字可能对应多个声明，某个语言插件也可能只完成了一部分提取。读结果时要区分声明、调用位置和已确认的跨文件关系。

配置与契约：`package.json`、`tsconfig.json`、`config/layer-contract.json`、`config/public-api-boundary.json`

消费者：未声明直接消费者

| 图与证据 | 源码 | 测试 |
| --- | --- | --- |
| [evidence-read-ast](../../maps/04-syntax-facts-linking/README.md#e-syntax-evidence-and-tree--evidence-read-ast) | `src/core/facts/fileSyntaxEvidence.ts#readFileSyntaxEvidence` | indirect · `test/ImportBindingLinker.test.ts` |
| [facts-analyze](../../maps/04-syntax-facts-linking/README.md#e-syntax-evidence-and-tree--facts-analyze) | `src/core/facts/fileAst.ts#readFileAst` | indirect · `test/ImportBindingLinker.test.ts` |
| [analyze-release](../../maps/04-syntax-facts-linking/README.md#e-syntax-evidence-and-tree--analyze-release) | `src/core/ast/analyzeFile.ts#analyzeFile` | direct · `test/AstAnalyzerTreeLifetime.test.ts` |
| [link-resolve-site](../../maps/04-syntax-facts-linking/README.md#e-import-binding-resolution--link-resolve-site) | `src/core/linking/importBindingLinker.ts#linkImportBoundCallSites` | indirect · `test/ImportBindingLinker.test.ts` |
| [site-export](../../maps/04-syntax-facts-linking/README.md#e-import-binding-resolution--site-export) | `src/core/linking/importBindingLinker.ts#resolveSite` | indirect · `test/ImportBindingLinker.test.ts` |
| [export-access](../../maps/04-syntax-facts-linking/README.md#e-import-binding-resolution--export-access) | `src/core/linking/exportTable.ts#resolve` | indirect · `test/ImportBindingLinker.test.ts` |
| [PART-1](../../maps/04-syntax-facts-linking/README.md#e-syntax-partial-propagation--PART-1) | `src/core/ast/analyzeFile.ts#analyzeFile` | direct · `test/ProjectContextFileFlowGuards.test.ts` |
| [PART-2](../../maps/04-syntax-facts-linking/README.md#e-syntax-partial-propagation--PART-2) | `src/core/facts/fileAst.ts#readFileAst` | direct · `test/ProjectContextFileFlowGuards.test.ts` |
| [PART-3](../../maps/04-syntax-facts-linking/README.md#e-syntax-partial-propagation--PART-3) | `src/core/facts/fileFlow.ts#extractFileFlowFromSource` | indirect · `test/ProjectContextStrictSession.test.ts` |
| [PART-4](../../maps/04-syntax-facts-linking/README.md#e-syntax-partial-propagation--PART-4) | `src/service/project-context/analysis/strictAnalysisBackend.ts#createStrictAnalysisBackend` | indirect · `test/ProjectContextStrictSession.test.ts` |
| [PART-5](../../maps/04-syntax-facts-linking/README.md#e-syntax-partial-propagation--PART-5) | `src/service/source-graph/SourceGraphFileAnalyzer.ts#analyzeInventoryFile` | 无静态断言绑定 |

## 05 发现、框架与架构信号

不同语言生态的发现器会给出匹配情况和置信度。注册器据此选择发现器，生成模块与依赖线索。框架增强规则另从依赖清单选择，识别到框架也不能证明每个模块都在使用它。

配置与契约：`package.json`、`tsconfig.json`、`config/layer-contract.json`、`config/public-api-boundary.json`

消费者：`Alembic/lib/injection/ServiceContainer.ts`

| 图与证据 | 源码 | 测试 |
| --- | --- | --- |
| [registry-detect-all](../../maps/05-discovery-and-intelligence/README.md#e-discovery-choice--registry-detect-all) | `src/core/discovery/DiscovererRegistry.ts#DiscovererRegistry` | indirect · `test/MultiFileAstAndDiscovery.test.ts` |
| [registry-select-best](../../maps/05-discovery-and-intelligence/README.md#e-discovery-choice--registry-select-best) | `src/core/discovery/DiscovererRegistry.ts#DiscovererRegistry` | indirect · `test/MultiFileAstAndDiscovery.test.ts` |
| [registry-generic-fallback](../../maps/05-discovery-and-intelligence/README.md#e-discovery-choice--registry-generic-fallback) | `src/core/discovery/DiscovererRegistry.ts#DiscovererRegistry` | 无静态断言绑定 |
| [guard-init-packs](../../maps/05-discovery-and-intelligence/README.md#e-framework-to-rules--guard-init-packs) | `src/service/guard/EnhancementGuardRules.ts#resolveEnhancementGuardRulesForProject` | direct · `test/unit/DetectFrameworks.test.ts` |
| [guard-detect-frameworks](../../maps/05-discovery-and-intelligence/README.md#e-framework-to-rules--guard-detect-frameworks) | `src/service/guard/EnhancementGuardRules.ts#resolveEnhancementGuardRulesForProject` | direct · `test/unit/DetectFrameworks.test.ts` |
| [guard-select-packs](../../maps/05-discovery-and-intelligence/README.md#e-framework-to-rules--guard-select-packs) | `src/service/guard/EnhancementGuardRules.ts#resolveEnhancementGuardRulesForProject` | direct · `test/unit/DetectFrameworks.test.ts` |
| [guard-deduplicate-rules](../../maps/05-discovery-and-intelligence/README.md#e-framework-to-rules--guard-deduplicate-rules) | `src/service/guard/EnhancementGuardRules.ts#resolveEnhancementGuardRulesForProject` | direct · `test/unit/DetectFrameworks.test.ts` |
| [DISC-R1](../../maps/05-discovery-and-intelligence/README.md#e-discoverer-session-reader-and-cancel--DISC-R1) | `src/core/discovery/DiscovererRegistry.ts#DiscovererRegistry` | 无静态断言绑定 |
| [DISC-R2](../../maps/05-discovery-and-intelligence/README.md#e-discoverer-session-reader-and-cancel--DISC-R2) | `src/core/discovery/DiscovererRegistry.ts#DiscovererRegistry` | direct · `test/ProjectContextRepoContext.test.ts` |
| [DISC-R3](../../maps/05-discovery-and-intelligence/README.md#e-discoverer-session-reader-and-cancel--DISC-R3) | `src/core/discovery/DiscovererSession.ts#withDiscovererSession` | indirect · `test/ProjectContextRepoContext.test.ts` |
| [DISC-R4](../../maps/05-discovery-and-intelligence/README.md#e-discoverer-session-reader-and-cancel--DISC-R4) | `src/core/discovery/DiscovererRegistry.ts#DiscovererRegistry` | direct · `test/ProjectContextRepoContext.test.ts` |
| [DISC-R5](../../maps/05-discovery-and-intelligence/README.md#e-discoverer-session-reader-and-cancel--DISC-R5) | `src/core/discovery/DiscovererRegistry.ts#DiscovererRegistry` | direct · `test/ProjectContextRepoContext.test.ts` |

## 06 项目上下文：从范围导航到冻结读取

查看一个文件的符号后，往往还要追踪它的调用。独立查询会重新读取源码。同一批查询可共享已经读过的内容，减少文件在中途修改造成的矛盾。完整冻结与重放另见专题 08。

配置与契约：`package.json`、`tsconfig.json`、`config/layer-contract.json`、`config/public-api-boundary.json`

消费者：`Alembic/lib/project-facts/CertifiedProjectFactsRuntime.ts`

| 图与证据 | 源码 | 测试 |
| --- | --- | --- |
| [pc-r1](../../maps/06-project-context/README.md#e-pc-request--pc-r1) | `src/service/project-context/ProjectContextService.ts#ProjectContext` | 无静态断言绑定 |
| [pc-r2](../../maps/06-project-context/README.md#e-pc-request--pc-r2) | `src/service/project-context/interface/projectContext.ts#createProjectContext` | indirect · `test/ProjectContextContract.test.ts` |
| [pc-r3](../../maps/06-project-context/README.md#e-pc-request--pc-r3) | `src/service/project-context/interface/projectContext.ts#createProjectContext` | indirect · `test/ProjectContextContract.test.ts` |
| [pc-r4](../../maps/06-project-context/README.md#e-pc-request--pc-r4) | `src/service/project-context/interface/projectContext.ts#createProjectContext` | indirect · `test/ProjectContextContract.test.ts` |
| [pc-s1](../../maps/06-project-context/README.md#e-pc-session--pc-s1) | `src/service/project-context/ProjectContextService.ts#withProjectContextSession` | direct · `test/ProjectContextEndToEnd.test.ts` |
| [pc-s2](../../maps/06-project-context/README.md#e-pc-session--pc-s2) | `src/service/project-context/ProjectContextService.ts#withProjectContextSession` | direct · `test/ProjectContextEndToEnd.test.ts` |
| [pc-s3](../../maps/06-project-context/README.md#e-pc-session--pc-s3) | `src/service/project-context/ProjectContextService.ts#withProjectContextSession` | direct · `test/ProjectContextEndToEnd.test.ts` |
| [pc-s4](../../maps/06-project-context/README.md#e-pc-session--pc-s4) | `src/service/project-context/ProjectContextService.ts#withProjectContextSession` | direct · `test/ProjectContextEndToEnd.test.ts` |
| [pc-s5](../../maps/06-project-context/README.md#e-pc-session--pc-s5) | `src/service/project-context/ProjectContextService.ts#withProjectContextSession` | direct · `test/ProjectContextEndToEnd.test.ts` |
| [pc-s6](../../maps/06-project-context/README.md#e-pc-session--pc-s6) | `src/service/project-context/ProjectContextService.ts#withProjectContextSession` | 无静态断言绑定 |
| [pc-s7](../../maps/06-project-context/README.md#e-pc-session--pc-s7) | `src/service/project-context/ProjectContextService.ts#withProjectContextSession` | 无静态断言绑定 |
| [pc-s8](../../maps/06-project-context/README.md#e-pc-session--pc-s8) | `src/service/project-context/ProjectContextService.ts#withProjectContextSession` | 无静态断言绑定 |
| [pch-1](../../maps/06-project-context/README.md#e-pc-handler-facts--pch-1) | `src/service/project-context/fileFlow/fileFlow.ts#fileFlowProjectContextHandler` | indirect · `test/ProjectContextFileFlow.test.ts` |
| [pch-2](../../maps/06-project-context/README.md#e-pc-handler-facts--pch-2) | `src/service/project-context/fileFlow/fileFlow.ts#fileFlowProjectContextHandler` | indirect · `test/ProjectContextFileFlow.test.ts` |
| [pch-3](../../maps/06-project-context/README.md#e-pc-handler-facts--pch-3) | `src/service/project-context/fileFlow/fileFlow.ts#fileFlowProjectContextHandler` | indirect · `test/ProjectContextFileFlow.test.ts` |
| [pch-4](../../maps/06-project-context/README.md#e-pc-handler-facts--pch-4) | `src/service/project-context/analysis/FileAnalysisSession.ts#FileAnalysisSession` | indirect · `test/ProjectContextFileFlow.test.ts` |
| [pch-5](../../maps/06-project-context/README.md#e-pc-handler-facts--pch-5) | `src/service/project-context/analysis/FileAnalysisSession.ts#FileAnalysisSession` | indirect · `test/ProjectContextFileFlow.test.ts` |
| [pch-6](../../maps/06-project-context/README.md#e-pc-handler-facts--pch-6) | `src/service/project-context/fileFlow/fileFlow.ts#fileFlowProjectContextHandler` | indirect · `test/ProjectContextFileFlow.test.ts` |

## 07 源码图：代际构建、关系查询与新鲜度

源码图把同一轮解析的文件、符号和连线保存为一代。查图可以知道上次建立的关系，展示引用正文还要确认磁盘内容与那一代一致。启动时的追赶操作才决定是否构建新的一代。

配置与契约：`package.json`、`tsconfig.json`、`config/layer-contract.json`、`config/public-api-boundary.json`

消费者：`AlembicPlugin/lib/service/project-knowledge-context/project/ProjectIndexRelations.ts`

| 图与证据 | 源码 | 测试 |
| --- | --- | --- |
| [sg-b1](../../maps/07-source-graph/README.md#e-sg-build--sg-b1) | `src/service/source-graph/SourceGraphIndexer.ts#SourceGraphIndexer` | indirect · `test/SourceGraphIndexer.test.ts` |
| [sg-b2](../../maps/07-source-graph/README.md#e-sg-build--sg-b2) | `src/service/source-graph/SourceGraphIndexer.ts#SourceGraphIndexer` | indirect · `test/SourceGraphIndexer.test.ts` |
| [sg-b3](../../maps/07-source-graph/README.md#e-sg-build--sg-b3) | `src/service/source-graph/SourceGraphIndexer.ts#SourceGraphIndexer` | indirect · `test/SourceGraphIndexer.test.ts` |
| [sg-b4](../../maps/07-source-graph/README.md#e-sg-build--sg-b4) | `src/service/source-graph/SourceGraphIndexer.ts#SourceGraphIndexer` | indirect · `test/SourceGraphIndexer.test.ts` |
| [sg-b5](../../maps/07-source-graph/README.md#e-sg-build--sg-b5) | `src/service/source-graph/SourceGraphIndexer.ts#SourceGraphIndexer` | indirect · `test/SourceGraphIndexer.test.ts` |
| [sg-r1](../../maps/07-source-graph/README.md#e-sg-refresh--sg-r1) | `src/service/project-context/relations/ProjectRelations.ts#catchUp` | indirect · `test/ProjectRelations.test.ts` |
| [sg-r2](../../maps/07-source-graph/README.md#e-sg-refresh--sg-r2) | `src/service/source-graph/SourceGraphLifecycle.ts#SourceGraphLifecycleService` | indirect · `test/SourceGraphIndexer.test.ts` |
| [sg-r3](../../maps/07-source-graph/README.md#e-sg-refresh--sg-r3) | `src/service/source-graph/SourceGraphLifecycle.ts#SourceGraphLifecycleService` | direct · `test/SourceGraphIndexer.test.ts` |
| [sg-r4](../../maps/07-source-graph/README.md#e-sg-refresh--sg-r4) | `src/service/source-graph/SourceGraphIndexer.ts#SourceGraphIndexer` | 无静态断言绑定 |
| [sg-r5](../../maps/07-source-graph/README.md#e-sg-refresh--sg-r5) | `src/service/source-graph/SourceGraphLifecycle.ts#SourceGraphLifecycleService` | indirect · `test/ProjectRelations.test.ts` |
| [sg-e1](../../maps/07-source-graph/README.md#e-sg-evidence--sg-e1) | `src/service/project-context/relations/ProjectRelations.ts#createProjectRelations` | indirect · `test/ProjectRelations.test.ts` |
| [sg-e2](../../maps/07-source-graph/README.md#e-sg-evidence--sg-e2) | `src/service/project-context/relations/ProjectRelations.ts#evidence` | indirect · `test/ProjectRelations.test.ts` |
| [sg-e3](../../maps/07-source-graph/README.md#e-sg-evidence--sg-e3) | `src/service/project-context/relations/ProjectRelations.ts#evidence` | indirect · `test/ProjectRelations.test.ts` |
| [sg-e4](../../maps/07-source-graph/README.md#e-sg-evidence--sg-e4) | `src/service/project-context/relations/ProjectRelations.ts#evidence` | indirect · `test/ProjectRelations.test.ts` |
| [sgp-1](../../maps/07-source-graph/README.md#e-sg-partial-conservation--sgp-1) | `src/service/source-graph/SourceGraphFileAnalyzer.ts#analyzeInventoryFile` | indirect · `test/SourceGraphIndexer.test.ts` |
| [sgp-2](../../maps/07-source-graph/README.md#e-sg-partial-conservation--sgp-2) | `src/service/source-graph/SourceGraphFileAnalyzer.ts#analyzeInventoryFile` | indirect · `test/SourceGraphIndexer.test.ts` |
| [sgp-3](../../maps/07-source-graph/README.md#e-sg-partial-conservation--sgp-3) | `src/service/source-graph/SourceGraphIndexer.ts#SourceGraphIndexer` | indirect · `test/SourceGraphIndexer.test.ts` |
| [sgp-4](../../maps/07-source-graph/README.md#e-sg-partial-conservation--sgp-4) | `src/domain/source-graph/SourceGraphContracts.ts#createSourceGraphDiagnostic` | indirect · `test/SourceGraphIndexer.test.ts` |
| [sgp-5](../../maps/07-source-graph/README.md#e-sg-partial-conservation--sgp-5) | `src/service/source-graph/SourceGraphIndexer.ts#SourceGraphIndexer` | indirect · `test/SourceGraphIndexer.test.ts` |
| [sgp-6](../../maps/07-source-graph/README.md#e-sg-partial-conservation--sgp-6) | `src/service/source-graph/SourceGraphIndexer.ts#SourceGraphIndexer` | indirect · `test/SourceGraphIndexer.test.ts` |
| [sgp-7](../../maps/07-source-graph/README.md#e-sg-partial-conservation--sgp-7) | `src/service/source-graph/SourceGraphIndexer.ts#SourceGraphIndexer` | indirect · `test/SourceGraphIndexer.test.ts` |

## 08 认证项目事实

严格分析要让后续评审能核对当时的输入。捕获阶段记录读取内容并在结束前重查变化，生成带身份的工件。消费者凭绑定重开，租约再约束谁能在这一轮使用它。

配置与契约：`package.json`、`tsconfig.json`、`config/layer-contract.json`、`config/public-api-boundary.json`

消费者：`Alembic/lib/project-facts/CertifiedProjectFactsRuntime.ts`

| 图与证据 | 源码 | 测试 |
| --- | --- | --- |
| [scope-v2-capture](../../maps/08-certified-project-facts/README.md#e-certified-capture-freeze--scope-v2-capture) | `src/service/project-context/foundation/capture.ts#captureCertifiedProjectFactsV2` | direct · `test/ProjectContextFoundation.test.ts` |
| [capture-freeze-closure](../../maps/08-certified-project-facts/README.md#e-certified-capture-freeze--capture-freeze-closure) | `src/service/project-context/foundation/capture.ts#captureCertifiedProjectFactsInternal` | indirect · `test/ProjectContextFoundation.test.ts` |
| [capture-source-fence](../../maps/08-certified-project-facts/README.md#e-certified-capture-freeze--capture-source-fence) | `src/service/project-context/foundation/capture.ts#captureCertifiedProjectFactsInternal` | indirect · `test/ProjectContextFoundation.test.ts` |
| [fence-artifact](../../maps/08-certified-project-facts/README.md#e-certified-capture-freeze--fence-artifact) | `src/service/project-context/foundation/capture.ts#captureCertifiedProjectFactsInternal` | indirect · `test/ProjectContextFoundation.test.ts` |
| [capture-drift-reject](../../maps/08-certified-project-facts/README.md#e-certified-capture-freeze--capture-drift-reject) | `src/service/project-context/foundation/capture.ts#captureCertifiedProjectFactsInternal` | direct · `test/ProjectContextFoundation.test.ts` |
| [store-immutable-publish](../../maps/08-certified-project-facts/README.md#e-certified-durable-consumption--store-immutable-publish) | `src/service/project-context/foundation/store.ts#FileCertifiedProjectFactsStore` | direct · `test/ProjectContextFoundation.test.ts` |
| [consumer-acquire-lease](../../maps/08-certified-project-facts/README.md#e-certified-durable-consumption--consumer-acquire-lease) | `src/service/project-context/foundation/consumerPort.ts#CertifiedProjectFactsConsumerPort` | direct · `test/ProjectContextFoundation.test.ts` |
| [consumer-open-store](../../maps/08-certified-project-facts/README.md#e-certified-durable-consumption--consumer-open-store) | `src/service/project-context/foundation/consumerPort.ts#CertifiedProjectFactsConsumerPort` | direct · `test/ProjectContextFoundation.test.ts` |
| [consumer-project-adapter](../../maps/08-certified-project-facts/README.md#e-certified-durable-consumption--consumer-project-adapter) | `src/service/project-context/foundation/consumerPort.ts#CertifiedProjectFactsConsumerPort` | direct · `test/ProjectContextFoundation.test.ts` |
| [adapter-projection-receipt](../../maps/08-certified-project-facts/README.md#e-certified-durable-consumption--adapter-projection-receipt) | `src/service/project-context/foundation/consumerPort.ts#CertifiedProjectFactsConsumerPort` | direct · `test/ProjectContextFoundation.test.ts` |
| [LEASE-1](../../maps/08-certified-project-facts/README.md#e-foundation-lease-state-and-replay--LEASE-1) | `src/service/project-context/foundation/store.ts#FileCertifiedProjectFactsStore` | direct · `test/ProjectContextFoundation.test.ts` |
| [LEASE-2](../../maps/08-certified-project-facts/README.md#e-foundation-lease-state-and-replay--LEASE-2) | `src/service/project-context/foundation/store.ts#FileCertifiedProjectFactsStore` | direct · `test/ProjectContextFoundation.test.ts` |
| [LEASE-3](../../maps/08-certified-project-facts/README.md#e-foundation-lease-state-and-replay--LEASE-3) | `src/service/project-context/foundation/store.ts#FileCertifiedProjectFactsStore` | direct · `test/ProjectContextFoundation.test.ts` |
| [LEASE-4](../../maps/08-certified-project-facts/README.md#e-foundation-lease-state-and-replay--LEASE-4) | `src/service/project-context/foundation/store.ts#FileCertifiedProjectFactsStore` | direct · `test/ProjectContextFoundation.test.ts` |
| [LEASE-5](../../maps/08-certified-project-facts/README.md#e-foundation-lease-state-and-replay--LEASE-5) | `src/service/project-context/foundation/store.ts#FileCertifiedProjectFactsStore` | direct · `test/ProjectContextFoundation.test.ts` |

## 09 计划、宿主任务与可恢复工作流

Core 把分析范围整理为任务包，宿主执行分析。每完成一个维度都可以保存检查点。结束时还要分别确认结果快照和报告，这样才能判断中断后应从哪里继续。

配置与契约：`package.json`、`tsconfig.json`、`config/layer-contract.json`、`config/public-api-boundary.json`

消费者：`Alembic/lib/project-facts/ProjectContextWorkflowFacts.ts`、`Alembic/lib/recipe-pipeline/generate/execution/AiDimensionFinalizer.ts`

| 图与证据 | 源码 | 测试 |
| --- | --- | --- |
| [hw-p1](../../maps/09-planning-host-workflows/README.md#e-hw-packet--hw-p1) | `src/workflows/surfaces/host-agent/briefing/HostAgentAnalysisPacketBuilder.ts#buildHostAgentAnalysisPacketFromProjectContext` | direct · `test/IDEAgentAnalysisPacketBuilder.test.ts` |
| [hw-p2](../../maps/09-planning-host-workflows/README.md#e-hw-packet--hw-p2) | `src/workflows/surfaces/host-agent/briefing/HostAgentAnalysisPacketBuilder.ts#buildHostAgentAnalysisPacketFromProjectContext` | direct · `test/IDEAgentAnalysisPacketBuilder.test.ts` |
| [hw-p3](../../maps/09-planning-host-workflows/README.md#e-hw-packet--hw-p3) | `src/workflows/surfaces/host-agent/briefing/HostAgentAnalysisPacketBuilder.ts#buildHostAgentAnalysisPacketFromProjectContext` | direct · `test/IDEAgentAnalysisPacketBuilder.test.ts` |
| [hw-p4](../../maps/09-planning-host-workflows/README.md#e-hw-packet--hw-p4) | `src/workflows/surfaces/host-agent/briefing/HostAgentAnalysisPacketBuilder.ts#buildHostAgentAnalysisPacketFromProjectContext` | 无静态断言绑定 |
| [hw-s1](../../maps/09-planning-host-workflows/README.md#e-hw-session--hw-s1) | `src/workflows/surfaces/host-agent/session/GenerateSession.ts#GenerateSessionManager` | indirect · `test/GenerateSessionManager.test.ts` |
| [hw-s2](../../maps/09-planning-host-workflows/README.md#e-hw-session--hw-s2) | `src/workflows/surfaces/host-agent/session/GenerateSession.ts#GenerateSession` | indirect · `test/GenerateSessionManager.test.ts` |
| [hw-s3](../../maps/09-planning-host-workflows/README.md#e-hw-session--hw-s3) | `src/workflows/surfaces/host-agent/session/GenerateSession.ts#GenerateSessionManager` | indirect · `test/GenerateSessionManager.test.ts` |
| [hw-s4](../../maps/09-planning-host-workflows/README.md#e-hw-session--hw-s4) | `src/workflows/surfaces/host-agent/session/GenerateSession.ts#GenerateSessionManager` | indirect · `test/GenerateSessionManager.test.ts` |
| [hw-c1](../../maps/09-planning-host-workflows/README.md#e-hw-checkpoints--hw-c1) | `src/workflows/surfaces/persistence/WorkflowResultPersistence.ts#persistWorkflowResult` | direct · `test/PublicHostAgentWorkflowEntrypoints.test.ts` |
| [hw-c2](../../maps/09-planning-host-workflows/README.md#e-hw-checkpoints--hw-c2) | `src/workflows/surfaces/persistence/WorkflowResultPersistence.ts#persistWorkflowResult` | direct · `test/PublicHostAgentWorkflowEntrypoints.test.ts` |
| [hw-c3](../../maps/09-planning-host-workflows/README.md#e-hw-checkpoints--hw-c3) | `src/workflows/surfaces/persistence/WorkflowResultPersistence.ts#persistWorkflowResult` | direct · `test/PublicHostAgentWorkflowEntrypoints.test.ts` |
| [hw-c4](../../maps/09-planning-host-workflows/README.md#e-hw-checkpoints--hw-c4) | `src/workflows/surfaces/persistence/WorkflowResultPersistence.ts#persistWorkflowResult` | direct · `test/PublicHostAgentWorkflowEntrypoints.test.ts` |
| [hpm-1](../../maps/09-planning-host-workflows/README.md#e-hw-plan-modes--hpm-1) | `src/workflows/project-index/ColdStartPlan.ts#buildColdStartWorkflowPlan` | indirect · `test/ProjectIndexWorkflowPlan.test.ts` |
| [hpm-2](../../maps/09-planning-host-workflows/README.md#e-hw-plan-modes--hpm-2) | `src/workflows/project-index/KnowledgeRescanWorkflowPlan.ts#buildKnowledgeRescanWorkflowPlan` | indirect · `test/ProjectIndexWorkflowPlan.test.ts` |
| [hpm-3](../../maps/09-planning-host-workflows/README.md#e-hw-plan-modes--hpm-3) | `src/workflows/project-index/ProjectIndexPlan.ts#buildGenerateWorkflowPlanParts` | indirect · `test/ProjectIndexWorkflowPlan.test.ts` |
| [hpm-4](../../maps/09-planning-host-workflows/README.md#e-hw-plan-modes--hpm-4) | `src/workflows/project-index/ProjectIndexPlan.ts#buildGenerateWorkflowPlanParts` | indirect · `test/ProjectIndexWorkflowPlan.test.ts` |
| [hpm-5](../../maps/09-planning-host-workflows/README.md#e-hw-plan-modes--hpm-5) | `src/workflows/project-index/ProjectIndexPlan.ts#buildGenerateWorkflowPlanParts` | indirect · `test/ProjectIndexWorkflowPlan.test.ts` |
| [hpm-6](../../maps/09-planning-host-workflows/README.md#e-hw-plan-modes--hpm-6) | `src/workflows/project-index/ProjectIndexPlan.ts#buildGenerateWorkflowPlanParts` | indirect · `test/ProjectIndexWorkflowPlan.test.ts` |
| [hpm-7](../../maps/09-planning-host-workflows/README.md#e-hw-plan-modes--hpm-7) | `src/workflows/project-index/ProjectIndexPlan.ts#buildGenerateWorkflowPlanParts` | indirect · `test/ProjectIndexWorkflowPlan.test.ts` |
| [spc-1](../../maps/09-planning-host-workflows/README.md#e-strict-plan-compilation--spc-1) | `src/service/plan/intent/coldStartProductionPlan.ts#compileColdStartPlan` | direct · `test/ColdStartProductionPlanCompiler.test.ts` |
| [spc-2](../../maps/09-planning-host-workflows/README.md#e-strict-plan-compilation--spc-2) | `src/service/plan/intent/coldStartProductionPlan.ts#compileColdStartPlan` | direct · `test/ColdStartProductionPlanCompiler.test.ts` |
| [spc-3](../../maps/09-planning-host-workflows/README.md#e-strict-plan-compilation--spc-3) | `src/service/plan/intent/coldStartProductionPlan.ts#compileColdStartPlan` | direct · `test/ColdStartProductionPlanCompiler.test.ts` |
| [spc-4](../../maps/09-planning-host-workflows/README.md#e-strict-plan-compilation--spc-4) | `src/service/plan/intent/coldStartProductionPlan.ts#compileColdStartPlan` | direct · `test/ColdStartProductionPlanCompiler.test.ts` |
| [spc-5](../../maps/09-planning-host-workflows/README.md#e-strict-plan-compilation--spc-5) | `src/service/plan/intent/coldStartProductionPlan.ts#compileColdStartPlan` | direct · `test/ColdStartProductionPlanCompiler.test.ts` |
| [spc-6](../../maps/09-planning-host-workflows/README.md#e-strict-plan-compilation--spc-6) | `src/service/plan/intent/coldStartProductionPlan.ts#compileColdStartPlan` | direct · `test/ColdStartProductionPlanCompiler.test.ts` |
| [spc-7](../../maps/09-planning-host-workflows/README.md#e-strict-plan-compilation--spc-7) | `src/service/plan/intent/coldStartProductionPlan.ts#compileColdStartPlan` | 无静态断言绑定 |
| [spc-8](../../maps/09-planning-host-workflows/README.md#e-strict-plan-compilation--spc-8) | `src/service/plan/intent/coldStartProductionPlan.ts#compileColdStartPlan` | direct · `test/ColdStartProductionPlanCompiler.test.ts` |

## 10 知识创作与持久化

以“网络请求设置超时”为例，宿主先提交候选。知识服务检查内容和重复标题，再根据置信度决定初始状态。启用文件存储时，Markdown 保存正文，SQLite 提供查询索引。正式发布和检索可用性还需要分别确认。

配置与契约：`package.json`、`tsconfig.json`、`config/layer-contract.json`、`config/public-api-boundary.json`

消费者：`Alembic/lib/injection/modules/KnowledgeModule.ts`

| 图与证据 | 源码 | 测试 |
| --- | --- | --- |
| [life-pending-staging](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-lifecycle--life-pending-staging) | `src/domain/knowledge/Lifecycle.ts#VALID_TRANSITIONS` | 无静态断言绑定 |
| [life-pending-active](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-lifecycle--life-pending-active) | `src/domain/knowledge/Lifecycle.ts#VALID_TRANSITIONS` | indirect · `test/KnowledgeEntry.test.ts` |
| [life-pending-deprecated](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-lifecycle--life-pending-deprecated) | `src/domain/knowledge/Lifecycle.ts#VALID_TRANSITIONS` | 无静态断言绑定 |
| [life-staging-active](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-lifecycle--life-staging-active) | `src/domain/knowledge/Lifecycle.ts#VALID_TRANSITIONS` | 无静态断言绑定 |
| [life-staging-pending](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-lifecycle--life-staging-pending) | `src/domain/knowledge/Lifecycle.ts#VALID_TRANSITIONS` | 无静态断言绑定 |
| [life-active-evolving](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-lifecycle--life-active-evolving) | `src/domain/knowledge/Lifecycle.ts#VALID_TRANSITIONS` | 无静态断言绑定 |
| [life-active-decaying](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-lifecycle--life-active-decaying) | `src/domain/knowledge/Lifecycle.ts#VALID_TRANSITIONS` | 无静态断言绑定 |
| [life-active-deprecated](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-lifecycle--life-active-deprecated) | `src/domain/knowledge/Lifecycle.ts#VALID_TRANSITIONS` | indirect · `test/KnowledgeEntry.test.ts` |
| [life-evolving-staging](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-lifecycle--life-evolving-staging) | `src/domain/knowledge/Lifecycle.ts#VALID_TRANSITIONS` | 无静态断言绑定 |
| [life-evolving-active](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-lifecycle--life-evolving-active) | `src/domain/knowledge/Lifecycle.ts#VALID_TRANSITIONS` | 无静态断言绑定 |
| [life-evolving-decaying](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-lifecycle--life-evolving-decaying) | `src/domain/knowledge/Lifecycle.ts#VALID_TRANSITIONS` | 无静态断言绑定 |
| [life-decaying-active](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-lifecycle--life-decaying-active) | `src/domain/knowledge/Lifecycle.ts#VALID_TRANSITIONS` | 无静态断言绑定 |
| [life-decaying-deprecated](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-lifecycle--life-decaying-deprecated) | `src/domain/knowledge/Lifecycle.ts#VALID_TRANSITIONS` | 无静态断言绑定 |
| [life-deprecated-pending](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-lifecycle--life-deprecated-pending) | `src/domain/knowledge/Lifecycle.ts#VALID_TRANSITIONS` | indirect · `test/KnowledgeEntry.test.ts` |
| [KW-01](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-create--KW-01) | `src/service/knowledge/KnowledgeService.ts#KnowledgeService` | indirect · `test/KnowledgeServicePersistence.test.ts` |
| [KW-02](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-create--KW-02) | `src/service/knowledge/commitKnowledgeWrite.ts#commitKnowledgeWrite` | indirect · `test/KnowledgeServicePersistence.test.ts` |
| [KW-03](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-create--KW-03) | `src/service/knowledge/commitKnowledgeWrite.ts#commitKnowledgeWrite` | indirect · `test/KnowledgeServicePersistence.test.ts` |
| [KW-04](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-create--KW-04) | `src/service/knowledge/commitKnowledgeWrite.ts#commitKnowledgeWrite` | indirect · `test/KnowledgeServicePersistence.test.ts` |
| [KW-05](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-create--KW-05) | `src/service/knowledge/KnowledgeService.ts#KnowledgeService` | 无静态断言绑定 |
| [KW-06](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-create--KW-06) | `src/service/knowledge/commitKnowledgeWrite.ts#commitKnowledgeWrite` | indirect · `test/KnowledgeServicePersistence.test.ts` |
| [KR-01](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-recovery--KR-01) | `src/service/knowledge/commitKnowledgeWrite.ts#commitKnowledgeWrite` | indirect · `test/KnowledgeServicePersistence.test.ts` |
| [KR-02](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-recovery--KR-02) | `src/service/knowledge/commitKnowledgeWrite.ts#commitKnowledgeWrite` | indirect · `test/KnowledgeServicePersistence.test.ts` |
| [KR-03](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-recovery--KR-03) | `src/service/knowledge/commitKnowledgeWrite.ts#commitKnowledgeWrite` | indirect · `test/KnowledgeServicePersistence.test.ts` |
| [KR-04](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-recovery--KR-04) | `test/support/knowledge-runtime.ts#createKnowledgeRuntime` | indirect · `test/KnowledgeServicePersistence.test.ts` |
| [KR-05](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-recovery--KR-05) | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` | indirect · `test/KnowledgeServicePersistence.test.ts` |
| [KR-06](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-recovery--KR-06) | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` | indirect · `test/KnowledgeServicePersistence.test.ts` |
| [K3-E1](../../maps/10-knowledge-authoring-persistence/README.md#e-r3-authoring-and-sync-effects--K3-E1) | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | indirect · `test/unit/RecipeProductionGateway.test.ts` |
| [K3-E2](../../maps/10-knowledge-authoring-persistence/README.md#e-r3-authoring-and-sync-effects--K3-E2) | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | indirect · `test/unit/RecipeProductionGateway.test.ts` |
| [K3-E3](../../maps/10-knowledge-authoring-persistence/README.md#e-r3-authoring-and-sync-effects--K3-E3) | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | indirect · `test/unit/RecipeProductionGateway.test.ts` |
| [K3-E4](../../maps/10-knowledge-authoring-persistence/README.md#e-r3-authoring-and-sync-effects--K3-E4) | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | indirect · `test/unit/RecipeProductionGateway.test.ts` |
| [K3-E5](../../maps/10-knowledge-authoring-persistence/README.md#e-r3-authoring-and-sync-effects--K3-E5) | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` | indirect · `test/KnowledgeProductizationLifecycle.test.ts` |
| [K3-E6](../../maps/10-knowledge-authoring-persistence/README.md#e-r3-authoring-and-sync-effects--K3-E6) | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` | indirect · `test/KnowledgeProductizationLifecycle.test.ts` |
| [kd-1](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-delete-recovery--kd-1) | `src/service/knowledge/KnowledgeService.ts#KnowledgeService` | direct · `test/KnowledgeServicePersistence.test.ts` |
| [kd-2](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-delete-recovery--kd-2) | `src/service/knowledge/KnowledgeService.ts#KnowledgeService` | direct · `test/KnowledgeServicePersistence.test.ts` |
| [kd-3](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-delete-recovery--kd-3) | `src/service/knowledge/KnowledgeService.ts#KnowledgeService` | direct · `test/KnowledgeServicePersistence.test.ts` |
| [kd-4](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-delete-recovery--kd-4) | `src/service/knowledge/KnowledgeService.ts#KnowledgeService` | direct · `alembic-core-architecture-atlas/probes/persistence-recovery.test.ts` |
| [kd-5](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-delete-recovery--kd-5) | `src/service/knowledge/KnowledgeService.ts#KnowledgeService` | direct · `alembic-core-architecture-atlas/probes/persistence-recovery.test.ts` |
| [kd-6](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-delete-recovery--kd-6) | `src/service/knowledge/commitKnowledgeWrite.ts#commitKnowledgeWrite` | direct · `test/KnowledgeServicePersistence.test.ts` |
| [kd-7](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-delete-recovery--kd-7) | `src/service/knowledge/commitKnowledgeWrite.ts#commitKnowledgeWrite` | direct · `test/KnowledgeServicePersistence.test.ts` |
| [kd-8](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-delete-recovery--kd-8) | `src/service/knowledge/KnowledgeService.ts#KnowledgeService` | direct · `alembic-core-architecture-atlas/probes/persistence-recovery.test.ts` |
| [kd-9](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-delete-recovery--kd-9) | `src/service/knowledge/KnowledgeService.ts#KnowledgeService` | direct · `alembic-core-architecture-atlas/probes/persistence-recovery.test.ts` |
| [kd-10](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-delete-recovery--kd-10) | `src/service/knowledge/KnowledgeService.ts#KnowledgeService` | direct · `alembic-core-architecture-atlas/probes/persistence-recovery.test.ts` |
| [kd-11](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-delete-recovery--kd-11) | `src/service/knowledge/KnowledgeService.ts#KnowledgeService` | direct · `alembic-core-architecture-atlas/probes/persistence-recovery.test.ts` |
| [ks-1](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-sync-post-maintenance--ks-1) | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` | direct · `alembic-core-architecture-atlas/probes/persistence-recovery.test.ts` |
| [ks-2](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-sync-post-maintenance--ks-2) | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` | direct · `alembic-core-architecture-atlas/probes/persistence-recovery.test.ts` |
| [ks-3](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-sync-post-maintenance--ks-3) | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` | direct · `alembic-core-architecture-atlas/probes/persistence-recovery.test.ts` |
| [ks-4](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-sync-post-maintenance--ks-4) | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` | direct · `alembic-core-architecture-atlas/probes/persistence-recovery.test.ts` |
| [ks-5](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-sync-post-maintenance--ks-5) | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` | direct · `test/KnowledgeProductizationLifecycle.test.ts` |
| [ks-6](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-sync-post-maintenance--ks-6) | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` | direct · `alembic-core-architecture-atlas/probes/persistence-recovery.test.ts` |
| [ks-7](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-sync-post-maintenance--ks-7) | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` | direct · `alembic-core-architecture-atlas/probes/persistence-recovery.test.ts` |
| [ks-8](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-sync-post-maintenance--ks-8) | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` | direct · `alembic-core-architecture-atlas/probes/persistence-recovery.test.ts` |
| [ks-9](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-sync-post-maintenance--ks-9) | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` | direct · `alembic-core-architecture-atlas/probes/persistence-recovery.test.ts` |
| [ks-10](../../maps/10-knowledge-authoring-persistence/README.md#e-knowledge-sync-post-maintenance--ks-10) | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` | direct · `alembic-core-architecture-atlas/probes/persistence-recovery.test.ts` |

## 11 检索与RecipeContext

搜索先用关键词或向量找出可能相关的条目，再按身份读取数据库中的当前记录，执行过滤、排序和数量限制。旧向量仍可能指向已经删除的内容，因此命中只提供候选。

配置与契约：`package.json`、`tsconfig.json`、`config/layer-contract.json`、`config/public-api-boundary.json`

消费者：`Alembic/lib/injection/modules/KnowledgeRetrievalModule.ts`

| 图与证据 | 源码 | 测试 |
| --- | --- | --- |
| [RT-01](../../maps/11-retrieval-recipe-context/README.md#e-retrieval-live-truth--RT-01) | `src/service/search/KnowledgeRetrieval.ts#KnowledgeRetrievalPolicy` | direct · `test/KnowledgeRetrievalPolicy.test.ts` |
| [RT-02](../../maps/11-retrieval-recipe-context/README.md#e-retrieval-live-truth--RT-02) | `src/service/search/KnowledgeRetrieval.ts#KnowledgeRetrievalPolicy` | direct · `test/KnowledgeRetrievalPolicy.test.ts` |
| [RT-03](../../maps/11-retrieval-recipe-context/README.md#e-retrieval-live-truth--RT-03) | `src/service/search/KnowledgeRetrieval.ts#KnowledgeRetrievalPolicy` | direct · `test/KnowledgeRetrievalPolicy.test.ts` |
| [RT-04](../../maps/11-retrieval-recipe-context/README.md#e-retrieval-live-truth--RT-04) | `src/service/search/KnowledgeRetrieval.ts#KnowledgeTruthProjector` | indirect · `test/KnowledgeRetrievalPolicy.test.ts` |
| [RT-05](../../maps/11-retrieval-recipe-context/README.md#e-retrieval-live-truth--RT-05) | `src/service/search/KnowledgeRetrieval.ts#KnowledgeRetrievalPolicy` | direct · `test/KnowledgeRetrievalPolicy.test.ts` |
| [RT-06](../../maps/11-retrieval-recipe-context/README.md#e-retrieval-live-truth--RT-06) | `src/service/search/KnowledgeRetrieval.ts#KnowledgeRetrievalPolicy` | direct · `test/KnowledgeRetrievalPolicy.test.ts` |
| [Q3-E1](../../maps/11-retrieval-recipe-context/README.md#e-r3-retrieval-stop-and-degrade--Q3-E1) | `src/service/search/KnowledgeRetrieval.ts#KnowledgeRetrievalPolicy` | indirect · `test/KnowledgeRetrievalPolicy.test.ts` |
| [Q3-E2](../../maps/11-retrieval-recipe-context/README.md#e-r3-retrieval-stop-and-degrade--Q3-E2) | `src/service/search/KnowledgeRetrieval.ts#HybridCandidateRetriever` | indirect · `test/KnowledgeRetrievalPolicy.test.ts` |
| [Q3-E3](../../maps/11-retrieval-recipe-context/README.md#e-r3-retrieval-stop-and-degrade--Q3-E3) | `src/service/search/KnowledgeRetrieval.ts#KnowledgeRetrievalPolicy` | indirect · `test/KnowledgeRetrievalPolicy.test.ts` |
| [Q3-E4](../../maps/11-retrieval-recipe-context/README.md#e-r3-retrieval-stop-and-degrade--Q3-E4) | `src/service/search/KnowledgeRetrieval.ts#KnowledgeRetrievalPolicy` | 无静态断言绑定 |
| [Q3-E5](../../maps/11-retrieval-recipe-context/README.md#e-r3-retrieval-stop-and-degrade--Q3-E5) | `src/service/search/KnowledgeRetrieval.ts#HybridCandidateRetriever` | indirect · `test/KnowledgeRetrievalPolicy.test.ts` |
| [Q3-E6](../../maps/11-retrieval-recipe-context/README.md#e-r3-retrieval-stop-and-degrade--Q3-E6) | `src/service/search/KnowledgeRetrieval.ts#KnowledgeRetrievalPolicy` | indirect · `test/KnowledgeRetrievalPolicy.test.ts` |

## 12 向量与代际

新版向量先写进隔离存储。维护流程核实实际内容和健康状况后，才有资格切换读取入口。切换时还要确认原来可见的那一代没有被另一个任务替换。

配置与契约：`package.json`、`tsconfig.json`、`config/layer-contract.json`、`config/public-api-boundary.json`

消费者：`Alembic/lib/injection/modules/KnowledgeRetrievalModule.ts`

| 图与证据 | 源码 | 测试 |
| --- | --- | --- |
| [VG-01](../../maps/12-vector-generations/README.md#e-vector-generation-visibility--VG-01) | `src/service/vector/RecipeVectorGeneration.ts#RecipeVectorGenerationManager` | direct · `test/RecipeVectorGeneration.test.ts` |
| [VG-02](../../maps/12-vector-generations/README.md#e-vector-generation-visibility--VG-02) | `src/service/vector/RecipeVectorGeneration.ts#RecipeVectorGenerationManager` | direct · `test/RecipeVectorGeneration.test.ts` |
| [VG-03](../../maps/12-vector-generations/README.md#e-vector-generation-visibility--VG-03) | `src/service/vector/RecipeVectorGeneration.ts#RecipeVectorGenerationManager` | direct · `test/RecipeVectorGeneration.test.ts` |
| [VG-04](../../maps/12-vector-generations/README.md#e-vector-generation-visibility--VG-04) | `src/service/vector/RecipeVectorGeneration.ts#RecipeVectorGenerationManager` | direct · `test/RecipeVectorGeneration.test.ts` |
| [VG-05](../../maps/12-vector-generations/README.md#e-vector-generation-visibility--VG-05) | `src/service/vector/RecipeVectorGeneration.ts#RecipeVectorGenerationManager` | direct · `test/RecipeVectorGeneration.test.ts` |
| [VG-06](../../maps/12-vector-generations/README.md#e-vector-generation-visibility--VG-06) | `src/service/vector/RecipeVectorGeneration.ts#RecipeVectorGenerationManager` | direct · `test/RecipeVectorGeneration.test.ts` |
| [VG-07](../../maps/12-vector-generations/README.md#e-vector-generation-visibility--VG-07) | `src/service/vector/RecipeVectorGeneration.ts#RecipeVectorGenerationManager` | direct · `test/RecipeVectorGeneration.test.ts` |
| [VG-08](../../maps/12-vector-generations/README.md#e-vector-generation-visibility--VG-08) | `src/service/vector/RecipeVectorGeneration.ts#RecipeVectorGenerationManager` | direct · `test/RecipeVectorGeneration.test.ts` |
| [V3-E1](../../maps/12-vector-generations/README.md#e-r3-file-index-and-wal--V3-E1) | `src/infrastructure/vector/IndexingPipeline.ts#IndexingPipeline` | 无静态断言绑定 |
| [V3-E2](../../maps/12-vector-generations/README.md#e-r3-file-index-and-wal--V3-E2) | `src/infrastructure/vector/IndexingPipeline.ts#IndexingPipeline` | indirect · `test/VectorPipeline.test.ts` |
| [V3-E3](../../maps/12-vector-generations/README.md#e-r3-file-index-and-wal--V3-E3) | `src/infrastructure/vector/HnswVectorAdapter.ts#HnswVectorAdapter` | indirect · `test/VectorPersistence.test.ts` |
| [V3-E4](../../maps/12-vector-generations/README.md#e-r3-file-index-and-wal--V3-E4) | `src/infrastructure/vector/AsyncPersistence.ts#AsyncPersistence` | indirect · `test/VectorPersistence.test.ts` |
| [V3-E5](../../maps/12-vector-generations/README.md#e-r3-file-index-and-wal--V3-E5) | `src/infrastructure/vector/AsyncPersistence.ts#AsyncPersistence` | indirect · `test/VectorPersistence.test.ts` |
| [V3-E6](../../maps/12-vector-generations/README.md#e-r3-file-index-and-wal--V3-E6) | `src/infrastructure/vector/AsyncPersistence.ts#AsyncPersistence` | indirect · `test/VectorPersistence.test.ts` |
| [V3-E7](../../maps/12-vector-generations/README.md#e-r3-file-index-and-wal--V3-E7) | `src/infrastructure/vector/AsyncPersistence.ts#AsyncPersistence` | indirect · `test/VectorPersistence.test.ts` |

## 13 Guard与反馈

Guard 选择适用于语言和检查范围的规则。规则无法编译或分析器不可用时，要把没有执行的部分与真正检查过的代码分开看。反馈还会比较前后两次报告。

配置与契约：`package.json`、`tsconfig.json`、`config/layer-contract.json`、`config/public-api-boundary.json`

消费者：`Alembic/lib/injection/modules/GuardModule.ts`

| 图与证据 | 源码 | 测试 |
| --- | --- | --- |
| [GD-01](../../maps/13-guard-feedback/README.md#e-guard-audit-feedback--GD-01) | `src/service/guard/GuardCheckEngine.ts#GuardCheckEngine` | indirect · `test/GuardCheckEngine.test.ts` |
| [GD-02](../../maps/13-guard-feedback/README.md#e-guard-audit-feedback--GD-02) | `src/service/guard/GuardCheckEngine.ts#GuardCheckEngine` | indirect · `test/GuardCheckEngine.test.ts` |
| [GD-03](../../maps/13-guard-feedback/README.md#e-guard-audit-feedback--GD-03) | `src/service/guard/GuardCheckEngine.ts#GuardCheckEngine` | indirect · `test/GuardCheckEngine.test.ts` |
| [GD-04](../../maps/13-guard-feedback/README.md#e-guard-audit-feedback--GD-04) | `src/service/guard/GuardCheckEngine.ts#GuardCheckEngine` | 无静态断言绑定 |
| [GD-05](../../maps/13-guard-feedback/README.md#e-guard-audit-feedback--GD-05) | `src/service/guard/GuardFeedbackLoop.ts#GuardFeedbackLoop` | direct · `test/GuardImmuneSystem.test.ts` |
| [GD-06](../../maps/13-guard-feedback/README.md#e-guard-audit-feedback--GD-06) | `src/service/guard/GuardFeedbackLoop.ts#GuardFeedbackLoop` | direct · `test/GuardImmuneSystem.test.ts` |
| [G3-E1](../../maps/13-guard-feedback/README.md#e-r3-guard-uncertainty--G3-E1) | `src/service/guard/GuardCheckEngine.ts#GuardCheckEngine` | 无静态断言绑定 |
| [G3-E2](../../maps/13-guard-feedback/README.md#e-r3-guard-uncertainty--G3-E2) | `src/service/guard/GuardCheckEngine.ts#GuardCheckEngine` | 无静态断言绑定 |
| [G3-E3](../../maps/13-guard-feedback/README.md#e-r3-guard-uncertainty--G3-E3) | `src/service/guard/GuardCheckEngine.ts#GuardCheckEngine` | 无静态断言绑定 |
| [G3-E4](../../maps/13-guard-feedback/README.md#e-r3-guard-uncertainty--G3-E4) | `src/service/guard/UncertaintyCollector.ts#UncertaintyCollector` | 无静态断言绑定 |
| [G3-E5](../../maps/13-guard-feedback/README.md#e-r3-guard-uncertainty--G3-E5) | `src/service/guard/GuardFeedbackLoop.ts#GuardFeedbackLoop` | indirect · `test/GuardImmuneSystem.test.ts` |

## 14 维护与提案

暂存给复核留出时间。晋级时仍要看复核结论和检索条件。状态与时钟会先持久化，发布人和时间等信息随后写入。排查时要辨认失败发生在哪一次写入。

配置与契约：`package.json`、`tsconfig.json`、`config/layer-contract.json`、`config/public-api-boundary.json`

消费者：`Alembic/lib/injection/modules/KnowledgeEvolutionModule.ts`

| 图与证据 | 源码 | 测试 |
| --- | --- | --- |
| [PR-01](../../maps/14-sustain-proposals/README.md#e-proposal-update-and-failure--PR-01) | `src/service/sustain/ProposalExecutor.ts#ProposalExecutor` | indirect · `test/ProposalExecutorBounding.test.ts` |
| [PR-02](../../maps/14-sustain-proposals/README.md#e-proposal-update-and-failure--PR-02) | `src/service/sustain/ProposalExecutor.ts#ProposalExecutor` | 无静态断言绑定 |
| [PR-03](../../maps/14-sustain-proposals/README.md#e-proposal-update-and-failure--PR-03) | `src/service/sustain/ProposalExecutor.ts#ProposalExecutor` | 无静态断言绑定 |
| [PR-04](../../maps/14-sustain-proposals/README.md#e-proposal-update-and-failure--PR-04) | `src/service/sustain/ProposalExecutor.ts#ProposalExecutor` | 无静态断言绑定 |
| [PR-05](../../maps/14-sustain-proposals/README.md#e-proposal-update-and-failure--PR-05) | `src/service/sustain/ProposalExecutor.ts#ProposalExecutor` | 无静态断言绑定 |
| [PR-06](../../maps/14-sustain-proposals/README.md#e-proposal-update-and-failure--PR-06) | `src/service/sustain/ProposalExecutor.ts#ProposalExecutor` | 无静态断言绑定 |
| [L3-E1](../../maps/14-sustain-proposals/README.md#e-r3-staging-two-phase-effects--L3-E1) | `src/service/sustain/StagingManager.ts#StagingManager` | indirect · `test/StagingManager.test.ts` |
| [L3-E2](../../maps/14-sustain-proposals/README.md#e-r3-staging-two-phase-effects--L3-E2) | `src/service/sustain/StagingManager.ts#StagingManager` | indirect · `test/StagingManager.test.ts` |
| [L3-E3](../../maps/14-sustain-proposals/README.md#e-r3-staging-two-phase-effects--L3-E3) | `src/service/sustain/StagingManager.ts#StagingManager` | indirect · `test/StagingManager.test.ts` |
| [L3-E4](../../maps/14-sustain-proposals/README.md#e-r3-staging-two-phase-effects--L3-E4) | `src/service/sustain/StagingManager.ts#StagingManager` | indirect · `test/StagingManager.test.ts` |
| [L3-E5](../../maps/14-sustain-proposals/README.md#e-r3-staging-two-phase-effects--L3-E5) | `src/service/sustain/LifecycleStateMachine.ts#LifecycleStateMachine` | indirect · `test/KnowledgeProductizationLifecycle.test.ts` |
| [L3-E6](../../maps/14-sustain-proposals/README.md#e-r3-staging-two-phase-effects--L3-E6) | `src/service/sustain/StagingManager.ts#StagingManager` | indirect · `test/StagingManager.test.ts` |
| [L3-E7](../../maps/14-sustain-proposals/README.md#e-r3-staging-two-phase-effects--L3-E7) | `src/service/sustain/StagingManager.ts#StagingManager` | 无静态断言绑定 |

## 15 严格生产：事实分母、评审授权与发布恢复

严格生产先核对事实、独立评审和准入凭据。重试时要带回同一份已准备的身份和内容。拿到授权后先检查目标，再决定能否创建。最后还需单独完成覆盖核验和对外发布。

配置与契约：`package.json`、`tsconfig.json`、`config/layer-contract.json`、`config/public-api-boundary.json`

消费者：`Alembic/lib/recipe-pipeline/generate/strict/StrictFactExecutionRuntime.ts`、`Alembic/lib/recipe-pipeline/generate/strict/StrictPrivateCorpusRuntime.ts`、`Alembic/lib/recipe-pipeline/generate/strict/StrictFinalizationRuntime.ts`

| 图与证据 | 源码 | 测试 |
| --- | --- | --- |
| [st-f1](../../maps/15-strict-production-authority/README.md#e-strict-facts--st-f1) | `src/service/production/StrictFactExecution.ts#executeStrictFactScheduleV1` | indirect · `test/StrictFactExecution.test.ts` |
| [st-f2](../../maps/15-strict-production-authority/README.md#e-strict-facts--st-f2) | `src/service/production/StrictFactExecution.ts#executeStrictFactObligation` | indirect · `test/StrictFactExecution.test.ts` |
| [st-f3](../../maps/15-strict-production-authority/README.md#e-strict-facts--st-f3) | `src/service/production/StrictFactExecution.ts#executeStrictDirectFactHarvest` | indirect · `test/StrictFactExecution.test.ts` |
| [st-f4](../../maps/15-strict-production-authority/README.md#e-strict-facts--st-f4) | `src/service/production/StrictFactExecution.ts#executeStrictFactFile` | indirect · `test/StrictFactExecution.test.ts` |
| [st-f5](../../maps/15-strict-production-authority/README.md#e-strict-facts--st-f5) | `src/service/production/StrictFactExecution.ts#executeStrictFactScheduleV1` | indirect · `test/StrictFactExecution.test.ts` |
| [st-a1](../../maps/15-strict-production-authority/README.md#e-strict-authority--st-a1) | `src/service/production/StrictProductionAuthority.ts#createStrictProductionAuthorityReceiptV1` | direct · `test/StrictSemanticEvidenceAuthority.test.ts` |
| [st-a2](../../maps/15-strict-production-authority/README.md#e-strict-authority--st-a2) | `src/service/production/StrictProductionAuthority.ts#createStrictProductionAuthorityReceiptV1` | direct · `test/StrictSemanticEvidenceAuthority.test.ts` |
| [st-a3](../../maps/15-strict-production-authority/README.md#e-strict-authority--st-a3) | `src/service/production/StrictProductionAuthority.ts#createStrictProductionAuthorityReceiptV1` | direct · `test/StrictSemanticEvidenceAuthority.test.ts` |
| [st-a4](../../maps/15-strict-production-authority/README.md#e-strict-authority--st-a4) | `src/service/production/StrictProductionAuthority.ts#createStrictProductionAuthorityReceiptV1` | direct · `test/StrictSemanticEvidenceAuthority.test.ts` |
| [st-a5](../../maps/15-strict-production-authority/README.md#e-strict-authority--st-a5) | `src/service/production/StrictProductionAuthority.ts#createStrictProductionAuthorityReceiptV1` | direct · `test/StrictSemanticEvidenceAuthority.test.ts` |
| [st-a6](../../maps/15-strict-production-authority/README.md#e-strict-authority--st-a6) | `src/service/production/StrictProductionAuthority.ts#createStrictProductionAuthorityReceiptV1` | direct · `test/StrictSemanticEvidenceAuthority.test.ts` |
| [st-a7](../../maps/15-strict-production-authority/README.md#e-strict-authority--st-a7) | `src/service/production/StrictProductionAuthority.ts#createStrictProductionAuthorityReceiptV1` | direct · `test/StrictSemanticEvidenceAuthority.test.ts` |
| [st-r1](../../maps/15-strict-production-authority/README.md#e-strict-recovery--st-r1) | `src/service/production/ProductionPersistenceContracts.ts#rehydratePrivateCorpusRevisionInternal` | indirect · `test/ProductionPersistenceContracts.test.ts` |
| [st-r2](../../maps/15-strict-production-authority/README.md#e-strict-recovery--st-r2) | `src/service/production/ProductionPersistenceContracts.ts#createPrivateCorpusRevisionCheckpointV1` | direct · `test/ProductionPersistenceContracts.test.ts` |
| [st-r3](../../maps/15-strict-production-authority/README.md#e-strict-recovery--st-r3) | `src/service/production/ProductionPersistenceContracts.ts#classifyPublicKnowledgeRouteRecoveryV1` | direct · `test/ProductionPersistenceContracts.test.ts` |
| [st-r4](../../maps/15-strict-production-authority/README.md#e-strict-recovery--st-r4) | `src/service/production/ProductionPersistenceContracts.ts#classifyPublicKnowledgeRouteRecoveryV1` | direct · `test/ProductionPersistenceContracts.test.ts` |
| [st-r5](../../maps/15-strict-production-authority/README.md#e-strict-recovery--st-r5) | `src/service/production/ProductionPersistenceContracts.ts#classifyPublicKnowledgeRouteRecoveryV1` | direct · `test/ProductionPersistenceContracts.test.ts` |
| [st-r6](../../maps/15-strict-production-authority/README.md#e-strict-recovery--st-r6) | `src/service/production/ProductionPersistenceContracts.ts#classifyPublicKnowledgeRouteRecoveryV1` | direct · `test/ProductionPersistenceContracts.test.ts` |
| [st-p1](../../maps/15-strict-production-authority/README.md#e-strict-admission-persistence--st-p1) | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | indirect · `test/StrictPreparedRecipeGateway.test.ts` |
| [st-p1-load](../../maps/15-strict-production-authority/README.md#e-strict-admission-persistence--st-p1-load) | `src/service/knowledge/RecipeProductionGateway.ts#executeStrictCandidateAdmission` | indirect · `test/StrictPreparedRecipeGateway.test.ts` |
| [st-p2](../../maps/15-strict-production-authority/README.md#e-strict-admission-persistence--st-p2) | `src/service/knowledge/RecipeProductionGateway.ts#createStrictAdmissionReceiptFromAdvice` | indirect · `test/StrictPreparedRecipeGateway.test.ts` |
| [st-p3](../../maps/15-strict-production-authority/README.md#e-strict-admission-persistence--st-p3) | `src/service/production/ProductionPersistenceContracts.ts#createStrictG2ReceiptV1` | 无静态断言绑定 |
| [st-p4](../../maps/15-strict-production-authority/README.md#e-strict-admission-persistence--st-p4) | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | indirect · `test/StrictPreparedRecipeGateway.test.ts` |
| [st-p5](../../maps/15-strict-production-authority/README.md#e-strict-admission-persistence--st-p5) | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | indirect · `test/StrictPreparedRecipeGateway.test.ts` |
| [st-p6](../../maps/15-strict-production-authority/README.md#e-strict-admission-persistence--st-p6) | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | direct · `test/StrictPreparedRecipeGateway.test.ts` |
| [st-p7](../../maps/15-strict-production-authority/README.md#e-strict-admission-persistence--st-p7) | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | direct · `test/StrictPreparedRecipeGateway.test.ts` |
| [st-p8](../../maps/15-strict-production-authority/README.md#e-strict-admission-persistence--st-p8) | `src/service/production/ProductionPersistenceContracts.ts#createStrictPersistenceReceiptV1` | direct · `test/ProductionPersistenceContracts.test.ts` |
| [st-c1](../../maps/15-strict-production-authority/README.md#e-strict-final-serving--st-c1) | `src/service/production/ProductionPersistenceContracts.ts#createRefReconciliationReceiptV1` | direct · `test/ProductionPersistenceContracts.test.ts` |
| [st-c2](../../maps/15-strict-production-authority/README.md#e-strict-final-serving--st-c2) | `src/service/production/ProductionPersistenceContracts.ts#createRecipeProductionBindingV1` | direct · `test/ProductionPersistenceContracts.test.ts` |
| [st-c3](../../maps/15-strict-production-authority/README.md#e-strict-final-serving--st-c3) | `src/service/production/ProductionPersistenceContracts.ts#normalizeCandidateCoverageCells` | 无静态断言绑定 |
| [st-c4](../../maps/15-strict-production-authority/README.md#e-strict-final-serving--st-c4) | `src/service/production/ProductionPersistenceContracts.ts#createFinalCoverageBindingReceiptV1` | direct · `test/ProductionPersistenceContracts.test.ts` |
| [st-c5](../../maps/15-strict-production-authority/README.md#e-strict-final-serving--st-c5) | `src/service/production/ProductionPersistenceContracts.ts#createServingSnapshotManifestV1` | direct · `test/ProductionPersistenceContracts.test.ts` |
| [st-c6](../../maps/15-strict-production-authority/README.md#e-strict-final-serving--st-c6) | `src/service/production/ProductionPersistenceContracts.ts#preparePublicKnowledgeRouteV1` | 无静态断言绑定 |
| [sdr-1](../../maps/15-strict-production-authority/README.md#e-strict-durable-review--sdr-1) | `src/service/production/DurableSemanticDispositionReviewAuthority.ts#createAgentSemanticDispositionReviewDurableGatewayV5` | indirect · `test/SharedHarvestSemanticEvidenceAuthority.test.ts` |
| [sdr-2](../../maps/15-strict-production-authority/README.md#e-strict-durable-review--sdr-2) | `src/service/production/DurableSemanticDispositionReviewAuthority.ts#createAgentSemanticDispositionReviewDurableGatewayV5` | indirect · `test/SharedHarvestSemanticEvidenceAuthority.test.ts` |
| [sdr-3](../../maps/15-strict-production-authority/README.md#e-strict-durable-review--sdr-3) | `src/service/production/DurableSemanticDispositionReviewAuthority.ts#createAgentSemanticDispositionReviewDurableGatewayV5` | indirect · `test/SharedHarvestSemanticEvidenceAuthority.test.ts` |
| [sdr-4](../../maps/15-strict-production-authority/README.md#e-strict-durable-review--sdr-4) | `src/service/production/DurableSemanticDispositionReviewAuthority.ts#createAgentSemanticDispositionReviewDurableGatewayV5` | indirect · `test/SharedHarvestSemanticEvidenceAuthority.test.ts` |
| [sdr-5](../../maps/15-strict-production-authority/README.md#e-strict-durable-review--sdr-5) | `src/service/production/DurableSemanticDispositionReviewAuthority.ts#consumeMainSemanticDispositionReviewDurableAttestationV5` | direct · `test/DurableSemanticDispositionFreshProcess.test.ts` |
| [sdr-6](../../maps/15-strict-production-authority/README.md#e-strict-durable-review--sdr-6) | `src/service/production/DurableSemanticDispositionReviewAuthority.ts#consumeMainSemanticDispositionReviewDurableAttestationV5` | direct · `test/DurableSemanticDispositionFreshProcess.test.ts` |
| [sdr-7](../../maps/15-strict-production-authority/README.md#e-strict-durable-review--sdr-7) | `src/service/production/DurableSemanticDispositionReviewAuthority.ts#consumeMainSemanticDispositionReviewDurableAttestationV5` | direct · `test/DurableSemanticDispositionFreshProcess.test.ts` |
| [poc-1](../../maps/15-strict-production-authority/README.md#e-strict-population-cluster-formation--poc-1) | `src/service/production/StrictAnalysisContracts.ts#canonicalizeObservationPopulationV1` | direct · `test/StrictSemanticEvidenceAuthority.test.ts` |
| [poc-2](../../maps/15-strict-production-authority/README.md#e-strict-population-cluster-formation--poc-2) | `src/service/production/StrictAnalysisContracts.ts#canonicalizeObservationPopulationV1` | direct · `test/StrictSemanticEvidenceAuthority.test.ts` |
| [poc-3](../../maps/15-strict-production-authority/README.md#e-strict-population-cluster-formation--poc-3) | `src/service/production/StrictAnalysisContracts.ts#canonicalizeObservationPopulationV1` | direct · `test/StrictSemanticEvidenceAuthority.test.ts` |
| [poc-4](../../maps/15-strict-production-authority/README.md#e-strict-population-cluster-formation--poc-4) | `src/service/production/StrictAnalysisContracts.ts#canonicalizeKnowledgeClustersV1` | direct · `test/StrictAnalysisProductionContracts.test.ts` |
| [poc-5](../../maps/15-strict-production-authority/README.md#e-strict-population-cluster-formation--poc-5) | `src/service/production/StrictAnalysisContracts.ts#canonicalizeKnowledgeClustersV1` | direct · `test/StrictAnalysisProductionContracts.test.ts` |
| [poc-6](../../maps/15-strict-production-authority/README.md#e-strict-population-cluster-formation--poc-6) | `src/service/production/StrictAnalysisContracts.ts#canonicalizeKnowledgeClustersV1` | direct · `test/StrictAnalysisProductionContracts.test.ts` |
| [poc-7](../../maps/15-strict-production-authority/README.md#e-strict-population-cluster-formation--poc-7) | `src/service/production/StrictAnalysisContracts.ts#canonicalizeKnowledgeClustersV1` | direct · `test/StrictAnalysisProductionContracts.test.ts` |
| [ifc-1](../../maps/15-strict-production-authority/README.md#e-strict-induction-falsification-formation--ifc-1) | `src/service/production/StrictAnalysisContracts.ts#createInductionReceiptV1` | direct · `test/StrictAnalysisProductionContracts.test.ts` |
| [ifc-2](../../maps/15-strict-production-authority/README.md#e-strict-induction-falsification-formation--ifc-2) | `src/service/production/StrictAnalysisContracts.ts#createInductionReceiptV1` | direct · `test/StrictAnalysisProductionContracts.test.ts` |
| [ifc-3](../../maps/15-strict-production-authority/README.md#e-strict-induction-falsification-formation--ifc-3) | `src/service/production/StrictAnalysisContracts.ts#createInductionReceiptV1` | direct · `test/StrictAnalysisProductionContracts.test.ts` |
| [ifc-4](../../maps/15-strict-production-authority/README.md#e-strict-induction-falsification-formation--ifc-4) | `src/service/production/StrictAnalysisContracts.ts#createFalsificationReceiptV1` | 无静态断言绑定 |
| [ifc-5](../../maps/15-strict-production-authority/README.md#e-strict-induction-falsification-formation--ifc-5) | `src/service/production/StrictAnalysisContracts.ts#createFalsificationReceiptV1` | direct · `test/StrictSemanticEvidenceAuthority.test.ts` |
| [ifc-6](../../maps/15-strict-production-authority/README.md#e-strict-induction-falsification-formation--ifc-6) | `src/service/production/StrictAnalysisContracts.ts#createFalsificationReceiptV1` | direct · `test/StrictSemanticEvidenceAuthority.test.ts` |
| [ifc-7](../../maps/15-strict-production-authority/README.md#e-strict-induction-falsification-formation--ifc-7) | `src/service/production/StrictAnalysisContracts.ts#createFalsificationReceiptV1` | 无静态断言绑定 |
| [ifc-8](../../maps/15-strict-production-authority/README.md#e-strict-induction-falsification-formation--ifc-8) | `src/service/production/StrictAnalysisContracts.ts#createFalsificationReceiptV1` | direct · `test/StrictSemanticEvidenceAuthority.test.ts` |
| [ifc-9](../../maps/15-strict-production-authority/README.md#e-strict-induction-falsification-formation--ifc-9) | `src/service/production/StrictAnalysisContracts.ts#decideFalsificationVerdict` | indirect · `test/StrictSemanticEvidenceAuthority.test.ts` |
| [ifc-10](../../maps/15-strict-production-authority/README.md#e-strict-induction-falsification-formation--ifc-10) | `src/service/production/StrictAnalysisContracts.ts#decideFalsificationVerdict` | indirect · `test/StrictSemanticEvidenceAuthority.test.ts` |
| [pr-1](../../maps/15-strict-production-authority/README.md#e-strict-prepared-replay--pr-1) | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | direct · `test/StrictPreparedRecipeGateway.test.ts` |
| [pr-2](../../maps/15-strict-production-authority/README.md#e-strict-prepared-replay--pr-2) | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | direct · `test/StrictPreparedRecipeGateway.test.ts` |
| [pr-3](../../maps/15-strict-production-authority/README.md#e-strict-prepared-replay--pr-3) | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | direct · `test/StrictPreparedRecipeGateway.test.ts` |
| [pr-4](../../maps/15-strict-production-authority/README.md#e-strict-prepared-replay--pr-4) | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | direct · `test/StrictPreparedRecipeGateway.test.ts` |
| [pr-5](../../maps/15-strict-production-authority/README.md#e-strict-prepared-replay--pr-5) | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | direct · `test/StrictPreparedRecipeGateway.test.ts` |
| [pr-6](../../maps/15-strict-production-authority/README.md#e-strict-prepared-replay--pr-6) | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | direct · `test/StrictPreparedRecipeGateway.test.ts` |
| [pr-7](../../maps/15-strict-production-authority/README.md#e-strict-prepared-replay--pr-7) | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | direct · `test/StrictPreparedRecipeGateway.test.ts` |
| [pr-8](../../maps/15-strict-production-authority/README.md#e-strict-prepared-replay--pr-8) | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | direct · `test/StrictPreparedRecipeGateway.test.ts` |
| [pr-9](../../maps/15-strict-production-authority/README.md#e-strict-prepared-replay--pr-9) | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | direct · `test/StrictPreparedRecipeGateway.test.ts` |
| [pr-10](../../maps/15-strict-production-authority/README.md#e-strict-prepared-replay--pr-10) | `src/service/knowledge/RecipeProductionGateway.ts#assertPreparedRecipeInspection` | indirect · `test/StrictPreparedRecipeGateway.test.ts` |
| [pr-11](../../maps/15-strict-production-authority/README.md#e-strict-prepared-replay--pr-11) | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | direct · `test/StrictPreparedRecipeGateway.test.ts` |
| [pr-12](../../maps/15-strict-production-authority/README.md#e-strict-prepared-replay--pr-12) | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | direct · `test/StrictPreparedRecipeGateway.test.ts` |
| [pr-13](../../maps/15-strict-production-authority/README.md#e-strict-prepared-replay--pr-13) | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | direct · `test/StrictPreparedRecipeGateway.test.ts` |
| [wc-1](../../maps/15-strict-production-authority/README.md#e-strict-wal-checkpoint--wc-1) | `src/service/production/ProductionPersistenceContracts.ts#createPrivateCorpusRevisionCheckpointV1` | direct · `test/ProductionPersistenceContracts.test.ts` |
| [wc-2](../../maps/15-strict-production-authority/README.md#e-strict-wal-checkpoint--wc-2) | `src/service/production/ProductionPersistenceContracts.ts#createPrivateCorpusRevisionCheckpointV1` | direct · `test/ProductionPersistenceContracts.test.ts` |
| [wc-3](../../maps/15-strict-production-authority/README.md#e-strict-wal-checkpoint--wc-3) | `src/service/production/ProductionPersistenceContracts.ts#createPrivateCorpusRevisionCheckpointV1` | direct · `alembic-core-architecture-atlas/probes/persistence-recovery.test.ts` |
| [wc-4](../../maps/15-strict-production-authority/README.md#e-strict-wal-checkpoint--wc-4) | `src/service/production/ProductionPersistenceContracts.ts#createPrivateCorpusRevisionCheckpointV1` | direct · `test/ProductionPersistenceContracts.test.ts` |
| [wc-5](../../maps/15-strict-production-authority/README.md#e-strict-wal-checkpoint--wc-5) | `src/service/production/ProductionPersistenceContracts.ts#createPrivateCorpusRevisionCheckpointV1` | direct · `alembic-core-architecture-atlas/probes/persistence-recovery.test.ts` |
| [wc-6](../../maps/15-strict-production-authority/README.md#e-strict-wal-checkpoint--wc-6) | `src/service/production/ProductionPersistenceContracts.ts#createPrivateCorpusRevisionCheckpointV1` | direct · `test/ProductionPersistenceContracts.test.ts` |
| [wc-7](../../maps/15-strict-production-authority/README.md#e-strict-wal-checkpoint--wc-7) | `src/service/production/ProductionPersistenceContracts.ts#createPrivateCorpusRevisionCheckpointV1` | direct · `alembic-core-architecture-atlas/probes/persistence-recovery.test.ts` |
| [wc-8](../../maps/15-strict-production-authority/README.md#e-strict-wal-checkpoint--wc-8) | `src/service/production/ProductionPersistenceContracts.ts#createPrivateCorpusRevisionCheckpointV1` | direct · `alembic-core-architecture-atlas/probes/persistence-recovery.test.ts` |
| [wc-9](../../maps/15-strict-production-authority/README.md#e-strict-wal-checkpoint--wc-9) | `src/service/production/ProductionPersistenceContracts.ts#validatePrivateCorpusRevisionCheckpointV1` | direct · `test/ProductionPersistenceContracts.test.ts` |

## 16 运行时契约与观测

持久化作业有自己的状态，事件负责通知观察者。一个任务结束后仍可能收到异步完成回调。写入时重新检查终态，避免后到的通知覆盖已经确认的结果。

配置与契约：`package.json`、`tsconfig.json`、`config/layer-contract.json`、`config/public-api-boundary.json`

消费者：`Alembic/lib/injection/modules/InfraModule.ts`、`Alembic/lib/injection/modules/SignalModule.ts`

| 图与证据 | 源码 | 测试 |
| --- | --- | --- |
| [JB-01](../../maps/16-runtime-events-lifecycle/README.md#e-job-terminal-protection--JB-01) | `src/daemon/JobStore.ts#JobStore` | direct · `test/JobStore.test.ts` |
| [JB-02](../../maps/16-runtime-events-lifecycle/README.md#e-job-terminal-protection--JB-02) | `src/daemon/JobStore.ts#JobStore` | direct · `test/JobStore.test.ts` |
| [JB-03](../../maps/16-runtime-events-lifecycle/README.md#e-job-terminal-protection--JB-03) | `src/daemon/JobStore.ts#JobStore` | direct · `test/JobStore.test.ts` |
| [JB-04](../../maps/16-runtime-events-lifecycle/README.md#e-job-terminal-protection--JB-04) | `src/daemon/JobStore.ts#JobStore` | direct · `test/JobStore.test.ts` |
| [JB-05](../../maps/16-runtime-events-lifecycle/README.md#e-job-terminal-protection--JB-05) | `src/daemon/JobStore.ts#JobStore` | direct · `test/JobStore.test.ts` |
| [JB-06](../../maps/16-runtime-events-lifecycle/README.md#e-job-terminal-protection--JB-06) | `src/daemon/JobStore.ts#JobStore` | direct · `test/JobStore.test.ts` |
| [EV-01](../../maps/16-runtime-events-lifecycle/README.md#e-events-signals-waiting--EV-01) | `src/infrastructure/signal/SignalBridge.ts#SignalBridge` | direct · `test/SignalPersistence.test.ts` |
| [EV-02](../../maps/16-runtime-events-lifecycle/README.md#e-events-signals-waiting--EV-02) | `src/infrastructure/signal/SignalBridge.ts#SignalBridge` | direct · `test/SignalPersistence.test.ts` |
| [EV-03](../../maps/16-runtime-events-lifecycle/README.md#e-events-signals-waiting--EV-03) | `src/infrastructure/event/EventBus.ts#EventBus` | indirect · `test/EventBus.test.ts` |
| [EV-04](../../maps/16-runtime-events-lifecycle/README.md#e-events-signals-waiting--EV-04) | `src/infrastructure/event/EventBus.ts#EventBus` | indirect · `test/EventBus.test.ts` |
| [R3-E1](../../maps/16-runtime-events-lifecycle/README.md#e-r3-shutdown-resource-ownership--R3-E1) | `src/shared/shutdown.ts#ShutdownCoordinator` | 无静态断言绑定 |
| [R3-E2](../../maps/16-runtime-events-lifecycle/README.md#e-r3-shutdown-resource-ownership--R3-E2) | `src/shared/shutdown.ts#ShutdownCoordinator` | 无静态断言绑定 |
| [R3-E3](../../maps/16-runtime-events-lifecycle/README.md#e-r3-shutdown-resource-ownership--R3-E3) | `src/shared/shutdown.ts#ShutdownCoordinator` | 无静态断言绑定 |
| [R3-E4](../../maps/16-runtime-events-lifecycle/README.md#e-r3-shutdown-resource-ownership--R3-E4) | `src/shared/shutdown.ts#ShutdownCoordinator` | 无静态断言绑定 |
| [R3-E5](../../maps/16-runtime-events-lifecycle/README.md#e-r3-shutdown-resource-ownership--R3-E5) | `src/shared/shutdown.ts#ShutdownCoordinator` | 无静态断言绑定 |

## 17 契约、工具与验证

调用方先看包的 exports，再查公开入口策略。还要检查构建后打包清单是否带上目标文件。当前 Core 要求 Node.js ≥ 26.13.1，CI 和发布流程都选择 Node 26。Atlas 有独立的构建和验证命令。

配置与契约：`config/space-allowed-edges.json`、`.github/workflows/ci.yml`、`.github/workflows/release.yml`、`.nvmrc`、`package.json`、`tsconfig.json`、`config/layer-contract.json`、`config/public-api-boundary.json`

消费者：`AlembicAgent/config/core-import-boundary.json`

| 图与证据 | 源码 | 测试 |
| --- | --- | --- |
| [CT-01](../../maps/17-contracts-tooling-verification/README.md#e-verification-authority-inputs--CT-01) | `scripts/public-api-boundary-policy.mjs#loadPublicApiBoundaryPolicy` | 无静态断言绑定 |
| [CT-02](../../maps/17-contracts-tooling-verification/README.md#e-verification-authority-inputs--CT-02) | `scripts/check-public-api-boundary.mjs#buildReport` | 无静态断言绑定 |
| [CT-03](../../maps/17-contracts-tooling-verification/README.md#e-verification-authority-inputs--CT-03) | `scripts/check-public-api-boundary.mjs#buildReport` | 无静态断言绑定 |
| [CT-04](../../maps/17-contracts-tooling-verification/README.md#e-verification-authority-inputs--CT-04) | `scripts/check-public-api-boundary.mjs#main` | 无静态断言绑定 |
| [CT-05](../../maps/17-contracts-tooling-verification/README.md#e-verification-authority-inputs--CT-05) | `scripts/lint-layer-contract.mjs#main` | 无静态断言绑定 |
| [CT-06](../../maps/17-contracts-tooling-verification/README.md#e-verification-authority-inputs--CT-06) | `scripts/lint-layer-contract.mjs#main` | 无静态断言绑定 |
| [CI-01](../../maps/17-contracts-tooling-verification/README.md#e-consumer-import-verification--CI-01) | `scripts/lint-consumer-core-imports.mjs#scanConsumerCoreImports` | direct · `test/ConsumerImportScannerMultiline.test.ts` |
| [CI-02](../../maps/17-contracts-tooling-verification/README.md#e-consumer-import-verification--CI-02) | `scripts/lint-consumer-core-imports.mjs#scanConsumerCoreImports` | direct · `test/ConsumerImportScannerMultiline.test.ts` |
| [CI-03](../../maps/17-contracts-tooling-verification/README.md#e-consumer-import-verification--CI-03) | `scripts/lint-consumer-core-imports.mjs#analyzeReferences` | indirect · `test/ConsumerImportScannerMultiline.test.ts` |
| [CI-04](../../maps/17-contracts-tooling-verification/README.md#e-consumer-import-verification--CI-04) | `scripts/lint-consumer-core-imports.mjs#scanConsumerCoreImports` | direct · `test/ConsumerImportScannerMultiline.test.ts` |
| [r3-release-pack](../../maps/17-contracts-tooling-verification/README.md#e-r3-release-readiness-gates--r3-release-pack) | `scripts/check-release-readiness.mjs#buildReport` | 无静态断言绑定 |
| [r3-release-metadata](../../maps/17-contracts-tooling-verification/README.md#e-r3-release-readiness-gates--r3-release-metadata) | `scripts/check-release-readiness.mjs#buildReport` | 无静态断言绑定 |
| [r3-release-entries](../../maps/17-contracts-tooling-verification/README.md#e-r3-release-readiness-gates--r3-release-entries) | `scripts/check-release-readiness.mjs#buildReport` | 无静态断言绑定 |
| [r3-release-exports](../../maps/17-contracts-tooling-verification/README.md#e-r3-release-readiness-gates--r3-release-exports) | `scripts/check-release-readiness.mjs#buildReport` | 无静态断言绑定 |
| [r3-release-merge](../../maps/17-contracts-tooling-verification/README.md#e-r3-release-readiness-gates--r3-release-merge) | `scripts/check-release-readiness.mjs#buildReport` | 无静态断言绑定 |
| [r3-release-exit](../../maps/17-contracts-tooling-verification/README.md#e-r3-release-readiness-gates--r3-release-exit) | `scripts/check-release-readiness.mjs#<module>` | 无静态断言绑定 |
