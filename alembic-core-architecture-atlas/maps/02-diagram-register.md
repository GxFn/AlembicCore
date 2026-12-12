# 图谱登记

由同页正典与静态导入选择集生成。所有 F0 都是明确选择集，不声称展示完整仓库图。

| 图 ID | 问题视图 | 专题 | 节点 / 边 |
| --- | --- | --- | --- |
| `core-package-facades` | A0：从包入口找到负责的服务 | [01](01-overall-package-boundaries/README.md) | 4 / 3 |
| `r3-core-recovery-owners` | R0：失败后由谁继续 | [01](01-overall-package-boundaries/README.md) | 6 / 3 |
| `dependencies-01` | F0：文件依赖精选 · 静态关系 | [01](01-overall-package-boundaries/README.md) | 4 / 3 |
| `workspace-write-coordinate` | V0：先定位，再检查写入范围 | [02](02-workspace-config-io/README.md) | 6 / 5 |
| `writezone-cross-device-move` | R0：跨磁盘移动为何要分两步 | [02](02-workspace-config-io/README.md) | 5 / 4 |
| `dependencies-02` | F0：文件依赖精选 · 静态关系 | [02](02-workspace-config-io/README.md) | 10 / 10 |
| `database-open-and-bind` | F1：连接何时可以交给仓储 | [03](03-database-and-repositories/README.md) | 6 / 5 |
| `migration-replay-state` | R0：重启后如何避免重复迁移 | [03](03-database-and-repositories/README.md) | 4 / 3 |
| `knowledge-uow-partial-compensation` | R0：文件和数据库不能一起回滚 | [03](03-database-and-repositories/README.md) | 6 / 5 |
| `dependencies-03` | F0：文件依赖精选 · 静态关系 | [03](03-database-and-repositories/README.md) | 10 / 14 |
| `syntax-evidence-and-tree` | F1：一次解析能提供哪些信息 | [04](04-syntax-facts-linking/README.md) | 4 / 3 |
| `import-binding-resolution` | F1：沿导入找到实现 | [04](04-syntax-facts-linking/README.md) | 4 / 3 |
| `syntax-partial-propagation` | F1：空结果和未完成有什么不同 | [04](04-syntax-facts-linking/README.md) | 6 / 5 |
| `dependencies-04` | F0：文件依赖精选 · 静态关系 | [04](04-syntax-facts-linking/README.md) | 9 / 12 |
| `discovery-choice` | V0：多种发现器如何选择 | [05](05-discovery-and-intelligence/README.md) | 4 / 3 |
| `framework-to-rules` | F1：从依赖清单选择规则 | [05](05-discovery-and-intelligence/README.md) | 5 / 4 |
| `discoverer-session-reader-and-cancel` | R0：为什么取消后还需要等待 | [05](05-discovery-and-intelligence/README.md) | 6 / 5 |
| `dependencies-05` | F0：文件依赖精选 · 静态关系 | [05](05-discovery-and-intelligence/README.md) | 6 / 5 |
| `pc-request` | F1：请求怎样变成带出处的结果 | [06](06-project-context/README.md) | 5 / 4 |
| `pc-session` | S0：同一批查询如何结束 | [06](06-project-context/README.md) | 6 / 8 |
| `pc-handler-facts` | F1：符号和调用如何对应 | [06](06-project-context/README.md) | 6 / 6 |
| `dependencies-06` | F0：文件依赖精选 · 静态关系 | [06](06-project-context/README.md) | 10 / 13 |
| `sg-build` | F1：新的一代如何产生 | [07](07-source-graph/README.md) | 6 / 5 |
| `sg-refresh` | R0：启动时是否需要重建 | [07](07-source-graph/README.md) | 5 / 5 |
| `sg-evidence` | V0：从引用回到当前正文 | [07](07-source-graph/README.md) | 5 / 4 |
| `sg-partial-conservation` | S0：未改文件的分析缺口仍然存在 | [07](07-source-graph/README.md) | 7 / 7 |
| `dependencies-07` | F0：文件依赖精选 · 静态关系 | [07](07-source-graph/README.md) | 9 / 16 |
| `certified-capture-freeze` | V0：什么时候能冻结输入 | [08](08-certified-project-facts/README.md) | 6 / 5 |
| `certified-durable-consumption` | R0：保存与消费是两次操作 | [08](08-certified-project-facts/README.md) | 6 / 5 |
| `foundation-lease-state-and-replay` | S0：谁可以在中断后接手 | [08](08-certified-project-facts/README.md) | 5 / 5 |
| `dependencies-08` | F0：文件依赖精选 · 静态关系 | [08](08-certified-project-facts/README.md) | 8 / 11 |
| `hw-packet` | F1：如何把源码线索交给宿主 | [09](09-planning-host-workflows/README.md) | 5 / 4 |
| `hw-session` | S0：进度如何跨会话保留 | [09](09-planning-host-workflows/README.md) | 5 / 4 |
| `hw-checkpoints` | R0：清理的两个前提 | [09](09-planning-host-workflows/README.md) | 5 / 4 |
| `hw-plan-modes` | F1：全量和增量计划差在哪里 | [09](09-planning-host-workflows/README.md) | 7 / 7 |
| `strict-plan-compilation` | F1：严格计划为什么会被拒绝 | [09](09-planning-host-workflows/README.md) | 9 / 8 |
| `dependencies-09` | F0：文件依赖精选 · 静态关系 | [09](09-planning-host-workflows/README.md) | 4 / 2 |
| `knowledge-lifecycle` | S0：候选怎样成为正式知识 | [10](10-knowledge-authoring-persistence/README.md) | 6 / 14 |
| `knowledge-create` | F1：为什么先写文件再建索引 | [10](10-knowledge-authoring-persistence/README.md) | 6 / 6 |
| `knowledge-recovery` | R0：在哪一步失败，决定怎样恢复 | [10](10-knowledge-authoring-persistence/README.md) | 7 / 6 |
| `r3-authoring-and-sync-effects` | A1：校验、创建和后续维护各确认什么 | [10](10-knowledge-authoring-persistence/README.md) | 8 / 6 |
| `knowledge-delete-recovery` | R0：删除失败后先确认主记录是否存在 | [10](10-knowledge-authoring-persistence/README.md) | 10 / 11 |
| `knowledge-sync-post-maintenance` | R0：同步返回后还要看哪份报告 | [10](10-knowledge-authoring-persistence/README.md) | 9 / 10 |
| `markdown-identity` | F1：文件同名，能直接覆盖吗？ | [10](10-knowledge-authoring-persistence/README.md) | 8 / 7 |
| `dependencies-10` | F0：文件依赖精选 · 静态关系 | [10](10-knowledge-authoring-persistence/README.md) | 9 / 9 |
| `retrieval-live-truth` | F1：候选如何变成可用结果 | [11](11-retrieval-recipe-context/README.md) | 6 / 6 |
| `r3-retrieval-stop-and-degrade` | R0：有一路失败时还能回答吗？ | [11](11-retrieval-recipe-context/README.md) | 7 / 6 |
| `rank-after-readback` | F1：为什么原始第一名会消失？ | [11](11-retrieval-recipe-context/README.md) | 9 / 8 |
| `dependencies-11` | F0：文件依赖精选 · 静态关系 | [11](11-retrieval-recipe-context/README.md) | 5 / 4 |
| `vector-generation-visibility` | S0：切换前检查什么 | [12](12-vector-generations/README.md) | 8 / 8 |
| `r3-file-index-and-wal` | R0：中途崩溃后从哪里继续 | [12](12-vector-generations/README.md) | 8 / 7 |
| `dependencies-12` | F0：文件依赖精选 · 静态关系 | [12](12-vector-generations/README.md) | 9 / 18 |
| `guard-audit-feedback` | F1：一次检查会经过哪些范围 | [13](13-guard-feedback/README.md) | 7 / 6 |
| `r3-guard-uncertainty` | R0：一次违规消失能说明什么 | [13](13-guard-feedback/README.md) | 7 / 5 |
| `guard-source-selection` | F1：同一数据库，为何加载的规则不同？ | [13](13-guard-feedback/README.md) | 8 / 8 |
| `dependencies-13` | F0：文件依赖精选 · 静态关系 | [13](13-guard-feedback/README.md) | 10 / 18 |
| `proposal-update-and-failure` | R0：一次更新会走向哪里？ | [14](14-sustain-proposals/README.md) | 8 / 9 |
| `r3-staging-two-phase-effects` | R0：暂存期结束后，发布还差哪一步？ | [14](14-sustain-proposals/README.md) | 8 / 8 |
| `comparison-pool` | F1：一条新约定究竟和谁比较？ | [14](14-sustain-proposals/README.md) | 10 / 12 |
| `proposal-budget` | F1：为什么待定提案没有被清理？ | [14](14-sustain-proposals/README.md) | 8 / 7 |
| `dependencies-14` | F0：文件依赖精选 · 静态关系 | [14](14-sustain-proposals/README.md) | 10 / 16 |
| `strict-facts` | F1：计划里的问题都回答了吗？ | [15](15-strict-production-authority/README.md) | 6 / 5 |
| `strict-authority` | V0：谁作出判断，谁负责核对？ | [15](15-strict-production-authority/README.md) | 7 / 7 |
| `strict-recovery` | R0：中断后先分清要恢复什么 | [15](15-strict-production-authority/README.md) | 8 / 6 |
| `strict-admission-persistence` | F1：两轮评审之间为什么还要查重？ | [15](15-strict-production-authority/README.md) | 10 / 9 |
| `strict-final-serving` | V0：怎样判断可以交付的集合完整？ | [15](15-strict-production-authority/README.md) | 7 / 6 |
| `strict-durable-review` | F1：换一个进程怎样复核评审？ | [15](15-strict-production-authority/README.md) | 8 / 7 |
| `strict-population-cluster-formation` | V0：只有成功样本够吗？ | [15](15-strict-production-authority/README.md) | 8 / 7 |
| `strict-induction-falsification-formation` | V0：没有找到反例，还是没有查完？ | [15](15-strict-production-authority/README.md) | 10 / 10 |
| `strict-prepared-replay` | R0：重复提交会不会多写一条？ | [15](15-strict-production-authority/README.md) | 10 / 13 |
| `strict-wal-checkpoint` | R0：数据库已提交，为何仍不能签发摘要？ | [15](15-strict-production-authority/README.md) | 9 / 9 |
| `dependencies-15` | F0：文件依赖精选 · 静态关系 | [15](15-strict-production-authority/README.md) | 9 / 17 |
| `job-terminal-protection` | S0：为什么终态要受到保护？ | [16](16-runtime-events-lifecycle/README.md) | 6 / 7 |
| `events-signals-waiting` | F1：发出事件和等到处理结束有何不同？ | [16](16-runtime-events-lifecycle/README.md) | 5 / 4 |
| `r3-shutdown-resource-ownership` | R0：关闭资源时怎样处理错误？ | [16](16-runtime-events-lifecycle/README.md) | 6 / 5 |
| `dependencies-16` | F0：文件依赖精选 · 静态关系 | [16](16-runtime-events-lifecycle/README.md) | 8 / 6 |
| `verification-authority-inputs` | E0：入口可见和层次合法是两件事 | [17](17-contracts-tooling-verification/README.md) | 7 / 6 |
| `consumer-import-verification` | E0：外层仓库能使用这个入口吗？ | [17](17-contracts-tooling-verification/README.md) | 5 / 4 |
| `r3-release-readiness-gates` | E0：打包时最后核对什么？ | [17](17-contracts-tooling-verification/README.md) | 7 / 6 |
| `dependencies-17` | F0：文件依赖精选 · 静态关系 | [17](17-contracts-tooling-verification/README.md) | 2 / 1 |
