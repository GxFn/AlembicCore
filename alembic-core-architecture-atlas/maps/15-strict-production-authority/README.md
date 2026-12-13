---
topicId: "15"
title: 严格评审与发布
question: 通过评审后，为什么还不能对外发布？
compare:
  - id: case-15-1
    title: 在授权通过后，检查目标看到了什么？
    choices:
      - when: 记录完全一致
        result: 复用原有写入
        why: 已存在的记录与准备内容逐项匹配时，无需再创建一次。
        edge: strict-prepared-replay/pr-4
      - when: 记录缺失
        result: 按固定身份创建
        why: 授权有效且明确不存在才写入。返回后还须再次检查实际记录。
        edge: strict-prepared-replay/pr-5
      - when: 记录内容冲突
        result: 停止，保留现场
        why: 相同 ID 无法替代内容与身份核验。出现分歧时不会覆盖已有记录。
        edge: strict-prepared-replay/pr-10
  - id: case-15-2
    title: SQLite 已提交，能签发主文件摘要了吗？
    choices:
      - when: 检查点被读取者阻挡
        result: 暂不能签发
        why: FULL 返回 busy 或日志帧尚未全部写回时，已提交的数据仍在。由持有者释放读取事务。
        edge: strict-wal-checkpoint/wc-2
      - when: 已追赶且校验通过
        result: 可以绑定主文件摘要
        why: 使用同一上下文显式重试，核对外键、主文件字节和初始化凭据，再生成检查点回执。
        edge: strict-wal-checkpoint/wc-8
sourcePaths:
  - src/service/knowledge/KnowledgeService.ts
  - src/service/knowledge/RecipeProductionGateway.ts
  - src/service/plan/intent/coldStartProductionPlan.ts
  - src/service/production/DurableSemanticDispositionReviewAuthority.ts
  - src/service/production/PrivateCorpusRevisionResolver.ts
  - src/service/production/ProductionActorIdentity.ts
  - src/service/production/ProductionPersistenceContracts.ts
  - src/service/production/SemanticDispositionReviewExecution.ts
  - src/service/production/StrictAnalysisContracts.ts
  - src/service/production/StrictFactExecution.ts
  - src/service/production/StrictFactExecutionReceipt.ts
  - src/service/production/StrictProductionAuthority.ts
testPaths:
  - test/DurableSemanticDispositionFreshProcess.test.ts
  - test/ProductionPersistenceContracts.test.ts
  - test/SharedHarvestSemanticEvidenceAuthority.test.ts
  - test/StrictAnalysisProductionContracts.test.ts
  - test/StrictFactExecution.test.ts
  - test/StrictPreparedRecipeGateway.test.ts
  - test/StrictSemanticEvidenceAuthority.test.ts
  - alembic-core-architecture-atlas/probes/persistence-recovery.test.ts
consumerRefs:
  - repository: Alembic
    path: lib/recipe-pipeline/generate/strict/StrictFactExecutionRuntime.ts
    excerpt: const executed = await executeStrictFactScheduleV1({
    meaning: Main真实消费Core完整事实执行入口。
  - repository: Alembic
    path: lib/recipe-pipeline/generate/strict/StrictPrivateCorpusRuntime.ts
    excerpt: ": await initializePrivateCorpusRevisionV1(input.baseResolver, {"
    meaning: Main在新建与rehydrate私有revision之间明确选择。
  - repository: Alembic
    path: lib/recipe-pipeline/generate/strict/StrictFinalizationRuntime.ts
    excerpt: const preparedPublicRoute = preparePublicKnowledgeRouteV1({
    meaning: Main消费准备好的canonical route后承担外层安装和切换。
  - repository: Alembic
    path: lib/recipe-pipeline/generate/strict/StrictPrivateCorpusRuntime.ts
    excerpt: "knowledgeService: options.knowledgeService,"
    meaning: Main注入真实KnowledgeService；inspection查询repository、检查部分字段/Markdown及文件存在，返回预期dbHash/fileHash而非此处完整重算。此接线不升级V08内存合同为真实落盘证明。
  - repository: Alembic
    path: lib/recipe-pipeline/generate/strict/StrictPrivateCorpusRuntime.ts
    excerpt: const persisted = await context.gateway.persistPreparedReviewedCandidate(
    meaning: Main实际按draft G1/Admission/G2/prepared和journalToken调用持久入口。
  - repository: Alembic
    path: lib/recipe-pipeline/generate/strict/StrictPrivateCorpusRuntime.ts
    excerpt: "actualRecipeId: persisted.recipe.id,"
    meaning: Main将Gateway实际结果交给createStrictPersistenceReceiptV1，再构造refs与production binding；不是Gateway自动签该receipt。
  - repository: Alembic
    path: lib/recipe-pipeline/generate/strict/StrictFinalizationRuntime.ts
    excerpt: const finalCoverage = createFinalCoverageBindingReceiptV1({
    meaning: Main将candidateCoverage、G4 hash、candidateDataManifest和final cells送入Core。
  - repository: Alembic
    path: lib/recipe-pipeline/generate/strict/StrictFinalizationRuntime.ts
    excerpt: "finalCoverageBindingHash: finalCoverage.receiptHash,"
    meaning: Main把Core finalCoverage回执hash、外层serving验证回执hash绑定到Core serving manifest。
risks:
  - R01：序列化/结构复制后的fact.value修改，保留旧ID/hash可能仍获同一authorityHash；本轮未修复，未证明完整外层可利用。
  - 统一createStrictProductionAuthorityReceiptV1未发现Main/Plugin/Agent直接外层调用；已有primitives消费不等于统一收口。
  - 私有revision失败可保留已创建leaf，重试不能随意删除证据；route恢复要求精确字节。
diagrams:
  - id: strict-facts
    title: "计划里的问题都回答了吗？"
    viewType: F1
    description: "每项任务要能追到实际处理的源码和对应结果。只看最终发现了多少条知识，会漏掉没有完成的分析。"
    nodes:
      - id: stf-schedule
        label: "执行事实计划"
        role: boundary
        path: src/service/production/StrictFactExecution.ts
        symbol: executeStrictFactScheduleV1
      - id: stf-obligation
        label: "一项分析任务"
        role: service
        path: src/service/production/StrictFactExecution.ts
        symbol: executeStrictFactObligation
      - id: stf-harvest
        label: "完整文件集合"
        role: service
        path: src/service/production/StrictFactExecution.ts
        symbol: executeStrictDirectFactHarvest
      - id: stf-file
        label: "冻结的文件内容"
        role: input
        path: src/service/production/StrictFactExecution.ts
        symbol: executeStrictFactFile
      - id: stf-backend
        label: "实际执行查询"
        role: service
        path: src/service/production/StrictFactExecution.ts
        symbol: executeBackendWithDeadline
      - id: stf-result
        label: "事实与执行凭据"
        role: projection
        path: src/service/production/StrictFactExecution.ts
        symbol: createStrictFactScheduleResult
    edges:
      - id: st-f1
        from: stf-schedule
        to: stf-obligation
        label: "按次序执行"
        kind: call
        source:
          path: src/service/production/StrictFactExecution.ts
          symbol: executeStrictFactScheduleV1
          excerpt: const outcome = await executeStrictFactObligation(input, state, obligation);
        test:
          relation: indirect
          path: test/StrictFactExecution.test.ts
          caseTitle: executes a real AST backend over every frozen subject file and binds direct witnesses
          anchorSymbol: executeStrictFactScheduleV1
          assertedBehavior: 真实AST backend消费全部冻结文件，输出两个带direct witness的fact。
          assertionExcerpt: expect(result.facts).toHaveLength(2);
          scenarioKind: success
          reason: 经测试中的 executeStrictFactScheduleV1 入口/fixture 间接经过该内部边；断言支撑所列行为，不声称单独调用此内部owner。
      - id: st-f2
        from: stf-obligation
        to: stf-harvest
        label: "选取任务覆盖的文件"
        kind: call
        source:
          path: src/service/production/StrictFactExecution.ts
          symbol: executeStrictFactObligation
          excerpt: harvest = await executeStrictDirectFactHarvest({
        test:
          relation: indirect
          path: test/StrictFactExecution.test.ts
          caseTitle: executes a real AST backend over every frozen subject file and binds direct witnesses
          anchorSymbol: executeStrictFactScheduleV1
          assertedBehavior: 真实AST backend消费全部冻结文件，输出两个带direct witness的fact。
          assertionExcerpt: expect(result.facts).toHaveLength(2);
          scenarioKind: success
          reason: 经测试中的 executeStrictFactScheduleV1 入口/fixture 间接经过该内部边；断言支撑所列行为，不声称单独调用此内部owner。
      - id: st-f3
        from: stf-harvest
        to: stf-file
        label: "逐一读取"
        kind: call
        source:
          path: src/service/production/StrictFactExecution.ts
          symbol: executeStrictDirectFactHarvest
          excerpt: const { execution, facts, receipt } = await executeStrictFactFile(input, file);
        test:
          relation: indirect
          path: test/StrictFactExecution.test.ts
          caseTitle: executes a real AST backend over every frozen subject file and binds direct witnesses
          anchorSymbol: executeStrictFactScheduleV1
          assertedBehavior: 真实AST backend消费全部冻结文件，输出两个带direct witness的fact。
          assertionExcerpt: expect(result.facts).toHaveLength(2);
          scenarioKind: success
          reason: 经测试中的 executeStrictFactScheduleV1 入口/fixture 间接经过该内部边；断言支撑所列行为，不声称单独调用此内部owner。
      - id: st-f4
        from: stf-file
        to: stf-backend
        label: "核对证据来源"
        kind: call
        source:
          path: src/service/production/StrictFactExecution.ts
          symbol: executeStrictFactFile
          excerpt: await executeBackendWithDeadline(
        test:
          relation: indirect
          path: test/StrictFactExecution.test.ts
          caseTitle: executes a real AST backend over every frozen subject file and binds direct witnesses
          anchorSymbol: executeStrictFactScheduleV1
          assertedBehavior: 真实AST backend消费全部冻结文件，输出两个带direct witness的fact。
          assertionExcerpt: expect(result.facts).toHaveLength(2);
          scenarioKind: success
          reason: 经测试中的 executeStrictFactScheduleV1 入口/fixture 间接经过该内部边；断言支撑所列行为，不声称单独调用此内部owner。
      - id: st-f5
        from: stf-schedule
        to: stf-result
        label: "汇总每项执行结果"
        kind: data
        source:
          path: src/service/production/StrictFactExecution.ts
          symbol: executeStrictFactScheduleV1
          excerpt: return createStrictFactScheduleResult(input, state, acceptedFacts, receipts);
        test:
          relation: indirect
          path: test/StrictFactExecution.test.ts
          caseTitle: inspects the complete denominator and discards partial facts after a backend failure
          anchorSymbol: executeStrictFactScheduleV1
          assertedBehavior: 检查完整分母，单文件witness缺失时丢弃该harvest局部事实且保留每文件账目。
          assertionExcerpt: expect(result.facts).toEqual([]);
          scenarioKind: failure
          reason: 经测试中的 executeStrictFactScheduleV1 入口/fixture 间接经过该内部边；断言支撑所列行为，不声称单独调用此内部owner。
  - id: strict-authority
    title: "谁作出判断，谁负责核对？"
    viewType: V0
    description: "宿主负责独立语义评审。Core 核对证据与当前任务的对应关系，并检查每条观察最终被如何处理。"
    nodes:
      - id: sta-entry
        label: 统一authority输入
        role: boundary
        path: src/service/production/StrictProductionAuthority.ts
        symbol: createStrictProductionAuthorityReceiptV1
      - id: sta-facts
        label: schedule与fact重验
        role: service
        path: src/service/production/StrictProductionAuthority.ts
        symbol: validateFactExecution
      - id: sta-pop
        label: population分母
        role: service
        path: src/service/production/StrictProductionAuthority.ts
        symbol: validatePopulations
      - id: sta-review
        label: 独立review与attestation
        role: service
        path: src/service/production/StrictProductionAuthority.ts
        symbol: validateSemanticDispositionReviewExecutions
      - id: sta-cluster
        label: cluster表达式与fixpoint
        role: service
        path: src/service/production/StrictProductionAuthority.ts
        symbol: validateClusters
      - id: sta-conserve
        label: candidate admission terminal守恒
        role: service
        path: src/service/production/StrictProductionAuthority.ts
        symbol: validateCandidateAndAdmissionConservation
      - id: sta-receipt
        label: authorityHash回执
        role: projection
        path: src/service/production/StrictProductionAuthority.ts
        symbol: createStrictProductionAuthorityReceiptV1
    edges:
      - id: st-a1
        from: sta-entry
        to: sta-facts
        label: 重验lineage和事实
        kind: call
        source:
          path: src/service/production/StrictProductionAuthority.ts
          symbol: createStrictProductionAuthorityReceiptV1
          excerpt: const factIndex = validateFactExecution(input);
        test:
          relation: direct
          path: test/StrictSemanticEvidenceAuthority.test.ts
          caseTitle: consumes fact, population, cluster, review, expression, attempt, admission, and cap primitives
            through one public contract
          anchorSymbol: createStrictProductionAuthorityReceiptV1
          assertedBehavior: 组合完整输入通过并守恒candidate预算；删terminalEvidence必须拒绝。
          assertionExcerpt: ).toThrow('STRICT_PRODUCTION_TERMINAL_EVIDENCE_MISMATCH');
          scenarioKind: positive-and-negative
      - id: st-a2
        from: sta-facts
        to: sta-pop
        label: 以factIndex重验population
        kind: call
        source:
          path: src/service/production/StrictProductionAuthority.ts
          symbol: createStrictProductionAuthorityReceiptV1
          excerpt: const populationHashes = validatePopulations(input, factIndex);
        test:
          relation: direct
          path: test/StrictSemanticEvidenceAuthority.test.ts
          caseTitle: consumes fact, population, cluster, review, expression, attempt, admission, and cap primitives
            through one public contract
          anchorSymbol: createStrictProductionAuthorityReceiptV1
          assertedBehavior: 组合完整输入通过并守恒candidate预算；删terminalEvidence必须拒绝。
          assertionExcerpt: ).toThrow('STRICT_PRODUCTION_TERMINAL_EVIDENCE_MISMATCH');
          scenarioKind: positive-and-negative
      - id: st-a3
        from: sta-entry
        to: sta-review
        label: 核验独立语义执行
        kind: call
        source:
          path: src/service/production/StrictProductionAuthority.ts
          symbol: createStrictProductionAuthorityReceiptV1
          excerpt: const semanticReviewAuthority = validateSemanticDispositionReviewExecutions(
        test:
          relation: direct
          path: test/StrictSemanticEvidenceAuthority.test.ts
          caseTitle: consumes fact, population, cluster, review, expression, attempt, admission, and cap primitives
            through one public contract
          anchorSymbol: createStrictProductionAuthorityReceiptV1
          assertedBehavior: 组合完整输入通过并守恒candidate预算；删terminalEvidence必须拒绝。
          assertionExcerpt: ).toThrow('STRICT_PRODUCTION_TERMINAL_EVIDENCE_MISMATCH');
          scenarioKind: positive-and-negative
      - id: st-a4
        from: sta-pop
        to: sta-cluster
        label: population与review共同约束cluster
        kind: call
        source:
          path: src/service/production/StrictProductionAuthority.ts
          symbol: createStrictProductionAuthorityReceiptV1
          excerpt: const clusterSetHashes = validateClusters(
        test:
          relation: direct
          path: test/StrictSemanticEvidenceAuthority.test.ts
          caseTitle: consumes fact, population, cluster, review, expression, attempt, admission, and cap primitives
            through one public contract
          anchorSymbol: createStrictProductionAuthorityReceiptV1
          assertedBehavior: 组合完整输入通过并守恒candidate预算；删terminalEvidence必须拒绝。
          assertionExcerpt: ).toThrow('STRICT_PRODUCTION_TERMINAL_EVIDENCE_MISMATCH');
          scenarioKind: positive-and-negative
      - id: st-a5
        from: sta-review
        to: sta-cluster
        label: review决定受约束处置
        kind: data
        source:
          path: src/service/production/StrictProductionAuthority.ts
          symbol: createStrictProductionAuthorityReceiptV1
          excerpt: validateClusterDispositionReviews(input, reviewById, consumedReviewIds);
        test:
          relation: direct
          path: test/StrictSemanticEvidenceAuthority.test.ts
          caseTitle: consumes fact, population, cluster, review, expression, attempt, admission, and cap primitives
            through one public contract
          anchorSymbol: createStrictProductionAuthorityReceiptV1
          assertedBehavior: 组合完整输入通过并守恒candidate预算；删terminalEvidence必须拒绝。
          assertionExcerpt: ).toThrow('STRICT_PRODUCTION_TERMINAL_EVIDENCE_MISMATCH');
          scenarioKind: positive-and-negative
      - id: st-a6
        from: sta-cluster
        to: sta-conserve
        label: fixpoint之后核对准入资源
        kind: call
        source:
          path: src/service/production/StrictProductionAuthority.ts
          symbol: createStrictProductionAuthorityReceiptV1
          excerpt: validateCandidateAndAdmissionConservation(input);
        test:
          relation: direct
          path: test/StrictSemanticEvidenceAuthority.test.ts
          caseTitle: consumes fact, population, cluster, review, expression, attempt, admission, and cap primitives
            through one public contract
          anchorSymbol: createStrictProductionAuthorityReceiptV1
          assertedBehavior: 组合完整输入通过并守恒candidate预算；删terminalEvidence必须拒绝。
          assertionExcerpt: ).toThrow('STRICT_PRODUCTION_TERMINAL_EVIDENCE_MISMATCH');
          scenarioKind: positive-and-negative
      - id: st-a7
        from: sta-conserve
        to: sta-receipt
        label: 绑定已消费证据摘要
        kind: data
        source:
          path: src/service/production/StrictProductionAuthority.ts
          symbol: createStrictProductionAuthorityReceiptV1
          excerpt: "return Object.freeze({ ...semantic, authorityHash: hashCanonicalJson(semantic) });"
        test:
          relation: direct
          path: test/StrictSemanticEvidenceAuthority.test.ts
          caseTitle: consumes fact, population, cluster, review, expression, attempt, admission, and cap primitives
            through one public contract
          anchorSymbol: createStrictProductionAuthorityReceiptV1
          assertedBehavior: 组合完整输入通过并守恒candidate预算；删terminalEvidence必须拒绝。
          assertionExcerpt: ).toThrow('STRICT_PRODUCTION_TERMINAL_EVIDENCE_MISMATCH');
          scenarioKind: positive-and-negative
  - id: strict-recovery
    title: "中断后先分清要恢复什么"
    viewType: R0
    description: "重开私有数据库、确认文件摘要和恢复公开入口各有自己的条件。已有内容与准备的字节冲突时，不能直接覆盖。"
    nodes:
      - id: str-sealed
        label: sealed init receipt
        role: input
        path: src/service/production/ProductionPersistenceContracts.ts
        symbol: rehydratePrivateCorpusRevisionV1
      - id: str-db
        label: 校验既有revision后打开DB
        role: storage
        path: src/service/production/ProductionPersistenceContracts.ts
        symbol: rehydratePrivateCorpusRevisionInternal
      - id: str-checkpoint
        label: 完整WAL后的DB hash
        role: state
        path: src/service/production/ProductionPersistenceContracts.ts
        symbol: createPrivateCorpusRevisionCheckpointV1
      - id: str-route
        label: prepared canonical route
        role: input
        path: src/service/production/ProductionPersistenceContracts.ts
        symbol: preparePublicKnowledgeRouteV1
      - id: str-classify
        label: 比较当前route字节
        role: service
        path: src/service/production/ProductionPersistenceContracts.ts
        symbol: classifyPublicKnowledgeRouteRecoveryV1
      - id: str-write
        label: 不存在：待宿主写入
        role: boundary
        path: src/service/production/ProductionPersistenceContracts.ts
        symbol: classifyPublicKnowledgeRouteRecoveryV1
      - id: str-done
        label: 相同：rename已成功
        role: state
        path: src/service/production/ProductionPersistenceContracts.ts
        symbol: classifyPublicKnowledgeRouteRecoveryV1
      - id: str-conflict
        label: 其他：冲突停止
        role: error
        path: src/service/production/ProductionPersistenceContracts.ts
        symbol: classifyPublicKnowledgeRouteRecoveryV1
    edges:
      - id: st-r1
        from: str-sealed
        to: str-db
        label: 恢复不创建、不迁移
        kind: recovery
        source:
          path: src/service/production/ProductionPersistenceContracts.ts
          symbol: rehydratePrivateCorpusRevisionInternal
          excerpt: "{ workspaceResolver: resolver, runMigrations: false }"
        test:
          relation: indirect
          path: test/ProductionPersistenceContracts.test.ts
          caseTitle: rehydrates an initialized private revision through the public workspace API
          anchorSymbol: rehydratePrivateCorpusRevisionV1
          assertedBehavior: 关闭后按sealed init重开原库并读回原session。
          assertionExcerpt: expect(rehydrated.handle.initReceipt).toEqual(sealedReceipt);
          scenarioKind: recovery
          reason: 经测试中的 rehydratePrivateCorpusRevisionV1 入口/fixture 间接经过该内部边；断言支撑所列行为，不声称单独调用此内部owner。
      - id: st-r2
        from: str-db
        to: str-checkpoint
        label: FULL WAL后才能签DB字节hash
        kind: state
        source:
          path: src/service/production/ProductionPersistenceContracts.ts
          symbol: createPrivateCorpusRevisionCheckpointV1
          excerpt: runtime.sqlite.pragma('wal_checkpoint(FULL)')
        test:
          relation: direct
          path: test/ProductionPersistenceContracts.test.ts
          caseTitle: refuses a checkpoint receipt while a reader prevents committed WAL pages from reaching the database
            file
          anchorSymbol: createPrivateCorpusRevisionCheckpointV1
          assertedBehavior: 旧reader阻止WAL checkpoint时不签回执，释放后hash绑定当前DB。
          assertionExcerpt: expect(receipt.databaseHash).not.toBe(staleDatabaseHash);
          scenarioKind: recovery
      - id: st-r3
        from: str-route
        to: str-classify
        label: 消费准备的精确字节
        kind: data
        source:
          path: src/service/production/ProductionPersistenceContracts.ts
          symbol: classifyPublicKnowledgeRouteRecoveryV1
          excerpt: currentCanonicalBytes === prepared.canonicalBytes &&
        test:
          relation: direct
          path: test/ProductionPersistenceContracts.test.ts
          caseTitle: uses byte-exact public-route crash recovery; semantic equality is not enough
          anchorSymbol: classifyPublicKnowledgeRouteRecoveryV1
          assertedBehavior: null、精确字节相同及仅语义相同字节不同分别分类。
          assertionExcerpt: expect(classifyPublicKnowledgeRouteRecoveryV1(null, prepared)).toBe('write-prepared-route');
          scenarioKind: recovery
      - id: st-r4
        from: str-classify
        to: str-write
        label: null分类为待写
        kind: recovery
        source:
          path: src/service/production/ProductionPersistenceContracts.ts
          symbol: classifyPublicKnowledgeRouteRecoveryV1
          excerpt: return 'write-prepared-route';
        test:
          relation: direct
          path: test/ProductionPersistenceContracts.test.ts
          caseTitle: uses byte-exact public-route crash recovery; semantic equality is not enough
          anchorSymbol: classifyPublicKnowledgeRouteRecoveryV1
          assertedBehavior: null、精确字节相同及仅语义相同字节不同分别分类。
          assertionExcerpt: expect(classifyPublicKnowledgeRouteRecoveryV1(null, prepared)).toBe('write-prepared-route');
          scenarioKind: recovery
      - id: st-r5
        from: str-classify
        to: str-done
        label: bytes与hash同值
        kind: recovery
        source:
          path: src/service/production/ProductionPersistenceContracts.ts
          symbol: classifyPublicKnowledgeRouteRecoveryV1
          excerpt: return 'recover-rename-succeeded';
        test:
          relation: direct
          path: test/ProductionPersistenceContracts.test.ts
          caseTitle: uses byte-exact public-route crash recovery; semantic equality is not enough
          anchorSymbol: classifyPublicKnowledgeRouteRecoveryV1
          assertedBehavior: null、精确字节相同及仅语义相同字节不同分别分类。
          assertionExcerpt: expect(classifyPublicKnowledgeRouteRecoveryV1(null, prepared)).toBe('write-prepared-route');
          scenarioKind: recovery
      - id: st-r6
        from: str-classify
        to: str-conflict
        label: 其余值均冲突
        kind: recovery
        source:
          path: src/service/production/ProductionPersistenceContracts.ts
          symbol: classifyPublicKnowledgeRouteRecoveryV1
          excerpt: return 'conflict';
        test:
          relation: direct
          path: test/ProductionPersistenceContracts.test.ts
          caseTitle: uses byte-exact public-route crash recovery; semantic equality is not enough
          anchorSymbol: classifyPublicKnowledgeRouteRecoveryV1
          assertedBehavior: null、精确字节相同及仅语义相同字节不同分别分类。
          assertionExcerpt: expect(classifyPublicKnowledgeRouteRecoveryV1(null, prepared)).toBe('write-prepared-route');
          scenarioKind: recovery
  - id: strict-admission-persistence
    title: "两轮评审之间为什么还要查重？"
    viewType: F1
    description: "第一轮评审确认候选，再与完整的已接受语料比较。第二轮结论要绑定同一候选和准入结果，写入前还要复核这条关系。"
    nodes:
      - id: stp-g1
        label: Gateway.admitCandidate的G1门
        role: service
        path: src/service/knowledge/RecipeProductionGateway.ts
        symbol: RecipeProductionGateway
      - id: stp-execute
        label: 完整准入执行器
        role: service
        path: src/service/knowledge/RecipeProductionGateway.ts
        symbol: executeStrictCandidateAdmission
      - id: stp-corpus
        label: 完整accepted corpus检查
        role: service
        path: src/service/knowledge/RecipeProductionGateway.ts
        symbol: loadStrictAcceptedCorpus
      - id: stp-admission
        label: Admission去重合并回执
        role: projection
        path: src/service/knowledge/RecipeProductionGateway.ts
        symbol: createStrictAdmissionReceiptFromAdvice
      - id: stp-g2
        label: 独立G2：六轴与重复决策
        role: service
        path: src/service/production/ProductionPersistenceContracts.ts
        symbol: createStrictG2ReceiptV1
      - id: stp-prepared
        label: 确定ID与DB/file/journal预期
        role: input
        path: src/service/production/ProductionPersistenceContracts.ts
        symbol: prepareRecipePersistenceV1
      - id: stp-gateway
        label: Gateway授权与精确投影校验
        role: service
        path: src/service/knowledge/RecipeProductionGateway.ts
        symbol: RecipeProductionGateway
      - id: stp-write
        label: 注入KnowledgeService.create
        role: service
        path: src/service/knowledge/KnowledgeService.ts
        symbol: KnowledgeService
      - id: stp-readback
        label: inspection精确读回或恢复
        role: projection
        path: src/service/knowledge/RecipeProductionGateway.ts
        symbol: assertPreparedRecipeInspection
      - id: stp-receipt
        label: 独立StrictPersistenceReceipt
        role: projection
        path: src/service/production/ProductionPersistenceContracts.ts
        symbol: createStrictPersistenceReceiptV1
    edges:
      - id: st-p1
        from: stp-g1
        to: stp-execute
        label: G1与reviewed投影相符才执行
        kind: call
        source:
          path: src/service/knowledge/RecipeProductionGateway.ts
          symbol: RecipeProductionGateway
          excerpt: return executeStrictCandidateAdmission({
        test:
          relation: indirect
          path: test/StrictPreparedRecipeGateway.test.ts
          caseTitle: admits against a complete accepted corpus without invoking any write path
          anchorSymbol: RecipeProductionGateway
          assertedBehavior: 注入完整空corpus得到admit与相同reviewed投影；所有create/update/proposal spy保持未调用。
          assertionExcerpt: expect(knowledgeService.create).not.toHaveBeenCalled();
          scenarioKind: success
          reason: 经admitCandidate间接执行完整corpus检查与receipt构造；测试未直接调用内部load函数。
      - id: st-p1-load
        from: stp-execute
        to: stp-corpus
        label: 调用完整corpus加载
        kind: call
        source:
          path: src/service/knowledge/RecipeProductionGateway.ts
          symbol: executeStrictCandidateAdmission
          excerpt: const corpusInspection = await loadStrictAcceptedCorpus(
        test:
          relation: indirect
          path: test/StrictPreparedRecipeGateway.test.ts
          caseTitle: admits against a complete accepted corpus without invoking any write path
          anchorSymbol: RecipeProductionGateway
          assertedBehavior: 注入完整空corpus得到admit与相同reviewed投影；所有create/update/proposal spy保持未调用。
          assertionExcerpt: expect(knowledgeService.create).not.toHaveBeenCalled();
          scenarioKind: success
          reason: 经admitCandidate间接执行完整corpus检查与receipt构造；测试未直接调用内部load函数。
      - id: st-p2
        from: stp-corpus
        to: stp-admission
        label: 完整corpus进入receipt构造
        kind: data
        source:
          path: src/service/knowledge/RecipeProductionGateway.ts
          symbol: createStrictAdmissionReceiptFromAdvice
          excerpt: "corpusInspection: corpus,"
        test:
          relation: indirect
          path: test/StrictPreparedRecipeGateway.test.ts
          caseTitle: rejects an incomplete or truncated accepted-corpus inspection
          anchorSymbol: RecipeProductionGateway
          assertedBehavior: complete=false/truncated=true的corpus在准入阶段拒绝。
          assertionExcerpt: ).rejects.toThrow('STRICT_ADMISSION_CORPUS_INCOMPLETE');
          scenarioKind: failure
          reason: 经admitCandidate间接命中loadStrictAcceptedCorpus完整性门。
      - id: st-p3
        from: stp-admission
        to: stp-g2
        label: G2输入绑定Admission和G1
        kind: data
        source:
          path: src/service/production/ProductionPersistenceContracts.ts
          symbol: createStrictG2ReceiptV1
          excerpt: assertStrictAdmissionReceiptV1(input.admissionReceipt);
        test:
          relation: none
          reason: 已核对createStrictG2ReceiptV1逐字段和producer/reviewer独立性门；现有选读case用预制G2，不能算该构造器独立性分支直接断言。
      - id: st-p4
        from: stp-g2
        to: stp-gateway
        label: 持久入口重验G1/Admission/G2
        kind: data
        source:
          path: src/service/knowledge/RecipeProductionGateway.ts
          symbol: RecipeProductionGateway
          excerpt: "g2Receipt: context.g2Receipt,"
        test:
          relation: indirect
          path: test/StrictPreparedRecipeGateway.test.ts
          caseTitle: rejects a mismatched G1 → Admission → G2 chain before recovery inspection or write
          anchorSymbol: RecipeProductionGateway
          assertedBehavior: 准入fingerprint被改后，journal授权、inspection和create均不调用。
          assertionExcerpt: expect(inspectPreparedRecipe).not.toHaveBeenCalled();
          scenarioKind: failure
          reason: 直接调用gateway，间接覆盖持久授权校验；非直接调用G2构造器。
      - id: st-p5
        from: stp-prepared
        to: stp-gateway
        label: prepared与reviewed链共同授权
        kind: data
        source:
          path: src/service/knowledge/RecipeProductionGateway.ts
          symbol: RecipeProductionGateway
          excerpt: |-
            assertStrictPersistenceAuthorityV1({
                  prepared,
        test:
          relation: indirect
          path: test/StrictPreparedRecipeGateway.test.ts
          caseTitle: rejects a mismatched G1 → Admission → G2 chain before recovery inspection or write
          anchorSymbol: RecipeProductionGateway
          assertedBehavior: 准入fingerprint被改后，journal授权、inspection和create均不调用。
          assertionExcerpt: expect(inspectPreparedRecipe).not.toHaveBeenCalled();
          scenarioKind: failure
          reason: 直接调用gateway，间接覆盖持久授权校验；非直接调用G2构造器。
      - id: st-p6
        from: stp-gateway
        to: stp-write
        label: journal授权且无既有行才create
        kind: call
        source:
          path: src/service/knowledge/RecipeProductionGateway.ts
          symbol: RecipeProductionGateway
          excerpt: "const saved = await this.#knowledgeService.create(data, { userId: context.userId });"
        test:
          relation: direct
          path: test/StrictPreparedRecipeGateway.test.ts
          caseTitle: authorizes the internal prepared ID, reads it back, and reports zero UUID allocation
          anchorSymbol: RecipeProductionGateway
          assertedBehavior: 以注入create/inspection fixture验证prepared ID、created结果与零UUID；此用例不证明真实SQLite或Markdown耐久。
          assertionExcerpt: expect(create.mock.calls[0]?.[0].id).toBe(PREPARED.preparedRecipeId);
          scenarioKind: success
      - id: st-p7
        from: stp-write
        to: stp-readback
        label: 写后必须重新inspection
        kind: state
        source:
          path: src/service/knowledge/RecipeProductionGateway.ts
          symbol: RecipeProductionGateway
          excerpt: const inspected = await this.#inspectPreparedRecipe(prepared);
        test:
          relation: direct
          path: test/StrictPreparedRecipeGateway.test.ts
          caseTitle: authorizes the internal prepared ID, reads it back, and reports zero UUID allocation
          anchorSymbol: RecipeProductionGateway
          assertedBehavior: 以注入create/inspection fixture验证prepared ID、created结果与零UUID；此用例不证明真实SQLite或Markdown耐久。
          assertionExcerpt: expect(create.mock.calls[0]?.[0].id).toBe(PREPARED.preparedRecipeId);
          scenarioKind: success
      - id: st-p8
        from: stp-readback
        to: stp-receipt
        label: 外层另交实际ID/hash/lifecycle
        kind: data
        source:
          path: src/service/production/ProductionPersistenceContracts.ts
          symbol: createStrictPersistenceReceiptV1
          excerpt: "recipeId: input.actualRecipeId,"
        test:
          relation: direct
          path: test/ProductionPersistenceContracts.test.ts
          caseTitle: separates authored fingerprint, persistence, refs, and production binding receipts
          anchorSymbol: createStrictPersistenceReceiptV1
          assertedBehavior: 由实际字段构造独立receipt；错prepared ID拒绝；receipt与refs/binding分开。
          assertionExcerpt: ).toThrow('STRICT_PERSISTENCE_PREPARED_ID_MISMATCH');
          scenarioKind: positive-and-negative
  - id: strict-final-serving
    title: "怎样判断可以交付的集合完整？"
    viewType: V0
    description: "先核对实际写入和来源引用，再核对每个候选的处置与最终可用集合。准备好清单后还要单独切换公开入口。"
    nodes:
      - id: stc-persistence
        label: StrictPersistenceReceipt
        role: input
        path: src/service/production/ProductionPersistenceContracts.ts
        symbol: createStrictPersistenceReceiptV1
      - id: stc-refs
        label: 非空且一致的三组ref
        role: service
        path: src/service/production/ProductionPersistenceContracts.ts
        symbol: createRefReconciliationReceiptV1
      - id: stc-binding
        label: run/plan/cell production binding
        role: projection
        path: src/service/production/ProductionPersistenceContracts.ts
        symbol: createRecipeProductionBindingV1
      - id: stc-candidate
        label: 完整required cells候选覆盖
        role: projection
        path: src/service/production/ProductionPersistenceContracts.ts
        symbol: createCandidateCoverageReceiptV1
      - id: stc-final
        label: G4与final ready绑定
        role: projection
        path: src/service/production/ProductionPersistenceContracts.ts
        symbol: createFinalCoverageBindingReceiptV1
      - id: stc-serving
        label: serving manifest与validation hash
        role: projection
        path: src/service/production/ProductionPersistenceContracts.ts
        symbol: createServingSnapshotManifestV1
      - id: stc-route
        label: consumer-neutral canonical route
        role: projection
        path: src/service/production/ProductionPersistenceContracts.ts
        symbol: preparePublicKnowledgeRouteV1
    edges:
      - id: st-c1
        from: stc-persistence
        to: stc-refs
        label: 绑定persistence回执与recipeId
        kind: data
        source:
          path: src/service/production/ProductionPersistenceContracts.ts
          symbol: createRefReconciliationReceiptV1
          excerpt: "persistenceReceiptHash: input.persistence.receiptHash,"
        test:
          relation: direct
          path: test/ProductionPersistenceContracts.test.ts
          caseTitle: separates authored fingerprint, persistence, refs, and production binding receipts
          anchorSymbol: createRefReconciliationReceiptV1
          assertedBehavior: 三组同集ref构成独立receipt，交给binding后保持相同recipe ID；未覆盖所有refs错误分支。
          assertionExcerpt: expect(binding.recipeId).toBe(prepared.preparedRecipeId);
          scenarioKind: success
      - id: st-c2
        from: stc-refs
        to: stc-binding
        label: refs与persistence同链后绑定plan/cell
        kind: data
        source:
          path: src/service/production/ProductionPersistenceContracts.ts
          symbol: createRecipeProductionBindingV1
          excerpt: input.refReconciliation.persistenceReceiptHash !== input.persistence.receiptHash ||
        test:
          relation: direct
          path: test/ProductionPersistenceContracts.test.ts
          caseTitle: separates authored fingerprint, persistence, refs, and production binding receipts
          anchorSymbol: createRecipeProductionBindingV1
          assertedBehavior: 生产binding消费persistence与ref receipt，recipe ID保持prepared确定ID。
          assertionExcerpt: expect(binding.recipeId).toBe(prepared.preparedRecipeId);
          scenarioKind: success
      - id: st-c3
        from: stc-binding
        to: stc-candidate
        label: 外层聚合binding hashes；Core规范集合
        kind: data
        source:
          path: src/service/production/ProductionPersistenceContracts.ts
          symbol: normalizeCandidateCoverageCells
          excerpt: "productionBindingHashes: normalizeStrings(cell.productionBindingHashes),"
        test:
          relation: none
          reason: Core在此规范hash集合及数量，未自动查询生产binding或磁盘；外层真实聚合由consumer证据支撑，候选fixture测试不能证明全部生产binding来源。
      - id: st-c4
        from: stc-candidate
        to: stc-final
        label: 核对candidate与final cell宇宙
        kind: data
        source:
          path: src/service/production/ProductionPersistenceContracts.ts
          symbol: createFinalCoverageBindingReceiptV1
          excerpt: "candidateCoverageReceiptHash: input.candidateCoverage.receiptHash,"
        test:
          relation: direct
          path: test/ProductionPersistenceContracts.test.ts
          caseTitle: separates candidate coverage from final serving binding and rejects unknown cells
          anchorSymbol: createFinalCoverageBindingReceiptV1
          assertedBehavior: unknown候选cell拒绝；final receipt绑定candidate receipt与相同ID/fingerprint集合。
          assertionExcerpt: expect(final.candidateCoverageReceiptHash).toBe(candidate.receiptHash);
          scenarioKind: positive-and-negative
      - id: st-c5
        from: stc-final
        to: stc-serving
        label: 宿主提供final coverage与validation hash
        kind: data
        source:
          path: src/service/production/ProductionPersistenceContracts.ts
          symbol: createServingSnapshotManifestV1
          excerpt: "finalCoverageBindingHash: input.finalCoverageBindingHash,"
        test:
          relation: direct
          path: test/ProductionPersistenceContracts.test.ts
          caseTitle: binds tool-neutral serving validation into the serving manifest
          anchorSymbol: createServingSnapshotManifestV1
          assertedBehavior: validation hash变化改变manifestHash，缺失/非法字段拒绝；该测试使用预制hash，不证明真实serving验证已执行。
          assertionExcerpt: expect(validationA.manifestHash).not.toBe(validationB.manifestHash);
          scenarioKind: positive-and-negative
      - id: st-c6
        from: stc-serving
        to: stc-route
        label: 宿主提供manifestHash与lineage
        kind: data
        source:
          path: src/service/production/ProductionPersistenceContracts.ts
          symbol: preparePublicKnowledgeRouteV1
          excerpt: "servingSnapshotManifestHash: input.servingSnapshotManifestHash,"
        test:
          relation: none
          reason: 该Core函数仅消费manifest hash并准备canonical bytes；真实manifest到route接线由Main consumer确认，byte-exact
            recovery测试不证明完整finalization运行。
  - id: strict-durable-review
    title: "换一个进程怎样复核评审？"
    description: "消费方按预先批准的验证策略检查签名与原请求。能验证身份不代表机器已经证明判断内容正确。"
    viewType: F1
    nodes:
      - id: sdr-gateway
        label: V5 durable gateway
        role: service
        path: src/service/production/DurableSemanticDispositionReviewAuthority.ts
        symbol: createAgentSemanticDispositionReviewDurableGatewayV5
      - id: sdr-store
        label: 注入evidenceStore.load
        role: boundary
      - id: sdr-request
        label: V4完整证据request/prompt
        role: projection
        path: src/service/production/SemanticDispositionReviewExecution.ts
        symbol: createAgentSemanticDispositionReviewRequestV4
      - id: sdr-host
        label: V4 host gateway执行
        role: service
        path: src/service/production/SemanticDispositionReviewExecution.ts
        symbol: executeAgentSemanticDispositionReviewV4
      - id: sdr-attest
        label: Ed25519 durable attestation
        role: projection
        path: src/service/production/DurableSemanticDispositionReviewAuthority.ts
        symbol: createDurableAttestationV5
      - id: sdr-consumer
        label: 消费端Core合同
        role: boundary
        path: src/service/production/DurableSemanticDispositionReviewAuthority.ts
        symbol: consumeMainSemanticDispositionReviewDurableAttestationV5
      - id: sdr-verify
        label: 验证预批准policy/签名/load集合
        role: service
        path: src/service/production/DurableSemanticDispositionReviewAuthority.ts
        symbol: assertSemanticDispositionReviewDurableAttestationV5
      - id: sdr-review
        label: KnowledgeDispositionReview
        role: projection
        path: src/service/production/StrictAnalysisContracts.ts
        symbol: createKnowledgeDispositionReviewV1
    edges:
      - id: sdr-1
        from: sdr-gateway
        to: sdr-store
        label: 按请求实际加载证据
        kind: call
        source:
          path: src/service/production/DurableSemanticDispositionReviewAuthority.ts
          symbol: createAgentSemanticDispositionReviewDurableGatewayV5
          excerpt: const loaded = await input.evidenceStore.load(
        test:
          relation: indirect
          path: test/SharedHarvestSemanticEvidenceAuthority.test.ts
          caseTitle: binds one physical evidence root across the complete canonical harvest-group set
          anchorSymbol: createCrossHarvestGateway
          assertedBehavior: 一个物理evidence root只load一次但覆盖两个harvest group/三条执行receipt，序列化后可重新验证。
          assertionExcerpt: expect(gateway.evidenceLoadCount).toBe(1)
          scenarioKind: success
          reason: fixture helper实际构造V5 durable gateway；断言检查load count及完整group集合，非真实模型服务调用。
      - id: sdr-2
        from: sdr-gateway
        to: sdr-request
        label: 完整authorities构造固定request
        kind: call
        source:
          path: src/service/production/DurableSemanticDispositionReviewAuthority.ts
          symbol: createAgentSemanticDispositionReviewDurableGatewayV5
          excerpt: const request = createAgentSemanticDispositionReviewRequestV4({
        test:
          relation: indirect
          path: test/SharedHarvestSemanticEvidenceAuthority.test.ts
          caseTitle: binds one physical evidence root across the complete canonical harvest-group set
          anchorSymbol: createCrossHarvestGateway
          assertedBehavior: 一个物理evidence root只load一次但覆盖两个harvest group/三条执行receipt，序列化后可重新验证。
          assertionExcerpt: expect(gateway.evidenceLoadCount).toBe(1)
          scenarioKind: success
          reason: fixture helper实际构造V5 durable gateway；断言检查load count及完整group集合，非真实模型服务调用。
      - id: sdr-3
        from: sdr-request
        to: sdr-host
        label: request传入host execute
        kind: data
        source:
          path: src/service/production/DurableSemanticDispositionReviewAuthority.ts
          symbol: createAgentSemanticDispositionReviewDurableGatewayV5
          excerpt: const execution = await hostGateway.execute(request);
        test:
          relation: indirect
          path: test/SharedHarvestSemanticEvidenceAuthority.test.ts
          caseTitle: binds one physical evidence root across the complete canonical harvest-group set
          anchorSymbol: createCrossHarvestGateway
          assertedBehavior: 一个物理evidence root只load一次但覆盖两个harvest group/三条执行receipt，序列化后可重新验证。
          assertionExcerpt: expect(gateway.evidenceLoadCount).toBe(1)
          scenarioKind: success
          reason: fixture helper实际构造V5 durable gateway；断言检查load count及完整group集合，非真实模型服务调用。
      - id: sdr-4
        from: sdr-host
        to: sdr-attest
        label: 成功execution与load receipts签名
        kind: data
        source:
          path: src/service/production/DurableSemanticDispositionReviewAuthority.ts
          symbol: createAgentSemanticDispositionReviewDurableGatewayV5
          excerpt: return createDurableAttestationV5(
        test:
          relation: indirect
          path: test/SharedHarvestSemanticEvidenceAuthority.test.ts
          caseTitle: binds one physical evidence root across the complete canonical harvest-group set
          anchorSymbol: createCrossHarvestGateway
          assertedBehavior: 一个物理evidence root只load一次但覆盖两个harvest group/三条执行receipt，序列化后可重新验证。
          assertionExcerpt: expect(gateway.evidenceLoadCount).toBe(1)
          scenarioKind: success
          reason: fixture helper实际构造V5 durable gateway；断言检查load count及完整group集合，非真实模型服务调用。
      - id: sdr-5
        from: sdr-attest
        to: sdr-consumer
        label: 调用方显式传serialized attestation
        kind: data
        source:
          path: src/service/production/DurableSemanticDispositionReviewAuthority.ts
          symbol: consumeMainSemanticDispositionReviewDurableAttestationV5
          excerpt: const execution = input.attestation.execution;
        test:
          relation: direct
          path: test/DurableSemanticDispositionFreshProcess.test.ts
          caseTitle: rehydrates and verifies a serialized Agent attestation without producer module state
          anchorSymbol: consumeMainSemanticDispositionReviewDurableAttestationV5
          assertedBehavior: V5 serialized fixture在新进程验证后生成review，execution receipt hashes保持预期请求集合。
          assertionExcerpt: |-
            expect(review.executionReceiptHashes).toEqual(
                    fixture.expectedSemanticRequest.executionReceipts.map((receipt) => receipt.receiptHash)
                  )
          scenarioKind: recovery
          reason: 此测试由ALEMBIC_DURABLE_ATTESTATION_FIXTURE控制skip；本轮只引用case代码，不宣称默认测试执行了fresh-process分支。
      - id: sdr-6
        from: sdr-consumer
        to: sdr-verify
        label: 先以expected policy验签
        kind: call
        source:
          path: src/service/production/DurableSemanticDispositionReviewAuthority.ts
          symbol: consumeMainSemanticDispositionReviewDurableAttestationV5
          excerpt: assertSemanticDispositionReviewDurableAttestationV5(input);
        test:
          relation: direct
          path: test/DurableSemanticDispositionFreshProcess.test.ts
          caseTitle: rehydrates and verifies a serialized Agent attestation without producer module state
          anchorSymbol: consumeMainSemanticDispositionReviewDurableAttestationV5
          assertedBehavior: V5 serialized fixture在新进程验证后生成review，execution receipt hashes保持预期请求集合。
          assertionExcerpt: |-
            expect(review.executionReceiptHashes).toEqual(
                    fixture.expectedSemanticRequest.executionReceipts.map((receipt) => receipt.receiptHash)
                  )
          scenarioKind: recovery
          reason: 此测试由ALEMBIC_DURABLE_ATTESTATION_FIXTURE控制skip；本轮只引用case代码，不宣称默认测试执行了fresh-process分支。
      - id: sdr-7
        from: sdr-consumer
        to: sdr-review
        label: 完整请求相同才产review
        kind: call
        source:
          path: src/service/production/DurableSemanticDispositionReviewAuthority.ts
          symbol: consumeMainSemanticDispositionReviewDurableAttestationV5
          excerpt: return createKnowledgeDispositionReviewV1({
        test:
          relation: direct
          path: test/DurableSemanticDispositionFreshProcess.test.ts
          caseTitle: rehydrates and verifies a serialized Agent attestation without producer module state
          anchorSymbol: consumeMainSemanticDispositionReviewDurableAttestationV5
          assertedBehavior: V5 serialized fixture在新进程验证后生成review，execution receipt hashes保持预期请求集合。
          assertionExcerpt: |-
            expect(review.executionReceiptHashes).toEqual(
                    fixture.expectedSemanticRequest.executionReceipts.map((receipt) => receipt.receiptHash)
                  )
          scenarioKind: recovery
          reason: 此测试由ALEMBIC_DURABLE_ATTESTATION_FIXTURE控制skip；本轮只引用case代码，不宣称默认测试执行了fresh-process分支。
  - id: strict-population-cluster-formation
    title: "只有成功样本够吗？"
    description: "整理观察时要解释每条记录的去向。遗漏、截断或错误会影响完整性，不能只汇总支持结论的样本。"
    viewType: V0
    nodes:
      - id: poc-input
        label: 观察与真实 execution receipts
        role: input
        path: src/service/production/StrictAnalysisContracts.ts
        symbol: canonicalizeObservationPopulationV1
      - id: poc-denominator
        label: IDs和处置守恒
        role: service
        path: src/service/production/StrictAnalysisContracts.ts
        symbol: normalizePopulationDenominator
      - id: poc-receipts
        label: receipt完整性与fact集合
        role: service
        path: src/service/production/StrictAnalysisContracts.ts
        symbol: validatePopulationReceiptConservation
      - id: poc-pop
        label: population complete / unknown
        role: projection
        path: src/service/production/StrictAnalysisContracts.ts
        symbol: canonicalizeObservationPopulationV1
      - id: poc-cluster
        label: 调用者提供机制与成员
        role: boundary
        path: src/service/production/StrictAnalysisContracts.ts
        symbol: canonicalizeKnowledgeClustersV1
      - id: poc-member
        label: 全部成员 fact 与语义机制
        role: service
        path: src/service/production/StrictAnalysisContracts.ts
        symbol: canonicalizeKnowledgeCluster
      - id: poc-disposition
        label: 每条观察唯一 disposition
        role: projection
        path: src/service/production/StrictAnalysisContracts.ts
        symbol: createKnowledgeClusterDisposition
      - id: poc-result
        label: clusterSetHash 与 lineage
        role: projection
        path: src/service/production/StrictAnalysisContracts.ts
        symbol: canonicalizeKnowledgeClustersV1
    edges:
      - id: poc-1
        from: poc-input
        to: poc-denominator
        label: 规范expected与实际处置集合
        kind: call
        source:
          path: src/service/production/StrictAnalysisContracts.ts
          symbol: canonicalizeObservationPopulationV1
          excerpt: const denominator = normalizePopulationDenominator(input, rows);
        test:
          relation: direct
          path: test/StrictSemanticEvidenceAuthority.test.ts
          caseTitle: keeps a complete population denominator and allows Analyst-owned cross-subject mechanisms
          anchorSymbol: canonicalizeObservationPopulationV1
          assertedBehavior: 两条 matched 和一条 inspected-no-pattern receipt 支撑完整 population；canonicalizer 不执行 Analyst。
          assertionExcerpt: expect(population.completion).toBe('complete');
          scenarioKind: positive-and-negative
      - id: poc-2
        from: poc-input
        to: poc-receipts
        label: 真实执行决定完整资格
        kind: call
        source:
          path: src/service/production/StrictAnalysisContracts.ts
          symbol: canonicalizeObservationPopulationV1
          excerpt: const receiptAuthorityComplete = validatePopulationReceiptConservation(
        test:
          relation: direct
          path: test/StrictSemanticEvidenceAuthority.test.ts
          caseTitle: fails caller-declared completion closed and conserves every disposition with execution lineage
          anchorSymbol: canonicalizeObservationPopulationV1
          assertedBehavior: 完整声明仍需真实 receipt 集合及错误观察约束；有 error 的五类 disposition 守恒为 unknown。
          assertionExcerpt: |-
            expect(canonicalizeObservationPopulationV1(input)).toMatchObject({
                  completion: 'unknown',
          scenarioKind: positive-and-negative
      - id: poc-3
        from: poc-receipts
        to: poc-pop
        label: 同时满足无遗漏/截断/error才complete
        kind: state
        source:
          path: src/service/production/StrictAnalysisContracts.ts
          symbol: canonicalizeObservationPopulationV1
          excerpt: |-
            ? ('complete' as const)
                  : ('unknown' as const);
        test:
          relation: direct
          path: test/StrictSemanticEvidenceAuthority.test.ts
          caseTitle: fails caller-declared completion closed and conserves every disposition with execution lineage
          anchorSymbol: canonicalizeObservationPopulationV1
          assertedBehavior: 完整声明仍需真实 receipt 集合及错误观察约束；有 error 的五类 disposition 守恒为 unknown。
          assertionExcerpt: |-
            expect(canonicalizeObservationPopulationV1(input)).toMatchObject({
                  completion: 'unknown',
          scenarioKind: positive-and-negative
      - id: poc-4
        from: poc-pop
        to: poc-cluster
        label: 外层将population显式作为参数
        kind: data
        source:
          path: src/service/production/StrictAnalysisContracts.ts
          symbol: canonicalizeKnowledgeClustersV1
          excerpt: const observations = new Map(population.observations.map((row) => [row.observationId, row]));
        test:
          relation: direct
          path: test/StrictAnalysisProductionContracts.test.ts
          caseTitle: canonicalizes one-to-many cluster membership while giving every observation one disposition
          anchorSymbol: canonicalizeKnowledgeClustersV1
          assertedBehavior: 同一观察可属于多个机制簇；合并时必须覆盖全部成员 fact，缺失成员证据拒绝。
          assertionExcerpt: ).toThrow('CLUSTER_MEMBER_EVIDENCE_INCOMPLETE');
          scenarioKind: positive-and-negative
      - id: poc-5
        from: poc-cluster
        to: poc-member
        label: 逐簇规范机制/成员证据
        kind: call
        source:
          path: src/service/production/StrictAnalysisContracts.ts
          symbol: canonicalizeKnowledgeClustersV1
          excerpt: .map((candidate) => canonicalizeKnowledgeCluster(population, candidate, observations))
        test:
          relation: direct
          path: test/StrictAnalysisProductionContracts.test.ts
          caseTitle: canonicalizes one-to-many cluster membership while giving every observation one disposition
          anchorSymbol: canonicalizeKnowledgeClustersV1
          assertedBehavior: 同一观察可属于多个机制簇；合并时必须覆盖全部成员 fact，缺失成员证据拒绝。
          assertionExcerpt: ).toThrow('CLUSTER_MEMBER_EVIDENCE_INCOMPLETE');
          scenarioKind: positive-and-negative
      - id: poc-6
        from: poc-member
        to: poc-disposition
        label: 每个accepted观察产生一条处置
        kind: data
        source:
          path: src/service/production/StrictAnalysisContracts.ts
          symbol: canonicalizeKnowledgeClustersV1
          excerpt: createKnowledgeClusterDisposition(
        test:
          relation: direct
          path: test/StrictAnalysisProductionContracts.test.ts
          caseTitle: canonicalizes one-to-many cluster membership while giving every observation one disposition
          anchorSymbol: canonicalizeKnowledgeClustersV1
          assertedBehavior: 同一观察可属于多个机制簇；合并时必须覆盖全部成员 fact，缺失成员证据拒绝。
          assertionExcerpt: ).toThrow('CLUSTER_MEMBER_EVIDENCE_INCOMPLETE');
          scenarioKind: positive-and-negative
      - id: poc-7
        from: poc-disposition
        to: poc-result
        label: 绑定population与所有cluster/disposition
        kind: data
        source:
          path: src/service/production/StrictAnalysisContracts.ts
          symbol: canonicalizeKnowledgeClustersV1
          excerpt: "return freezeDeep({ ...semantic, clusterSetHash: hashKnowledgeClusterSetV1(clusterSet) });"
        test:
          relation: direct
          path: test/StrictAnalysisProductionContracts.test.ts
          caseTitle: canonicalizes one-to-many cluster membership while giving every observation one disposition
          anchorSymbol: canonicalizeKnowledgeClustersV1
          assertedBehavior: 同一观察可属于多个机制簇；合并时必须覆盖全部成员 fact，缺失成员证据拒绝。
          assertionExcerpt: ).toThrow('CLUSTER_MEMBER_EVIDENCE_INCOMPLETE');
          scenarioKind: positive-and-negative
  - id: strict-induction-falsification-formation
    title: "没有找到反例，还是没有查完？"
    description: "先检查必须执行的查询是否齐全。缺少材料时结论保持未知，只有收齐证据才能判断假设是否经受住反证。"
    viewType: V0
    nodes:
      - id: ifc-cluster
        label: population/cluster 身份与观察
        role: input
        path: src/service/production/StrictAnalysisContracts.ts
        symbol: createInductionReceiptV1
      - id: ifc-mode
        label: recurring≥2 / singleton=1
        role: service
        path: src/service/production/StrictAnalysisContracts.ts
        symbol: validateInductionObservationMode
      - id: ifc-review
        label: 独立、精确提案review
        role: boundary
        path: src/service/production/StrictAnalysisContracts.ts
        symbol: createKnowledgeDispositionReviewV1
      - id: ifc-induction
        label: 调用者假设或受审零假设
        role: projection
        path: src/service/production/StrictAnalysisContracts.ts
        symbol: createInductionReceiptV1
      - id: ifc-executions
        label: 登记的counterquery与真实执行
        role: input
        path: src/service/production/StrictAnalysisContracts.ts
        symbol: createFalsificationReceiptV1
      - id: ifc-falsify
        label: review/执行/提案绑定校验
        role: service
        path: src/service/production/StrictAnalysisContracts.ts
        symbol: createFalsificationReceiptV1
      - id: ifc-verdict
        label: 完整性与反例判定
        role: service
        path: src/service/production/StrictAnalysisContracts.ts
        symbol: decideFalsificationVerdict
      - id: ifc-unknown
        label: unknown：仍有未完成项
        role: state
        path: src/service/production/StrictAnalysisContracts.ts
        symbol: decideFalsificationVerdict
      - id: ifc-terminal
        label: 完整范围：refuted / survived
        role: state
        path: src/service/production/StrictAnalysisContracts.ts
        symbol: decideFalsificationVerdict
      - id: ifc-na
        label: not-required：经review且无登记
        role: state
        path: src/service/production/StrictAnalysisContracts.ts
        symbol: createNotRequiredFalsificationReceipt
    edges:
      - id: ifc-1
        from: ifc-cluster
        to: ifc-mode
        label: 先规范观察并核对mode
        kind: call
        source:
          path: src/service/production/StrictAnalysisContracts.ts
          symbol: createInductionReceiptV1
          excerpt: validateInductionObservationMode(input.mode, observationIds);
        test:
          relation: direct
          path: test/StrictAnalysisProductionContracts.test.ts
          caseTitle: supports singleton and recurring induction while rejecting string-certified zero
          anchorSymbol: createInductionReceiptV1
          assertedBehavior: 仅一个 observation 不能声称 recurring；需明确 bounded-singleton 或补齐真实重复观察。
          assertionExcerpt: |-
            expect(() =>
                  createInductionReceiptV1({
                    populationHash: 'sha256:population',
                    clusterHash: 'sha256:cluster-one',
                    clusterId: 'cluster-one',
                    observationIds: ['o1'],
                    mode: 'recurring',
                    currentAnalysisFixpointHash: `sha256:${'b'.repeat(64)}`,
                    hypotheses: [{ hypothesisId: 'h1', statement: 'not recurring', premiseFactIds: ['f1'] }],
                  })
                ).toThrow('INDUCTION_RECURRING_DENOMINATOR_INSUFFICIENT');
          scenarioKind: positive-and-negative
      - id: ifc-2
        from: ifc-mode
        to: ifc-induction
        label: grounded hypotheses进入回执
        kind: data
        source:
          path: src/service/production/StrictAnalysisContracts.ts
          symbol: createInductionReceiptV1
          excerpt: const hypotheses = normalizeInductionHypotheses(input.hypotheses);
        test:
          relation: direct
          path: test/StrictAnalysisProductionContracts.test.ts
          caseTitle: supports singleton and recurring induction while rejecting string-certified zero
          anchorSymbol: createInductionReceiptV1
          assertedBehavior: 单观察可生成 bounded-singleton 回执；同一 case 另断言 recurring 分母不足与字符串零假设证书拒绝。
          assertionExcerpt: expect(singleton.hypotheses).toHaveLength(1);
          scenarioKind: positive-and-negative
      - id: ifc-3
        from: ifc-review
        to: ifc-induction
        label: 空假设需要完整pass review
        kind: data
        source:
          path: src/service/production/StrictAnalysisContracts.ts
          symbol: createInductionReceiptV1
          excerpt: const zeroReview = input.zeroHypothesisDispositionReview;
        test:
          relation: direct
          path: test/StrictAnalysisProductionContracts.test.ts
          caseTitle: supports singleton and recurring induction while rejecting string-certified zero
          anchorSymbol: createInductionReceiptV1
          assertedBehavior: 空 hypotheses 不能仅以 zeroHypothesisReviewReceiptId 字符串获得授权。
          assertionExcerpt: |-
            expect(() =>
                  createInductionReceiptV1({
                    populationHash: 'sha256:population',
                    clusterHash: 'sha256:cluster-zero',
                    clusterId: 'cluster-zero',
                    observationIds: ['o2', 'o3'],
                    mode: 'recurring',
                    currentAnalysisFixpointHash: `sha256:${'b'.repeat(64)}`,
                    hypotheses: [],
                    zeroHypothesisReason: 'refuted',
                    zeroHypothesisReviewReceiptId: 'review:zero',
                  })
                ).toThrow('INDUCTION_ZERO_REASON_REQUIRED');
          scenarioKind: positive-and-negative
      - id: ifc-4
        from: ifc-induction
        to: ifc-falsify
        label: 外层选择hypothesisId并显式提交
        kind: data
        source:
          path: src/service/production/StrictAnalysisContracts.ts
          symbol: createFalsificationReceiptV1
          excerpt: requireText(input.hypothesisId, 'FALSIFICATION_HYPOTHESIS_REQUIRED');
        test:
          relation: none
          reason: 两个公开构造器之间没有自动调用；此边只声明 hypothesisId 输入关系，整体真实性由后续 authority 组合重验，不能以单一case推断外层编排。
      - id: ifc-5
        from: ifc-executions
        to: ifc-falsify
        label: 登记/执行/反例fact必须同链
        kind: data
        source:
          path: src/service/production/StrictAnalysisContracts.ts
          symbol: createFalsificationReceiptV1
          excerpt: const executions = normalizeFalsificationExecutions(input.executions, enrolledCounterqueryIds);
        test:
          relation: direct
          path: test/StrictSemanticEvidenceAuthority.test.ts
          caseTitle: never lets an enrolled but empty counterquery execution survive falsification
          anchorSymbol: createFalsificationReceiptV1
          assertedBehavior: 篡改 execution receipt 的 outputHash 时在构造反证回执前拒绝。
          assertionExcerpt: |-
            expect(() =>
                  createFalsificationReceiptV1({
                    hypothesisId: 'hypothesis:counterquery',
                    enrolledCounterqueryIds: [receipt.obligationId],
                    executions: [
                      {
                        counterqueryId: receipt.obligationId,
                        obligationId: receipt.obligationId,
                        executionReceipt: { ...receipt, outputHash: `sha256:${'0'.repeat(64)}` },
                        counterexampleFactIds: [],
                      },
                    ],
                    counterqueryApplicability: {
                      status: 'required',
                      reasonCode: 'negative-search-required',
                      reviewerReceiptId: null,
                    },
                    currentAnalysisFixpointHash: FIXPOINT,
                    dispositionReview: terminalReview,
                  })
                ).toThrow('FACT_QUERY_EXECUTION_RECEIPT_INVALID');
          scenarioKind: positive-and-negative
      - id: ifc-6
        from: ifc-review
        to: ifc-falsify
        label: 同fixpoint与精确提案的pass review
        kind: data
        source:
          path: src/service/production/StrictAnalysisContracts.ts
          symbol: createFalsificationReceiptV1
          excerpt: validateFalsificationReview(input);
        test:
          relation: direct
          path: test/StrictSemanticEvidenceAuthority.test.ts
          caseTitle: never lets an enrolled but empty counterquery execution survive falsification
          anchorSymbol: createFalsificationReceiptV1
          assertedBehavior: 已登记 counterquery 却没有 executions 时结果 unknown，补上完整执行且无反例才 survived。
          assertionExcerpt: expect(emptyExecution.verdict).toBe('unknown');
          scenarioKind: positive-and-negative
      - id: ifc-7
        from: ifc-falsify
        to: ifc-na
        label: 经复核not-required专门分支
        kind: call
        source:
          path: src/service/production/StrictAnalysisContracts.ts
          symbol: createFalsificationReceiptV1
          excerpt: return createNotRequiredFalsificationReceipt(input, enrolledCounterqueryIds, executions);
        test:
          relation: none
          reason: 该源码分支要求登记/执行为空且review ID一致；本次选读case没有独立运行not-required分支。
      - id: ifc-8
        from: ifc-falsify
        to: ifc-verdict
        label: required集合非空后判断完整性
        kind: call
        source:
          path: src/service/production/StrictAnalysisContracts.ts
          symbol: createFalsificationReceiptV1
          excerpt: const verdict = decideFalsificationVerdict(executions, enrolledCounterqueryIds);
        test:
          relation: direct
          path: test/StrictSemanticEvidenceAuthority.test.ts
          caseTitle: never lets an enrolled but empty counterquery execution survive falsification
          anchorSymbol: createFalsificationReceiptV1
          assertedBehavior: 已登记 counterquery 却没有 executions 时结果 unknown，补上完整执行且无反例才 survived。
          assertionExcerpt: expect(emptyExecution.verdict).toBe('unknown');
          scenarioKind: positive-and-negative
      - id: ifc-9
        from: ifc-verdict
        to: ifc-unknown
        label: 缺项优先返回unknown
        kind: state
        source:
          path: src/service/production/StrictAnalysisContracts.ts
          symbol: decideFalsificationVerdict
          excerpt: return 'unknown';
        test:
          relation: indirect
          path: test/StrictSemanticEvidenceAuthority.test.ts
          caseTitle: never lets an enrolled but empty counterquery execution survive falsification
          anchorSymbol: createFalsificationReceiptV1
          assertedBehavior: 已登记 counterquery 却没有 executions 时结果 unknown，补上完整执行且无反例才 survived。
          assertionExcerpt: expect(emptyExecution.verdict).toBe('unknown');
          scenarioKind: positive-and-negative
      - id: ifc-10
        from: ifc-verdict
        to: ifc-terminal
        label: 全部完整后再看反例
        kind: state
        source:
          path: src/service/production/StrictAnalysisContracts.ts
          symbol: decideFalsificationVerdict
          excerpt: "return executions.some((row) => row.counterexampleFactIds.length > 0) ? 'refuted' : 'survived';"
        test:
          relation: indirect
          path: test/StrictSemanticEvidenceAuthority.test.ts
          caseTitle: never lets an enrolled but empty counterquery execution survive falsification
          anchorSymbol: createFalsificationReceiptV1
          assertedBehavior: 完整登记、执行和独立 review 绑定后，无反例结果 survived；未证明全项目无反例。
          assertionExcerpt: expect(terminal.verdict).toBe('survived');
          scenarioKind: positive-and-negative
          reason: 该case覆盖完整无反例的survived；refuted分支此处仅有源码依据，未声称同case已覆盖。
  - id: strict-prepared-replay
    title: "重复提交会不会多写一条？"
    viewType: R0
    description: "先验证授权再检查固定身份。完全匹配就复用，确认缺失才创建，内容冲突则停止。新建后还要读回。"
    nodes:
      - id: p1
        label: 同一次提交
        role: operation
      - id: p2
        label: 核对内容和权限
        role: operation
      - id: p3
        label: 请求授权
        role: operation
      - id: p4
        label: 检查目标记录
        role: operation
      - id: p5
        label: 复用已有记录
        role: operation
      - id: p6
        label: 按原编号创建
        role: operation
      - id: p7
        label: 再次读取
        role: operation
      - id: p8
        label: 确认创建
        role: operation
      - id: pe
        label: 中止本次操作
        role: operation
      - id: pr
        label: 核对实际结果
        role: boundary
    edges:
      - id: pr-1
        from: p1
        to: p2
        label: 写入前
        kind: call
        source:
          path: src/service/knowledge/RecipeProductionGateway.ts
          symbol: RecipeProductionGateway
          excerpt: assertStrictPersistenceAuthorityV1({
        test:
          relation: direct
          path: test/StrictPreparedRecipeGateway.test.ts
          caseTitle: rejects a mismatched G1 → Admission → G2 chain before recovery inspection or write
          anchorSymbol: gateway
          assertedBehavior: G1→Admission→G2身份错配在端口访问之前拒绝。
          assertionExcerpt: expect(authorizePreparedRecipe).not.toHaveBeenCalled();
          scenarioKind: rejected
      - id: pr-2
        from: p2
        to: p3
        label: 内容与身份一致
        kind: call
        source:
          path: src/service/knowledge/RecipeProductionGateway.ts
          symbol: RecipeProductionGateway
          excerpt: "!(await this.#authorizePreparedRecipe("
        test:
          relation: direct
          path: test/StrictPreparedRecipeGateway.test.ts
          caseTitle: authorizes the internal prepared ID, reads it back, and reports zero UUID allocation
          anchorSymbol: gateway
          assertedBehavior: 有效输入在端口合同内固定prepared ID并读回created，UUID新增为0。
          assertionExcerpt: expect(result.status).toBe('created');
          scenarioKind: normal
      - id: pr-3
        from: p3
        to: p4
        label: 授权通过
        kind: call
        source:
          path: src/service/knowledge/RecipeProductionGateway.ts
          symbol: RecipeProductionGateway
          excerpt: const existing = await this.#inspectPreparedRecipe(prepared);
        test:
          relation: direct
          path: test/StrictPreparedRecipeGateway.test.ts
          caseTitle: recovers an exact persist-before-consumed row without creating a duplicate
          anchorSymbol: gateway
          assertedBehavior: 精确已有inspection返回recovered，本次不调用create。
          assertionExcerpt: expect(create).not.toHaveBeenCalled();
          scenarioKind: recovered
      - id: pr-4
        from: p4
        to: p5
        label: 已有记录完全吻合
        kind: state
        source:
          path: src/service/knowledge/RecipeProductionGateway.ts
          symbol: RecipeProductionGateway
          excerpt: assertPreparedRecipeInspection(existing, prepared, context);
        test:
          relation: direct
          path: test/StrictPreparedRecipeGateway.test.ts
          caseTitle: recovers an exact persist-before-consumed row without creating a duplicate
          anchorSymbol: gateway
          assertedBehavior: 精确已有inspection返回recovered，本次不调用create。
          assertionExcerpt: expect(create).not.toHaveBeenCalled();
          scenarioKind: recovered
      - id: pr-5
        from: p4
        to: p6
        label: 确认不存在
        kind: call
        source:
          path: src/service/knowledge/RecipeProductionGateway.ts
          symbol: RecipeProductionGateway
          excerpt: "const saved = await this.#knowledgeService.create(data, { userId: context.userId });"
        test:
          relation: direct
          path: test/StrictPreparedRecipeGateway.test.ts
          caseTitle: authorizes the internal prepared ID, reads it back, and reports zero UUID allocation
          anchorSymbol: gateway
          assertedBehavior: 有效输入在端口合同内固定prepared ID并读回created，UUID新增为0。
          assertionExcerpt: expect(result.status).toBe('created');
          scenarioKind: normal
      - id: pr-6
        from: p6
        to: p7
        label: 创建返回
        kind: call
        source:
          path: src/service/knowledge/RecipeProductionGateway.ts
          symbol: RecipeProductionGateway
          excerpt: const inspected = await this.#inspectPreparedRecipe(prepared);
        test:
          relation: direct
          path: test/StrictPreparedRecipeGateway.test.ts
          caseTitle: authorizes the internal prepared ID, reads it back, and reports zero UUID allocation
          anchorSymbol: gateway
          assertedBehavior: 有效输入在端口合同内固定prepared ID并读回created，UUID新增为0。
          assertionExcerpt: expect(result.status).toBe('created');
          scenarioKind: normal
      - id: pr-7
        from: p7
        to: p8
        label: 读回一致
        kind: state
        source:
          path: src/service/knowledge/RecipeProductionGateway.ts
          symbol: RecipeProductionGateway
          excerpt: assertPreparedRecipeInspection(inspected, prepared, context);
        test:
          relation: direct
          path: test/StrictPreparedRecipeGateway.test.ts
          caseTitle: authorizes the internal prepared ID, reads it back, and reports zero UUID allocation
          anchorSymbol: gateway
          assertedBehavior: 有效输入在端口合同内固定prepared ID并读回created，UUID新增为0。
          assertionExcerpt: expect(result.status).toBe('created');
          scenarioKind: normal
      - id: pr-8
        from: p2
        to: pe
        label: 内容或权限不符
        kind: state
        source:
          path: src/service/knowledge/RecipeProductionGateway.ts
          symbol: RecipeProductionGateway
          excerpt: const strictPayload = assertPreparedRecipeAuthoringProjection(
        test:
          relation: direct
          path: test/StrictPreparedRecipeGateway.test.ts
          caseTitle: rejects an item changed after G1 review before journal authorization or write
          anchorSymbol: gateway
          assertedBehavior: 评审后的payload变化在授权/inspection/create之前拒绝。
          assertionExcerpt: expect(inspectPreparedRecipe).not.toHaveBeenCalled();
          scenarioKind: rejected
      - id: pr-9
        from: p3
        to: pe
        label: 拒绝授权
        kind: state
        source:
          path: src/service/knowledge/RecipeProductionGateway.ts
          symbol: RecipeProductionGateway
          excerpt: throw new Error('STRICT_PREPARED_PERSISTENCE_UNAUTHORIZED');
        test:
          relation: direct
          path: test/StrictPreparedRecipeGateway.test.ts
          caseTitle: fails closed for unauthorized or mismatched revision readback
          anchorSymbol: RecipeProductionGateway
          assertedBehavior: 授权false或旧revision inspection均拒绝。
          assertionExcerpt: .rejects.toThrow('STRICT_PREPARED_PERSISTENCE_UNAUTHORIZED');
          scenarioKind: rejected
      - id: pr-10
        from: p4
        to: pe
        label: 记录冲突
        kind: state
        source:
          path: src/service/knowledge/RecipeProductionGateway.ts
          symbol: assertPreparedRecipeInspection
          excerpt: throw new Error('STRICT_PREPARED_PERSISTENCE_DIVERGENCE');
        test:
          relation: indirect
          path: test/StrictPreparedRecipeGateway.test.ts
          caseTitle: fails closed for unauthorized or mismatched revision readback
          anchorSymbol: RecipeProductionGateway
          assertedBehavior: 通过Gateway返回旧revision inspection，assertPreparedRecipeInspection拒绝；此helper由Gateway间接调用。
          assertionExcerpt: .rejects.toThrow('STRICT_PREPARED_PERSISTENCE_DIVERGENCE');
          scenarioKind: rejected
      - id: pr-11
        from: p6
        to: pe
        label: 写入后仍可能报错
        kind: state
        source:
          path: src/service/knowledge/RecipeProductionGateway.ts
          symbol: RecipeProductionGateway
          excerpt: "const saved = await this.#knowledgeService.create(data, { userId: context.userId });"
        test:
          relation: direct
          path: test/StrictPreparedRecipeGateway.test.ts
          caseTitle: replays a persist-before-journal-consumed crash without a second Recipe
          anchorSymbol: gateway
          assertedBehavior: create夹具先保存内存inspection再抛错；同身份重调recovered，总create仅一次。
          assertionExcerpt: expect(create).toHaveBeenCalledTimes(1);
          scenarioKind: recovered
      - id: pr-12
        from: pe
        to: pr
        label: 保留原身份
        kind: boundary
        source:
          path: src/service/knowledge/RecipeProductionGateway.ts
          symbol: RecipeProductionGateway
          excerpt: const existing = await this.#inspectPreparedRecipe(prepared);
        test:
          relation: direct
          path: test/StrictPreparedRecipeGateway.test.ts
          caseTitle: replays a persist-before-journal-consumed crash without a second Recipe
          anchorSymbol: gateway
          assertedBehavior: create夹具先保存内存inspection再抛错；同身份重调recovered，总create仅一次。
          assertionExcerpt: expect(create).toHaveBeenCalledTimes(1);
          scenarioKind: recovered
      - id: pr-13
        from: pr
        to: p1
        label: 显式重试
        kind: recovery
        source:
          path: src/service/knowledge/RecipeProductionGateway.ts
          symbol: RecipeProductionGateway
          excerpt: const existing = await this.#inspectPreparedRecipe(prepared);
        test:
          relation: direct
          path: test/StrictPreparedRecipeGateway.test.ts
          caseTitle: replays a persist-before-journal-consumed crash without a second Recipe
          anchorSymbol: gateway
          assertedBehavior: create夹具先保存内存inspection再抛错；同身份重调recovered，总create仅一次。
          assertionExcerpt: expect(create).toHaveBeenCalledTimes(1);
          scenarioKind: recovered
  - id: strict-wal-checkpoint
    title: "数据库已提交，为何仍不能签发摘要？"
    viewType: R0
    description: "写入可能还在预写日志里。只有完成检查点并核实主文件，摘要才对应要交付的数据库字节。"
    nodes:
      - id: w1
        label: 同handle / runtime / context
        role: operation
      - id: w2
        label: 同步FULL checkpoint
        role: operation
      - id: w3
        label: busy或页未完整追赶
        role: operation
      - id: w4
        label: stderr诊断 / 不签receipt
        role: operation
      - id: w5
        label: 调用方释放自己reader
        role: boundary
      - id: w6
        label: integrity / FK检查
        role: operation
      - id: w7
        label: 读取当次主DB hash
        role: operation
      - id: w8
        label: 绑定context并签receipt
        role: operation
      - id: w9
        label: 独立validator / 磁盘对照
        role: boundary
    edges:
      - id: wc-1
        from: w1
        to: w2
        label: 身份重验后FULL
        kind: call
        source:
          path: src/service/production/ProductionPersistenceContracts.ts
          symbol: createPrivateCorpusRevisionCheckpointV1
          excerpt: runtime.sqlite.pragma('wal_checkpoint(FULL)')
        test:
          relation: direct
          path: test/ProductionPersistenceContracts.test.ts
          caseTitle: rejects an old revision receipt and checkpoint under a new current context
          anchorSymbol: createPrivateCorpusRevisionCheckpointV1
          assertedBehavior: 不同runtime/revision/context不能复用旧handle或checkpoint回执。
          assertionExcerpt: .toThrow('PRIVATE_CORPUS_REVISION_RUNTIME_MISMATCH');
          scenarioKind: rejected
      - id: wc-2
        from: w2
        to: w3
        label: busy或log不等于checkpointed
        kind: state
        source:
          path: src/service/production/ProductionPersistenceContracts.ts
          symbol: createPrivateCorpusRevisionCheckpointV1
          excerpt: if (!checkpoint || checkpoint.busy !== 0 || checkpoint.log !== checkpoint.checkpointed) {
        test:
          relation: direct
          path: test/ProductionPersistenceContracts.test.ts
          caseTitle: refuses a checkpoint receipt while a reader prevents committed WAL pages from reaching the database
            file
          anchorSymbol: createPrivateCorpusRevisionCheckpointV1
          assertedBehavior: 旧读事务阻挡主文件追赶，释放reader后checkpoint回执hash匹配当次主文件。
          assertionExcerpt: expect(receipt.databaseHash).toBe(hashBytes(fs.readFileSync(handle.resolver.databasePath)));
          scenarioKind: recovered
      - id: wc-3
        from: w3
        to: w4
        label: 拒绝不回滚已提交数据
        kind: state
        source:
          path: src/service/production/ProductionPersistenceContracts.ts
          symbol: createPrivateCorpusRevisionCheckpointV1
          excerpt: const code = 'PRIVATE_CORPUS_REVISION_WAL_CHECKPOINT_INCOMPLETE';
        test:
          relation: direct
          path: alembic-core-architecture-atlas/probes/persistence-recovery.test.ts
          caseTitle: WAL reader blocking ends only after explicit release and checkpoint retry
          anchorSymbol: createPrivateCorpusRevisionCheckpointV1
          assertedBehavior: writer已提交2行而旧reader只见1行；释放后同context重试，回执hash等于真实主文件。
          assertionExcerpt: expect(recovered.databaseHash).toBe(recovered.actualDatabaseHash);
          scenarioKind: recovered
      - id: wc-4
        from: w4
        to: w5
        label: 明确指示由owner释放事务
        kind: boundary
        source:
          path: src/service/production/ProductionPersistenceContracts.ts
          symbol: createPrivateCorpusRevisionCheckpointV1
          excerpt: "nextAction: 'release active read transactions and retry checkpoint before sealing',"
        test:
          relation: direct
          path: test/ProductionPersistenceContracts.test.ts
          caseTitle: refuses a checkpoint receipt while a reader prevents committed WAL pages from reaching the database
            file
          anchorSymbol: createPrivateCorpusRevisionCheckpointV1
          assertedBehavior: 旧读事务阻挡主文件追赶，释放reader后checkpoint回执hash匹配当次主文件。
          assertionExcerpt: expect(receipt.databaseHash).toBe(hashBytes(fs.readFileSync(handle.resolver.databasePath)));
          scenarioKind: recovered
      - id: wc-5
        from: w5
        to: w1
        label: 调用者显式同context重试
        kind: recovery
        source:
          path: src/service/production/ProductionPersistenceContracts.ts
          symbol: createPrivateCorpusRevisionCheckpointV1
          excerpt: runtime.sqlite.pragma('wal_checkpoint(FULL)')
        test:
          relation: direct
          path: alembic-core-architecture-atlas/probes/persistence-recovery.test.ts
          caseTitle: WAL reader blocking ends only after explicit release and checkpoint retry
          anchorSymbol: createPrivateCorpusRevisionCheckpointV1
          assertedBehavior: writer已提交2行而旧reader只见1行；释放后同context重试，回执hash等于真实主文件。
          assertionExcerpt: expect(recovered.databaseHash).toBe(recovered.actualDatabaseHash);
          scenarioKind: recovered
      - id: wc-6
        from: w2
        to: w6
        label: 完整追赶后校验DB
        kind: call
        source:
          path: src/service/production/ProductionPersistenceContracts.ts
          symbol: createPrivateCorpusRevisionCheckpointV1
          excerpt: "if (runtime.sqlite.pragma('integrity_check', { simple: true }) !== 'ok') {"
        test:
          relation: direct
          path: test/ProductionPersistenceContracts.test.ts
          caseTitle: refuses a checkpoint receipt while a reader prevents committed WAL pages from reaching the database
            file
          anchorSymbol: createPrivateCorpusRevisionCheckpointV1
          assertedBehavior: 旧读事务阻挡主文件追赶，释放reader后checkpoint回执hash匹配当次主文件。
          assertionExcerpt: expect(receipt.databaseHash).toBe(hashBytes(fs.readFileSync(handle.resolver.databasePath)));
          scenarioKind: recovered
      - id: wc-7
        from: w6
        to: w7
        label: FK检查后读主文件
        kind: call
        source:
          path: src/service/production/ProductionPersistenceContracts.ts
          symbol: createPrivateCorpusRevisionCheckpointV1
          excerpt: "databaseHash: hashBytes(fs.readFileSync(handle.resolver.databasePath)),"
        test:
          relation: direct
          path: alembic-core-architecture-atlas/probes/persistence-recovery.test.ts
          caseTitle: WAL reader blocking ends only after explicit release and checkpoint retry
          anchorSymbol: createPrivateCorpusRevisionCheckpointV1
          assertedBehavior: writer已提交2行而旧reader只见1行；释放后同context重试，回执hash等于真实主文件。
          assertionExcerpt: expect(recovered.databaseHash).toBe(recovered.actualDatabaseHash);
          scenarioKind: recovered
      - id: wc-8
        from: w7
        to: w8
        label: 绑定context与initReceipt
        kind: data
        source:
          path: src/service/production/ProductionPersistenceContracts.ts
          symbol: createPrivateCorpusRevisionCheckpointV1
          excerpt: "return freezeDeep({ ...semantic, checkpointHash: hashCanonicalJson(semantic) });"
        test:
          relation: direct
          path: alembic-core-architecture-atlas/probes/persistence-recovery.test.ts
          caseTitle: WAL reader blocking ends only after explicit release and checkpoint retry
          anchorSymbol: createPrivateCorpusRevisionCheckpointV1
          assertedBehavior: writer已提交2行而旧reader只见1行；释放后同context重试，回执hash等于真实主文件。
          assertionExcerpt: expect(recovered.databaseHash).toBe(recovered.actualDatabaseHash);
          scenarioKind: recovered
      - id: wc-9
        from: w8
        to: w9
        label: 调用者独立重验 / 比较磁盘
        kind: binding
        source:
          path: src/service/production/ProductionPersistenceContracts.ts
          symbol: validatePrivateCorpusRevisionCheckpointV1
          excerpt: const validatedInit = validatePrivateCorpusRevisionInitReceiptV1(
        test:
          relation: direct
          path: test/ProductionPersistenceContracts.test.ts
          caseTitle: refuses a checkpoint receipt while a reader prevents committed WAL pages from reaching the database
            file
          anchorSymbol: createPrivateCorpusRevisionCheckpointV1
          assertedBehavior: 旧读事务阻挡主文件追赶，释放reader后checkpoint回执hash匹配当次主文件。
          assertionExcerpt: expect(receipt.databaseHash).toBe(hashBytes(fs.readFileSync(handle.resolver.databasePath)));
          scenarioKind: recovered
configPaths:
  - package.json
  - tsconfig.json
  - config/layer-contract.json
  - config/public-api-boundary.json
truthKind: current-code
baselineCommit: 84fa5b47a656e1fc4b0f93a069fc6ecd964f8cc5
reviewDepth: L3
reviewedAt: 2026-12-12
reviewOrigin: plans/review-2026-12-12/depth.md
businessFlows:
  citations:
    approve:
      path: src/service/knowledge/RecipeProductionGateway.ts
      symbol: RecipeProductionGateway.persistPreparedReviewedCandidate
      start: 639
      end: 654
      match: assertStrictPersistenceAuthorityV1
    allow:
      path: src/service/knowledge/RecipeProductionGateway.ts
      symbol: RecipeProductionGateway
      start: 655
      end: 664
      match: STRICT_PREPARED_PERSISTENCE_UNAUTHORIZED
    inspectExisting:
      path: src/service/knowledge/RecipeProductionGateway.ts
      symbol: RecipeProductionGateway
      start: 664
      end: 672
      match: recovered
    identity:
      path: src/service/knowledge/RecipeProductionGateway.ts
      symbol: assertPreparedRecipeInspection
      start: 1843
      end: 1856
      match: STRICT_PREPARED_PERSISTENCE_DIVERGENCE
    createPrepared:
      path: src/service/knowledge/RecipeProductionGateway.ts
      symbol: RecipeProductionGateway
      start: 675
      end: 690
      match: STRICT_PREPARED_ID_DIVERGENCE
    exactTest:
      path: test/StrictPreparedRecipeGateway.test.ts
      symbol: recovers an exact persist-before-consumed row without creating a duplicate
      start: 511
      end: 513
      match: not.toHaveBeenCalled
      relation: direct
    replayedTest:
      path: test/StrictPreparedRecipeGateway.test.ts
      symbol: replays a persist-before-journal-consumed crash without a second Recipe
      start: 536
      end: 546
      match: injected-after-persist-before-consumed-crash
      relation: direct
    full:
      path: src/service/production/ProductionPersistenceContracts.ts
      symbol: createPrivateCorpusRevisionCheckpointV1
      start: 2335
      end: 2348
      match: wal_checkpoint(FULL)
    busy:
      path: src/service/production/ProductionPersistenceContracts.ts
      symbol: createPrivateCorpusRevisionCheckpointV1
      start: 2347
      end: 2360
      match: release active read transactions
    verifyDb:
      path: src/service/production/ProductionPersistenceContracts.ts
      symbol: createPrivateCorpusRevisionCheckpointV1
      start: 2361
      end: 2367
      match: integrity_check
    seal:
      path: src/service/production/ProductionPersistenceContracts.ts
      symbol: createPrivateCorpusRevisionCheckpointV1
      start: 2368
      end: 2377
      match: checkpointHash
    blockedTest:
      path: alembic-core-architecture-atlas/probes/persistence-recovery.test.ts
      symbol: WAL reader blocking ends only after explicit release and checkpoint retry
      start: 438
      end: 454
      match: "readerRows: 1"
      relation: direct
    releasedTest:
      path: alembic-core-architecture-atlas/probes/persistence-recovery.test.ts
      symbol: WAL reader blocking ends only after explicit release and checkpoint retry
      start: 455
      end: 474
      match: "writerRows: 2"
      relation: direct
    prepareRoute:
      path: src/service/production/ProductionPersistenceContracts.ts
      symbol: preparePublicKnowledgeRouteV1
      start: 1989
      end: 1997
      match: semanticRoute
    classifyRoute:
      path: src/service/production/ProductionPersistenceContracts.ts
      symbol: classifyPublicKnowledgeRouteRecoveryV1
      start: 2005
      end: 2020
      match: recover-rename-succeeded
    bytesTest:
      path: test/ProductionPersistenceContracts.test.ts
      symbol: uses byte-exact public-route crash recovery; semantic equality is not enough
      start: 1051
      end: 1065
      match: semanticHash
      relation: direct
  groups:
    - id: replay
      label: 严格重放
      question: 写入后掉线，用原来的 ID 再试会重复创建吗？
      subject: 固定已评审的候选、准备 ID、授权与预期私有版本。比较重试时检查端口看到的记录。所有调用计数只在所述范围内统计。
      axes:
        - 首次检查
        - 创建返回
        - 重试
      fields:
        - - row
          - 目标记录
          - inspection
          - 尚未检查
        - - match
          - 身份比对
          - privateCorpusRevision 等
          - 尚未比对
        - - writes
          - 创建次数
          - create()
          - "0"
        - - status
          - 持久化回执
          - status
          - 未返回
        - - pub
          - 对外可见性
          - 活动路由
          - 未验证
      contract: "@alembic/core/knowledge · persistPreparedReviewedCandidate 验证内容和授权，再比对 ID、版本、准备摘要、准入 ID、G1、准入、G2
        三个回执摘要、创作指纹、数据库及文件摘要。created 和 recovered 都不是公开切换凭据。"
      steps:
        pr-2:
          edge: pr-2
          actor: 生产网关
          action: 重验内容
          rule: 先核对评审投影和生产授权材料。
          result: 身份与内容满足准备要求。
          changes: {}
          source: approve
        pr-3:
          edge: pr-3
          actor: 授权端口
          action: 确认授权
          rule: 本次 authorizePreparedRecipe 返回 true。
          result: 允许查询准备好的目标。
          changes: {}
          source: allow
        present:
          edge: pr-4
          actor: 检查端口
          action: 发现已有记录
          rule: 检查返回同 ID 的非空记录。
          result: 检查时不调用 create。
          changes:
            row: 已存在
          source: inspectExisting
        pr-4:
          edge: pr-4
          actor: 生产网关
          action: 复用原记录
          rule: 十个身份字段全部匹配。
          result: 返回 recovered，不新增 UUID 或记录。
          changes:
            match: 10 项匹配
            status: recovered
          source: inspectExisting
        pr-10:
          edge: pr-10
          actor: 生产网关
          action: 拒绝旧版本
          rule: 只改变 privateCorpusRevision，其他输入保持不变。
          result: 身份检查失败，不覆盖已有记录。
          changes:
            match: 私有版本不符
            status: 未签发 · 冲突
          source: identity
        pr-5:
          edge: pr-5
          actor: 检查端口
          action: 确认目标缺失
          rule: inspect 返回空才允许创建。
          result: 仍沿用已准备的 ID。
          changes:
            row: 缺失
          source: inspectExisting
        create:
          edge: pr-5
          actor: 知识服务
          action: 保存目标
          rule: 按预留身份创建。中断例由内存端口先保留 inspection。
          result: 此时只确认目标已留在端口中，尚无本次返回值。
          changes:
            row: 端口已有记录
            writes: "1"
          source: createPrepared
        pr-7:
          edge: pr-7
          actor: 生产网关
          action: 检查读回
          rule: 创建返回原 ID，重新读取并校验目标。
          result: 返回 created，未分配新 ID。
          changes:
            match: 10 项匹配
            status: created
          source: createPrepared
        pr-11:
          edge: pr-11
          actor: 创建端口
          action: 写后抛错
          rule: 端口保存后、网关取得返回值前抛错。
          result: 第一次调用就此结束，未返回 created。
          changes:
            status: 写后抛错 · 未返回
          source: createPrepared
        pr-13:
          edge: pr-13
          actor: 调用方
          action: 用原请求重试
          rule: 同一准备身份再次提交，重新通过内容校验和授权。
          result: 由调用方明确发起第二次检查。
          changes: {}
          source: allow
      cases:
        - id: exact
          title: 重试时完全匹配
          inputs:
            - 已存在 · 版本正确
            - 没有再次创建
            - 只看恢复调用
          path:
            - pr-2
            - pr-3
            - present
            - pr-4
          final: 直接复用已有记录，这次 create 为零次。
          returned: status = recovered
          remains: 还要核对后续日志与公开路由。
          assertion: exactTest
          run: V08-P2
          against: conflict
          boundary: V08-P2 在检查端口内验证精确重放，没有额外创建。未触发实际公开安装。
        - id: conflict
          title: 重试时版本冲突
          inputs:
            - 已存在 · 旧版本
            - 没有再次创建
            - 只看恢复调用
          path:
            - pr-2
            - pr-3
            - present
            - pr-10
          final: 旧版本不匹配，拒绝复用和覆盖。
          returned: STRICT_PREPARED_PERSISTENCE_DIVERGENCE
          remains: 先纠正版本与评审身份。不能靠无限重试或换新 ID 消除冲突。
          route: conflict
          against: exact
        - id: replay
          title: 写后抛错再试
          inputs:
            - 缺失
            - 先存后抛错
            - 原请求重试
          path:
            - pr-2
            - pr-3
            - pr-5
            - create
            - pr-11
            - pr-13
            - present
            - pr-4
          final: 第一次未取得回执，第二次复用，累计只创建一次。
          returned: status = recovered
          remains: 重试前应保留 preparedRecipeId、私有版本及摘要。回执不证明文件已在真实崩溃后恢复。
          route: replay
          against: created
          recover: pr-13
          assertion: replayedTest
        - id: created
          title: 首次创建成功
          inputs:
            - 缺失
            - 正常返回
            - 无需重试
          path:
            - pr-2
            - pr-3
            - pr-5
            - create
            - pr-7
          final: 按准备 ID 创建并读回，未分配新 UUID。
          returned: status = created
          remains: 持久化成功后，公开安装与版本切换还要分开验证。
          route: created
          against: replay
    - id: wal
      label: 检查点
      question: 写端已经读到两行，为什么还不能封存？
      subject: 同一私有版本的两个连接。读端保留只有 1 行时的事务，写端已提交第 2 行。V09-W3 记录了阻挡和解除后的两次读回。
      axes:
        - 旧读事务
      fields:
        - - reader
          - 读端事务
          - inTransaction
          - 持有旧快照
        - - writer
          - 写端记录
          - writerRows
          - 2 行 · 已提交
        - - read
          - 读端记录
          - readerRows
          - 1 行
        - - receipt
          - 检查点
          - checkpointHash
          - 未签发
        - - disk
          - 主文件
          - databaseHash
          - 未验证
      contract: "@alembic/core/production · createPrivateCorpusRevisionCheckpointV1 先重验句柄、运行时和当前上下文。FULL 返回 busy
        或页数未追齐时抛错。只有完成完整性与外键检查，才对当时的主文件计算摘要。"
      steps:
        wc-1:
          edge: wc-1
          actor: 检查点服务
          action: 尝试追赶
          rule: 在读端仍持有快照时请求 FULL。
          result: 写端提交已经成立，不能据此推断主文件已追齐。
          changes: {}
          source: full
        wc-2:
          edge: wc-2
          actor: 检查点服务
          action: 拒绝签发
          rule: FULL 未返回完整状态、busy 非零或 log 与 checkpointed 不等。
          result: 本次调用在计算主文件摘要前抛错，没有撤销写入。
          changes:
            receipt: 拒绝签发
            disk: 未追齐 · 无凭据
          source: busy
        release:
          edge: wc-4
          actor: 读事务持有方
          action: 释放旧事务
          rule: 由调用者对读连接执行 ROLLBACK，写事务不参与。
          result: 旧快照已释放，没有撤销第 2 行。
          changes:
            reader: 已释放
            read: 待重新读取
          source: releasedTest
        wc-5:
          edge: wc-5
          actor: 调用方
          action: 再次请求 FULL
          rule: 仍使用原 handle、runtime 和 expected context。
          result: 第二次追赶完成，仍需校验。
          changes:
            disk: 页已追齐
          source: full
        wc-6:
          edge: wc-6
          actor: 检查点服务
          action: 验证主库
          rule: integrity_check 为 ok 且没有外键违规。
          result: 具备计算摘要的条件。
          changes: {}
          source: verifyDb
        wc-8:
          edge: wc-8
          actor: 检查点服务
          action: 绑定摘要
          rule: 读取主文件字节，绑定初始化回执和当前身份。
          result: 签发 checkpointHash。
          changes:
            receipt: 已签发
            disk: 已生成摘要
          source: seal
        read:
          edge: wc-9
          actor: 调用方
          action: 再次读回
          rule: 读取两个连接和主文件，比较摘要及已追赶页数。
          result: 两个连接均读到 2 行，回执摘要与主文件一致。
          changes:
            read: 2 行
            disk: 摘要与磁盘一致
          source: releasedTest
      cases:
        - id: blocked
          title: 保持旧读事务
          inputs:
            - 保持
          path:
            - wc-1
            - wc-2
          final: 写端仍有两行，读端只见一行，本次无回执。
          returned: PRIVATE_CORPUS_REVISION_WAL_CHECKPOINT_INCOMPLETE
          remains: 单纯重放写入不能释放旧读事务。应由持有方先结束事务。
          against: released
          assertion: blockedTest
          run: V09-W3
          boundary: 只看 V09-W3 的第一次失败和 blocked 读回。没有从本次失败推断丢失提交。
        - id: released
          title: 释放后重试
          inputs:
            - 失败后释放并重试
          path:
            - wc-1
            - wc-2
            - release
            - wc-5
            - wc-6
            - wc-8
            - read
          final: 两端都读到两行，取得检查点回执。
          returned: checkpointHash · 已校验
          remains: 检查点只确认当前版本的主文件。公开切换仍需独立证据。
          against: blocked
          recover: release
          assertion: releasedTest
          run: V09-W3
          boundary: V09-W3 的同一夹具释放读事务后重试，再按磁盘字节独立验算。
    - id: serving
      label: 公开切换
      question: 公开路由语义相同，能直接认定切换完成吗？
      subject: 固定已准备的路由，假定其身份、清单和时间均合法。只改变重开时读到的规范字节。示例中的两个时间戳相差一秒。
      axes:
        - 当前路由
      fields:
        - - current
          - 读回字节
          - currentCanonicalBytes
          - 尚未读入
        - - hash
          - 字节比对
          - routeBytesHash
          - 未比对
        - - intent
          - 恢复决定
          - PublicKnowledgeRouteRecoveryDecisionV1
          - 未返回
        - - public
          - 对外可见性
          - 宿主读取
          - 未验证
      contract: "@alembic/core/production · preparePublicKnowledgeRouteV1 生成规范字节、字节摘要和排除 committedAt
        的语义摘要。classifyPublicKnowledgeRouteRecoveryV1 只返回分类。安装、改名与实际读取均由宿主核验。"
      steps:
        st-c6:
          edge: st-c6
          actor: 生产合同
          action: 准备路由
          rule: 规范化后分别计算 routeBytesHash 与 semanticHash。
          result: 已得到预期字节，不代表宿主执行过切换。
          changes: {}
          source: prepareRoute
        same:
          edge: st-c6
          actor: 恢复分类器
          action: 读到相同字节
          rule: 当前字节与准备字节完全相同，且其字节摘要一致。
          result: 满足已完成改名的恢复条件。
          changes:
            current: 与准备值一致
            hash: 一致
          source: classifyRoute
        time:
          edge: st-c6
          actor: 恢复分类器
          action: 时间差一秒
          rule: 只改 committedAt，semanticHash 仍相等，但规范字节已变化。
          result: 字节比对不相等。
          changes:
            current: 仅时间不同
            hash: 不一致
          source: classifyRoute
        "null":
          edge: st-c6
          actor: 恢复分类器
          action: 未读到路由
          rule: 传入的当前值是 null。
          result: 建议写入准备好的路由，函数本身不写文件。
          changes:
            current: "null"
            hash: 未比对
            intent: 建议写入
          source: classifyRoute
        pass:
          edge: st-c6
          actor: 恢复分类器
          action: 返回已完成
          rule: 两个字节条件同时满足。
          result: 返回恢复分类，未触发二次写入。
          changes:
            intent: 认定改名已完成
          source: classifyRoute
        stop:
          edge: st-c6
          actor: 恢复分类器
          action: 报告冲突
          rule: 已存在但不能逐字节匹配。
          result: 分类为冲突，不能据此覆盖当前路由。
          changes:
            intent: 冲突 · 停止
          source: classifyRoute
        manifest:
          edge: st-c5
          actor: 生产合同
          action: 确认服务清单
          rule: 假定覆盖、验证与来源都已核对。此处只追踪提交给公开路由的清单摘要。
          result: 取得清单身份，尚未安装路由。
          changes: {}
      cases:
        - id: conflict
          title: 时间差一秒
          inputs:
            - 同语义 · 时间不同
          path:
            - manifest
            - st-c6
            - time
            - stop
          final: 字节不同，恢复判为冲突。
          returned: conflict
          remains: 查当前字节和准备时间。仅语义摘要一致不足以跳过冲突。
          against: same
          assertion: bytesTest
          boundary: 直接断言覆盖三种恢复决定与同语义不同字节，不包含宿主安装或线上可见性。原图 st-c6 对应准备路由，分类器是后续单独的公开函数。
        - id: same
          title: 字节完全一致
          inputs:
            - 完全相同
          path:
            - manifest
            - st-c6
            - same
            - pass
          final: 分类器允许按已改名恢复。
          returned: recover-rename-succeeded
          remains: 需另从宿主读活动路由，确认能否对外服务。
          against: conflict
          assertion: bytesTest
          boundary: 直接断言覆盖三种恢复决定与同语义不同字节，不包含宿主安装或线上可见性。原图 st-c6 对应准备路由，分类器是后续单独的公开函数。
          route: serving
        - id: empty
          title: 路由缺失
          inputs:
            - "null"
          path:
            - manifest
            - st-c6
            - "null"
          final: 返回写入建议，尚未写入。
          returned: write-prepared-route
          remains: 由宿主按准备字节执行安装，再重新核对。
          against: same
          assertion: bytesTest
          boundary: 直接断言覆盖三种恢复决定与同语义不同字节，不包含宿主安装或线上可见性。原图 st-c6 对应准备路由，分类器是后续单独的公开函数。
readingLab:
  title: "写入完成后，谁能切换公开版本？"
  record: "严格生产使用已评审的内容、版本和准备好的 ID。这是独立流程，普通提案维护不会自动进入这条路线。"
  contract: "宿主把已准备的候选和授权端口交给 @alembic/core/knowledge 的 RecipeProductionGateway，取得持久化回执或拒绝原因。@alembic/core/production 提供清单构造函数，宿主负责安装和切换。"
  rows: [["目标记录","已准备ID","inspection"],["持久化","尚待核实","回执与条目ID"],["公开读取","原版本","宿主路由与清单"]]
  citations:
    replayTest:
      path: "test/StrictPreparedRecipeGateway.test.ts"
      symbol: "replays a persist-before-journal-consumed crash without a second Recipe"
      start: 544
      end: 546
      match: "expect(create).toHaveBeenCalledTimes(1)"
      relation: "direct"
  routes:
    - id: "created"
      title: "目标不存在"
      answer: "只有授权通过且确认目标不存在，才创建并按准备好的 ID 回读。"
      path: [["pr-2","核对内容"],["pr-3","授权"],["pr-5","确认缺失"],["pr-7","创建后回读"]]
      values: ["按原 ID 创建","created","未据此切换"]
      stop: "创建结果与事先确认的 ID 一致，未分配新 UUID。"
      check: "核对回执和版本，再检查公开清单与宿主安装结果。"
      boundary: "V08-P1 验证端口合同内的 ID 与返回值，未执行真实公开切换。"
      assertion: "pr-7"
      run: "V08-P1"
      compare: "pr-5"
    - id: "replay"
      title: "写入后中断"
      answer: "按原身份重试，已有记录完全一致时复用，不再次创建。"
      path: [["pr-11","写后抛错"],["pr-13","原请求重试"],["pr-3","再次授权"],["pr-4","核对已有记录"]]
      values: ["同一条记录","recovered · 共创建 1 次","未据此切换"]
      stop: "第一次创建已经留下可检查的记录，第二次只核对并返回 recovered。"
      check: "保留准备好的 ID、私有版本与内容摘要。不能换新 ID 绕过冲突。"
      boundary: "V08-P3 在内存端口模拟写后抛错，没有验证进程崩溃时的物理落盘。"
      assertion: "replayTest"
      run: "V08-P3"
      compare: "pr-4"
    - id: "conflict"
      title: "版本冲突"
      answer: "读回身份与批准版本不同，停止复用，也不覆盖旧记录。"
      path: [["pr-2","核对内容"],["pr-3","核验授权"],["pr-10","发现版本冲突"]]
      values: ["保留冲突记录","未取得有效回执","未据此切换"]
      stop: "检查发现旧版本，拒绝继续。"
      check: "核对版本、ID 与评审材料。确认原因前不要循环重试。"
      boundary: "V08-P4 分别验证授权拒绝和旧版本冲突，这里只读后一个分支。"
      assertion: "pr-10"
      run: "V08-P4"
      compare: "pr-10"
    - id: "serving"
      title: "核对公开切换"
      answer: "清单绑定验证结果。是否真的可读，要从宿主当前路由确认。"
      path: [["st-c2","核对同链绑定"],["st-c4","核对完整集合"],["st-c5","生成服务清单"],["st-c6","交给宿主"]]
      values: ["有持久化凭据","清单绑定验证摘要","仍需宿主确认"]
      stop: "本仓可核对清单身份与验证输入。实际安装和活动版本切换在外层。"
      check: "按当前公开入口读取活动版本，比较 manifestHash 和 lineage。"
      boundary: "直接断言覆盖验证摘要改变时清单身份改变。没有跨仓联合运行。"
      assertion: "st-c5"
dependencyGuide:
  title: 严格生产如何从事实走到写入授权？
  lead: 从 StrictProductionAuthority 追到事实执行、语义复核和持久化合同。写入网关消费授权，最终可服务状态还要另行核验。
  authority: 事实执行按计划产生证据，复核检查请求身份。持久化用已准备的身份检查目标记录，已有内容完全吻合时可复用，冲突时停止。
  failure: 返回错误前写入可能已经生效。保留原身份并重读目标，按原请求显式重试。持久化回执本身无法证明宿主已经安装并切换。
  proof: [strict-authority/st-a1, strict-prepared-replay/pr-4, strict-prepared-replay/pr-11, strict-prepared-replay/pr-13, strict-final-serving/st-c1]
  files:
    src/service/production/StrictProductionAuthority.ts: [entry, 核准生产请求, entry]
    src/service/production/StrictFactExecution.ts: [service, 执行事实检查, main]
    src/service/production/ProductionPersistenceContracts.ts: [contract, 约束持久化身份, main]
    src/service/production/StrictAnalysisContracts.ts: [contract, 校验分析合同, more]
    src/service/production/DurableSemanticDispositionReviewAuthority.ts: [service, 复核持久证据, main]
    src/service/production/SemanticDispositionReviewExecution.ts: [service, 执行语义处置, main]
    src/service/plan/intent/coldStartProductionPlan.ts: [domain, 构造生产计划, more]
    src/service/production/PrivateCorpusRevisionResolver.ts: [store, 定位私有版本, more]
    src/service/knowledge/RecipeProductionGateway.ts: [entry, 接收写入授权, main]
dependencySelection:
  - src/service/production/StrictProductionAuthority.ts
  - src/service/production/StrictFactExecution.ts
  - src/service/production/ProductionPersistenceContracts.ts
  - src/service/production/StrictAnalysisContracts.ts
  - src/service/production/DurableSemanticDispositionReviewAuthority.ts
  - src/service/production/SemanticDispositionReviewExecution.ts
  - src/service/plan/intent/coldStartProductionPlan.ts
  - src/service/production/PrivateCorpusRevisionResolver.ts
  - src/service/knowledge/RecipeProductionGateway.ts
  - src/service/knowledge/KnowledgeService.ts
sourceFingerprint: dd69171ac7cf27cd3e4ce4308a17dfe57d17993224afb597c333a945f4f72f9b
contextFingerprint: 9c8b07fcb96f698e5e5261b97f91d21c88e0eb13990de55e32ea26b4034eda4d
moduleDetails:
  - name: 严格事实执行：完整冻结subject
    entry:
      path: src/service/production/StrictFactExecution.ts
      symbol: executeStrictFactScheduleV1
      excerpt: verifyStrictFactExecutionInputs(input);
    input: 认证artifact、planningFacts、catalog/schedule、完整subject与witness bindings、已注册backend
    output: facts、每义务/每文件执行receipt与manifest
    calls: verifyStrictFactExecutionInputs；executeStrictFactObligation；createStrictFactScheduleResult
    sideEffects: 读冻结字节，执行已注册真实backend；内存登记authority，不调用模型
    limits: 缺backend/witness不以空成功替代；部分失败保留账目但整harvest不放行局部facts
    id: M15-01
    aliases:
      - 严格事实执行完整冻结subject
    graphRefs:
      - strict-facts
    failureRefs: []
    apiRefs:
      - ./host-agent-workflows
      - ./production
  - name: V4 review request：绑定完整证据与固定prompt
    entry:
      path: src/service/production/SemanticDispositionReviewExecution.ts
      symbol: createAgentSemanticDispositionReviewRequestV4
      excerpt: assertSemanticDispositionReviewRequestV1(input.semanticRequest);
    input: semanticRequest与由实际读取认证的evidenceAuthorities
    output: 规范request、requestHash、compiledPrompt与promptHash
    calls: assertSemanticDispositionReviewRequestV1；assertAndFreezeEvidenceAuthorityV4；evidenceSummaryFromAuthorityV4；JSON.stringify（固定prompt）；hashBytes；hashCanonicalJson
    sideEffects: 纯构造验证；不调用模型或存储
    limits: 同一物理证据跨scale/harvest必须完整集合，重排/遗漏不能重新hash自证
    id: M15-02
    aliases:
      - v4-review-request绑定完整证据与固定prompt
    graphRefs:
      - strict-durable-review
    failureRefs: []
    apiRefs: []
  - name: V4 host execution：真实adapter调用与独立性
    entry:
      path: src/service/production/SemanticDispositionReviewExecution.ts
      symbol: createAgentSemanticDispositionReviewHostGatewayV4
      excerpt: SEMANTIC_DISPOSITION_HOST_AUTHORITIES_V4.set(authority, state);
    input: reviewerModelLoadReceipt与invoke adapter
    output: 带进程内authority的execute；产出验证后的host execution和decision
    calls: executeAgentSemanticDispositionReviewV4；adapter.invoke；buildSemanticDispositionReviewExecutionV4
    sideEffects: WeakMap存储adapter与已接受execution/invocation/output集合；invoke可有真实宿主效果
    limits: 必须success/无tools/JSON精确匹配；reviewer独立于Producer；重复检测在invoke之后，不保证模型只调用一次
    id: M15-03
    aliases:
      - v4-host-execution真实adapter调用与独立性
    graphRefs:
      - strict-durable-review
    failureRefs:
      - stf-host-output-independence
      - stf-host-execution-reused
    apiRefs: []
  - name: V5 durable gateway：实际取证与签名
    entry:
      path: src/service/production/DurableSemanticDispositionReviewAuthority.ts
      symbol: createAgentSemanticDispositionReviewDurableGatewayV5
      excerpt: const loaded = await input.evidenceStore.load(
    input: 预批准trust坐标、Ed25519私钥、reviewerHost和evidenceStore adapters
    output: signed attestation、evidenceLoadReceipts与trustPolicy
    calls: evidenceStore.load；createSemanticDispositionReviewEvidenceAuthorityV4；createAgentSemanticDispositionReviewRequestV4；hostGateway.execute；createDurableAttestationV5
    sideEffects: 调用证据store与host；本函数本身不持久保存receipt文件
    limits: loadOperationId只在单次execute内唯一；每次load要与证据ID/session/role/harvest集合相符；失败无有效attestation
    id: M15-04
    aliases:
      - v5-durable-gateway实际取证与签名
    graphRefs:
      - strict-durable-review
    failureRefs:
      - stf-evidence-load
    apiRefs:
      - ./host-agent-workflows
  - name: V5 durable verifier：新进程可复验
    entry:
      path: src/service/production/DurableSemanticDispositionReviewAuthority.ts
      symbol: assertSemanticDispositionReviewDurableAttestationV5
      excerpt: assertEvidenceStoreLoadReceiptsV5(
    input: serialized attestation与调用方预先批准expectedTrustPolicy
    output: 验证成功返回void；不符则带code抛错
    calls: assertSemanticDispositionReviewTrustPolicyV3；assertSemanticDispositionReviewExecutionStructureV4ForDurableTrust；assertEvidenceStoreLoadReceiptsV5；verifyAttestationSignatureV3
    sideEffects: 纯验证，无数据库消耗记录
    limits: 不依赖producer WeakMap；签名验证不构成跨进程一次消费账本；不得从attestation自带字段自选信任根
    id: M15-05
    aliases:
      - v5-durable-verifier新进程可复验
    graphRefs:
      - strict-durable-review
    failureRefs:
      - stf-durable-tamper
    apiRefs:
      - ./production
  - name: Main消费合同：绑定当前预期请求
    entry:
      path: src/service/production/DurableSemanticDispositionReviewAuthority.ts
      symbol: consumeMainSemanticDispositionReviewDurableAttestationV5
      excerpt: assertSemanticDispositionReviewDurableAttestationV5(input);
    input: attestation、expectedSemanticRequest、expectedTrustPolicy
    output: KnowledgeDispositionReviewV1，绑定semanticExecutionResultHash
    calls: assertSemanticDispositionReviewDurableAttestationV5；assertSemanticDispositionReviewRequestV1；createKnowledgeDispositionReviewV1
    sideEffects: 纯构造review；不写入producer/consumer日志
    limits: requestHash和完整canonical request都须等于预期；不能把别次有效签名移用到当前处置
    id: M15-06
    aliases:
      - main消费合同绑定当前预期请求
    graphRefs:
      - strict-durable-review
    failureRefs:
      - stf-current-request-mismatch
    apiRefs:
      - ./production
  - name: private revision：耐久命名空间与checkpoint
    entry:
      path: src/service/production/ProductionPersistenceContracts.ts
      symbol: initializePrivateCorpusRevisionV1
      excerpt: const prepared = preparePrivateCorpusRevisionRoot(baseResolver, input);
    input: workspace resolver、run/revision/fixpoint/config/migration身份；恢复另用sealed receipt
    output: 受授权handle/runtime/initReceipt；checkpoint另产DB字节hash回执
    calls: preparePrivateCorpusRevisionRoot；openAlembicDatabase；createPrivateCorpusRevisionInitReceipt
    sideEffects: 创建独占leaf并执行迁移；rehydrate是独立入口只打开已有库；checkpoint FULL WAL会写主DB
    limits: 初始化失败可能留leaf；不自动删除证据；WAL未全落主DB不能签hash；旧handle替换后失效
    id: M15-07
    aliases:
      - private-revision耐久命名空间与checkpoint
    graphRefs: []
    failureRefs:
      - stf-wal-not-sealed
    apiRefs:
      - ./production
      - ./workspace
  - name: 统一authority：证据集合守恒重验
    entry:
      path: src/service/production/StrictProductionAuthority.ts
      symbol: createStrictProductionAuthorityReceiptV1
      excerpt: validateScheduleLineage(input);
    input: schedule lineage、fact/population/cluster/review/fixpoint、候选/准入/终态及资源cap
    output: authorityHash与被消费证据摘要、资源守恒
    calls: validateFactExecution；validatePopulations；validateSemanticDispositionReviewExecutions；validateClusters；validateCandidateAndAdmissionConservation
    sideEffects: 纯验证与冻结receipt；无真实发布或外层route切换
    limits: 现有Atlas证据未找到直接外层consumer；统一入口可用不等于外层已收口；R01 value/hash重验缺口仍在
    id: M15-08
    aliases:
      - 统一authority证据集合守恒重验
    graphRefs: []
    failureRefs:
      - stf-r01-value-integrity-gap
    apiRefs:
      - ./production
  - id: M15-09
    name: ObservationPopulation：每条观察与执行分母守恒
    entry:
      path: src/service/production/StrictAnalysisContracts.ts
      symbol: canonicalizeObservationPopulationV1
      excerpt: const execution = validatePopulationExecutionReceipts(input, denominator);
    input: populationId/revision/parentPopulationHash/sourceRevisionVectorHash；expected observation/obligation 与
      receipt/output/denominator hashes；五类观察和 omitted IDs；实际 executionReceipts。
    output: 按 ID 规范的 ObservationPopulationV1、conservation、completion=complete|unknown、populationHash。revision=1 无
      parent，后续 revision 必须带 parent。
    calls: revision→rows→denominator→execution receipts→观察 lineage/duplicate
      target/no-pattern→conservation→receipt conservation；complete 还要求 caller complete、无
      truncation/continuation/omitted/error。
    sideEffects: 纯内存规范化与冻结。不会扫描源码、补跑缺失义务或删除失败观察；unknown 返回保留输入中的可解释分母。
    limits: 只有哈希字符串而没有实际执行 receipt，不能签出 complete；每个 disposition 的去向需与 expected IDs 一致。canonicalizer 只核验本合同，完整 fact
      value 真实性仍受 R01 已知缺口约束。
    graphRefs:
      - strict-population-cluster-formation
    failureRefs:
      - stf-population-unknown
    apiRefs:
      - ./host-agent-workflows
      - ./production
    aliases: []
  - id: M15-10
    name: KnowledgeClusterSet：成员证据与逐观察处置
    entry:
      path: src/service/production/StrictAnalysisContracts.ts
      symbol: canonicalizeKnowledgeClustersV1
      excerpt: const dispositions = [...observations.keys()]
    input: 已构造 population 与 Analyst 提供的 clusters（机制内容、observationIds、全部 mechanismEvidenceFactIds、lens
      IDs），以及未成簇观察的 nonClusteredDispositions。
    output: 每个簇的 canonical clusterId/memberLineage/成员 facts、subject/variant/outlier/negativeControl 聚合；每条 accepted
      observation 恰一条 disposition；clusterSetHash。
    calls: canonicalizeKnowledgeCluster→校验重复
      cluster/disposition→createKnowledgeClusterDisposition→validateNonClusteredDisposition；discarded 必须独立
      review 绑定同 population 和精确提案，unresolved 必须 owner/resumePoint。
    sideEffects: 不自动推断或生成语义机制，不调用模型，不改变 population。一个 observation 可属于多个簇，但不能同时被声明 non-clustered。
    limits: 同名 mechanismKey 不是合并授权：机制内容与所有成员 fact 也进入身份。unknown population 可以被规范化，不因此变成可终结的生产授权；终态须由后续
      authority/fixpoint 再验。
    graphRefs:
      - strict-population-cluster-formation
    failureRefs:
      - stf-cluster-member-evidence
    apiRefs:
      - ./host-agent-workflows
      - ./production
    aliases: []
  - id: M15-11
    name: InductionReceipt：重复模式、有界单例与零假设复核
    entry:
      path: src/service/production/StrictAnalysisContracts.ts
      symbol: createInductionReceiptV1
      excerpt: validateInductionObservationMode(input.mode, observationIds);
    input: populationHash/clusterHash/clusterId/observationIds/currentAnalysisFixpointHash；mode；调用者提出的
      hypotheses（ID、statement、premiseFactIds）；零假设时的 reason 与独立 disposition review。
    output: 规范、冻结的 InductionReceiptV1 和 receiptHash；保留 mode、当前 fixpoint、假设及零假设 review ID。
    calls: 验证 fixpoint SHA→规范 observations 并核对 mode→规范 grounded hypotheses→核验 zeroReview
      integrity→validateZeroInductionDisposition→hash。
    sideEffects: 无生成式推理或 I/O；函数只构造/拒绝调用者提供的结果。不会把单例扩写成重复规律，也不会自动申请独立 review。
    limits: recurring 至少2条不同观察，bounded-singleton 恰好1条。空 hypotheses 需要匹配
      population、cluster、observations、mode、reason 和当前 fixpoint 的 pass review；单个 receiptId
      字符串不足。事实集合与簇内容的全链重验仍在统一 authority。
    graphRefs:
      - strict-induction-falsification-formation
    failureRefs:
      - stf-induction-mode
      - stf-induction-zero-unreviewed
    apiRefs:
      - ./host-agent-workflows
      - ./production
    aliases: []
  - id: M15-12
    name: FalsificationReceipt：已登记反证、真实执行与三种判定
    entry:
      path: src/service/production/StrictAnalysisContracts.ts
      symbol: createFalsificationReceiptV1
      excerpt: const verdict = decideFalsificationVerdict(executions, enrolledCounterqueryIds);
    input: hypothesisId、enrolledCounterqueryIds、CounterqueryExecutionV1（execution receipt 与
      counterexampleFactIds）、required/not-required applicability、currentAnalysisFixpointHash、独立
      dispositionReview。
    output: 冻结的 FalsificationReceiptV1、receiptHash，verdict 为 unknown/refuted/survived/not-required。每项反例必须属于相应
      execution receipt emittedFactIds。
    calls: review integrity/current fixpoint→执行去重并检查 enrolled/receipt 身份→applicability→精确提案 hash→not-required
      专门分支，或校验 review执行集合→判定完整性和反例。
    sideEffects: 不会运行 counterquery、寻找反例或重试；只核验已提供的执行和独立评审材料。
    limits: required 至少登记一项；漏执行、failed/unknown、零 expectedFileCount、未完全 inspected、truncated/continuation 均使 verdict
      unknown。survived 只对已登记且完整执行的范围成立；not-required 需要 review 证明且登记/执行都为空。
    graphRefs:
      - strict-induction-falsification-formation
    failureRefs:
      - stf-falsification-unknown
      - stf-falsification-receipt-tamper
    apiRefs:
      - ./host-agent-workflows
      - ./production
    aliases: []
  - id: M15-13
    name: G1 与全库 Admission：先验投影，准入不写入
    entry:
      path: src/service/knowledge/RecipeProductionGateway.ts
      symbol: RecipeProductionGateway
      excerpt: return executeStrictCandidateAdmission({
    input: CreateRecipeItem、reviewedProjection、G1 receipt、run/fixpoint/private revision 坐标；注入完整 accepted corpus
      inspector 与 consolidation advisor。
    output: StrictCandidateAdmissionResultV1：与同一 reviewed fingerprint 绑定的 admission 结果和 corpus inspection；尚无新的
      Recipe 持久写入。
    calls: admitCandidate 检查必要 adapter/G1 pass/投影相同后 executeStrictCandidateAdmission；加载完整 corpus，再运行现有
      validation/dedup/consolidation 并构造 receipt。
    sideEffects: 读取完整 accepted corpus；此准入方法不调用 KnowledgeService.create/update 或 proposal 写路径。G1 receipt 自身是轴结果的纯构造。
    limits: 缺 inspector/advisor、G1 mismatch 或 corpus incomplete/truncated 必须停止；不得用局部搜索结果冒充完整 accepted corpus。准入与后续
      G2/持久化是独立调用。
    graphRefs:
      - strict-admission-persistence
    failureRefs:
      - stf-admission-corpus-incomplete
    apiRefs:
      - .
      - ./knowledge
    aliases: []
  - id: M15-14
    name: 独立 G2：固定准入链上的语义决策
    entry:
      path: src/service/production/ProductionPersistenceContracts.ts
      symbol: createStrictG2ReceiptV1
      excerpt: if (producer.identity === reviewer.identity) {
    input: 同 candidate fingerprint 的 G1 pass、Admission admit；producer/reviewer 身份；六轴
      rows、novelty、duplicate、repairAttempt、calibration/ruleVersion 与 permittedRepairFields。
    output: 包含 G1/Admission hashes、run/fixpoint/private revision、各轴与 novelty/duplicate 决策的
      StrictG2ReceiptV1；deriveStrictG2Verdict 决定 verdict。
    calls: 先 assert G1/Admission 完整性和 fingerprint 链，再规范并区分 producer/reviewer；duplicate 必须与同一 corpus revision/算法的
      no-match 一致；规范修复字段后冻结。
    sideEffects: 纯构造，不调用评审模型、Admission 或 prepared writer；也不因构造成功而自动创建 recipe。
    limits: producer/reviewer 同身份拒绝；admission 的合并/重复结果不能改写成 admit；只有 revise 可带 permittedRepairFields。此卡不把 V5
      知识处置评审自动等同于候选 G2。
    graphRefs:
      - strict-admission-persistence
    failureRefs: []
    apiRefs:
      - ./knowledge
      - ./production
    aliases: []
  - id: M15-15
    name: Prepared 持久化：确定 ID、journal 授权与精确读回
    entry:
      path: src/service/knowledge/RecipeProductionGateway.ts
      symbol: RecipeProductionGateway
      excerpt: const existing = await this.#inspectPreparedRecipe(prepared);
    input: reviewed item/projection；prepareRecipePersistenceV1 派生的 ID 和预期 DB/file/journal hashes；G1/Admission/G2
      同链 receipts；journalToken 与 authorize/inspect adapters。
    output: created或recovered及strictUuidAllocations=0；写前拒绝、ID分歧、读回缺失或读回冲突均抛错。
    calls: 先同步admit source、端口存在、authored projection和G1→Admission→G2；再await authorize，再await
      inspect；existing全10字段匹配则recovered。missing才await create，核对ID后再次await inspect并返回created。
    sideEffects: Core只执行注入的授权/inspection/knowledgeService.create协议。create已产生效果后抛错会直接传播，无内部回滚、自动重试或journal consumed写入。
    limits: preparedRecipeId仅绑定规定的5项身份，preparedHash另外绑定cell/parents/expected hashes/journal
      step；ID一致不足。inspection只比较端口返回的10字段，不负责重新计算文件/DB
      hash。V08是内存/注入端口合同；返回recovered不证明refs、coverage、Serving或外层journal完成。
    graphRefs:
      - strict-admission-persistence
      - strict-final-serving
      - strict-prepared-replay
    failureRefs:
      - stf-prepared-authority-mismatch
      - stf-prepared-after-write
      - stf-prepared-authorization
      - stf-prepared-inspection-conflict
      - stf-prepared-item-mismatch
    apiRefs:
      - .
      - ./knowledge
    aliases: []
  - id: M15-16
    name: Coverage 到 Serving：逐段绑定，公开切换由调用者完成
    entry:
      path: src/service/production/ProductionPersistenceContracts.ts
      symbol: createFinalCoverageBindingReceiptV1
      excerpt: assertCandidateCoverageReceiptHash(input.candidateCoverage);
    input: candidate coverage 的完整 required cells 与 production binding hashes；实际 G4/candidate data manifest；final
      recipe IDs/fingerprints；serving validation/vector/certified facts 与 route lineage。
    output: 独立的 CandidateCoverageReceipt、FinalCoverageBindingReceipt、ServingSnapshotManifest 和
      PreparedPublicKnowledgeRoute。每段各有 hash，不能相互替代。
    calls: createCandidateCoverageReceiptV1 拒绝 missing/duplicate/nonterminal
      cells；createFinalCoverageBindingReceiptV1 重验 candidate hash 与相同 cell/recipe
      集合；createServingSnapshotManifestV1 绑定 validation hash；preparePublicKnowledgeRouteV1 仅返回 canonical
      bytes，classify... 按字节分类恢复。
    sideEffects: 这些构造器不查询磁盘、不执行 G4/向量检索、不 rename 公共路由。实际检查、收集各 hash 和原子切换由外层显式调用方负责。
    limits: content-ready candidate 与 final ready 不同；hash 绑定不证明被引用材料确实执行。公开 route 时间变化即使 semanticHash 相同也可能 byte
      conflict；不得把语义相等当作可覆盖授权。
    graphRefs:
      - strict-final-serving
      - strict-recovery
    failureRefs:
      - stf-coverage-nonterminal
      - stf-route-byte-conflict
    apiRefs:
      - ./knowledge
      - ./production
    aliases: []
  - id: M15-17
    name: Private revision checkpoint：读事务、主文件与回执边界
    entry:
      path: src/service/production/ProductionPersistenceContracts.ts
      symbol: createPrivateCorpusRevisionCheckpointV1
      excerpt: runtime.sqlite.pragma('wal_checkpoint(FULL)')
    input: 同revision的注册handle/runtime、expectedCurrentContext；数据库可能存在已提交但尚在WAL的页。
    output: FULL完整、integrity=ok、FK无违规后返回冻结checkpoint receipt；busy/partial、runtime/context错配或完整性失败均拒绝。
    calls: handle与context重验→同步SQLite
      FULL→检查busy/log/checkpointed→integrity_check→foreign_key_check→读取主DB字节hash→绑定initReceipt/context。validatePrivateCorpusRevisionCheckpointV1由调用者另行调用。
    sideEffects: FULL可推进主文件；失败也可能部分checkpoint。错误不回滚writer已提交数据，不释放别人的reader，也不自动重试。
    limits: 主文件hash只代表该次读取；没有额外writer的隔离样本不等于全系统封存。validator核对身份/回执自洽，不重新读当前磁盘。fixture busy_timeout=1ms不是生产默认值。
    aliases: []
    graphRefs:
      - strict-wal-checkpoint
    failureRefs:
      - stf-wal-not-sealed
      - stf-checkpoint-context
    apiRefs:
      - ./workspace
failureModes:
  - id: stf-evidence-load
    trigger: evidenceStore loadOperationId为空/同次重复，或证据ID/session/semanticRole/harvest集合与请求不一致
    remainingState: 已发生的证据读取可有外部副作用；当前执行未得到可签的完整evidenceAuthorities
    automaticAction: V5 gateway在host执行/签名前拒绝相应load/evidence-set错误
    explicitRecovery: evidence store owner纠正加载与binding后以可核验输入重新执行；不要重写错receipt的hash伪装修复
    stopCondition: 证据根和完整执行receipt集合不相符时不调用成功评审链
    source:
      path: src/service/production/DurableSemanticDispositionReviewAuthority.ts
      symbol: createAgentSemanticDispositionReviewDurableGatewayV5
      excerpt: fail('SEMANTIC_DISPOSITION_REVIEW_EVIDENCE_LOAD_MISMATCH');
    test:
      relation: none
      reason: 已有tamper case重验已生成receipt；本轮未找到直接注入load ID/session错位并断言gateway失败的case，不把验签测试冒作读取producer测试。
    aliases:
      - stf-evidence-load--evidencestore-loadoperationid为空同次重复或证据idsessionsemanticroleharvest集合与请求不一致
    moduleRefs:
      - M15-04
    graphRefs:
      - strict-durable-review
    apiRefs:
      - ./host-agent-workflows
  - id: stf-host-output-independence
    trigger: host非success、包含tool调用、输出非合法精确decision JSON，或reviewer与Producer的run/invocation/output身份重合
    remainingState: host已被invoke；不产生被接受execution，不签durable attestation
    automaticAction: buildSemanticDispositionReviewExecutionV4拒绝；不修补模型JSON，不把同Producer结果改名评审
    explicitRecovery: 宿主owner使用已装载独立reviewer与正确固定prompt重新执行；保留原失败执行证据
    stopCondition: 结果内容和独立性不满足时不得生成pass disposition
    source:
      path: src/service/production/SemanticDispositionReviewExecution.ts
      symbol: buildSemanticDispositionReviewExecutionV4
      excerpt: fail('KNOWLEDGE_DISPOSITION_REVIEW_NOT_INDEPENDENT');
    test:
      relation: none
      reason: 本轮逐行核对V4真实host结果门；原primitive自审测试不等于V4 adapter的全部错误分支。
    aliases:
      - stf-host-output-independence--host非success包含tool调用输出非合法精确decision-json或reviewer与producer的runinvocationoutput身份重合
    moduleRefs:
      - M15-03
    graphRefs:
      - strict-durable-review
    apiRefs: []
  - id: stf-host-execution-reused
    trigger: 同一gateway返回已经接受过的execution hash、evaluatorRun/invocation坐标或output hash
    remainingState: 原执行仍在进程内Set；第二次证据load/host invoke可能已经发生
    automaticAction: await invoke并构造execution后拒绝重复；不会签第二个成功attestation
    explicitRecovery: 宿主按已有执行记录处理重放，确需新评审必须新独立真实调用；不能用伪造invocation消重
    stopCondition: 重复返回值不能作为新的review权威
    source:
      path: src/service/production/SemanticDispositionReviewExecution.ts
      symbol: executeAgentSemanticDispositionReviewV4
      excerpt: fail('SEMANTIC_DISPOSITION_REVIEW_HOST_EXECUTION_REUSED');
    test:
      relation: indirect
      path: test/SharedHarvestSemanticEvidenceAuthority.test.ts
      caseTitle: binds one physical evidence root across the complete canonical harvest-group set
      anchorSymbol: createCrossHarvestGateway
      assertedBehavior: 同gateway再次收到相同host execution坐标/output时拒绝复用。
      assertionExcerpt: |-
        expect(gateway.execute(semanticRequest)).rejects.toThrow(
              'SEMANTIC_DISPOSITION_REVIEW_HOST_EXECUTION_REUSED'
            )
      scenarioKind: failure
      reason: 通过fixture helper构造V5→V4真实控制链；invoke是固定结果fixture，不声称模型调用exactly-once。
    aliases:
      - stf-host-execution-reused--同一gateway返回已经接受过的execution-hashevaluatorruninvocation坐标或output-hash
    moduleRefs:
      - M15-03
    graphRefs:
      - strict-durable-review
    apiRefs: []
  - id: stf-durable-tamper
    trigger: serialized attestation的group、root、request、load receipt、hash或signature被改；或expected trust policy不符
    remainingState: 原serialized材料可保留供审查；validator无写副作用
    automaticAction: 重建loadReceipt、核对完整执行集合、验Ed25519与policy，不符即拒绝
    explicitRecovery: 调用方从原可信store重取未损坏attestation及预批准policy；若真实输入改变需重做评审
    stopCondition: 签名/请求绑定未通过时不得产消费review
    source:
      path: src/service/production/DurableSemanticDispositionReviewAuthority.ts
      symbol: assertSemanticDispositionReviewDurableAttestationV5
      excerpt: "!verifyAttestationSignatureV3("
    test:
      relation: direct
      path: test/SharedHarvestSemanticEvidenceAuthority.test.ts
      caseTitle: fails closed on cross-harvest group, root, request, load, and attestation tampering
      anchorSymbol: assertSemanticDispositionReviewDurableAttestationV5
      assertedBehavior: 对group删除/重排/重复、绑定错位、证据根/读取receipt及签名篡改逐项拒绝。
      assertionExcerpt: |-
        expect(() =>
                assertSemanticDispositionReviewDurableAttestationV5({
                  attestation: candidate as unknown as typeof attestation,
                  expectedTrustPolicy: gateway.trustPolicy,
                })
              ).toThrow()
      scenarioKind: failure
    aliases:
      - stf-durable-tamper--serialized-attestation的grouprootrequestload-receipthash或signature被改或expected-trust-policy不符
    moduleRefs:
      - M15-05
    graphRefs:
      - strict-durable-review
    apiRefs:
      - ./production
  - id: stf-current-request-mismatch
    trigger: 签名本身有效，但消费端expectedSemanticRequest与attestation内请求不完全相同
    remainingState: 没有消费review；输入attestation仍只对应其原请求
    automaticAction: 同时比较requestHash和canonical完整请求，抛MAIN_CONSUMER_MISMATCH
    explicitRecovery: 消费owner使用正确对应请求或重新执行当前请求的独立review，不把旧签名迁移到新context
    stopCondition: 未与当前预期请求相等就停止处置授权
    source:
      path: src/service/production/DurableSemanticDispositionReviewAuthority.ts
      symbol: consumeMainSemanticDispositionReviewDurableAttestationV5
      excerpt: fail('SEMANTIC_DISPOSITION_REVIEW_MAIN_CONSUMER_MISMATCH');
    test:
      relation: none
      reason: 已审fresh-process case只覆盖正确绑定；没有本轮核对的错expected request负例。
    aliases:
      - stf-current-request-mismatch--签名本身有效但消费端expectedsemanticrequest与attestation内请求不完全相同
    moduleRefs:
      - M15-06
    graphRefs:
      - strict-durable-review
    apiRefs:
      - ./production
  - id: stf-wal-not-sealed
    trigger: 旧读事务使FULL WAL checkpoint busy或log页未全部checkpointed
    remainingState: writer已提交的数据可仍在WAL，主DB不包含全部提交；FULL可能已部分推进。没有checkpoint receipt，不表示事务回滚。
    automaticAction: 检查busy/log/checkpointed，输出run/revision与页数诊断，抛PRIVATE_CORPUS_REVISION_WAL_CHECKPOINT_INCOMPLETE；不返回receipt。
    explicitRecovery: 持有reader的owner释放读事务后显式重试checkpoint；不是自动回滚已提交数据
    stopCondition: WAL未全入主DB前不可签发封存hash
    source:
      path: src/service/production/ProductionPersistenceContracts.ts
      symbol: createPrivateCorpusRevisionCheckpointV1
      excerpt: if (!checkpoint || checkpoint.busy !== 0 || checkpoint.log !== checkpoint.checkpointed) {
    test:
      relation: direct
      path: test/ProductionPersistenceContracts.test.ts
      caseTitle: refuses a checkpoint receipt while a reader prevents committed WAL pages from reaching the database
        file
      anchorSymbol: createPrivateCorpusRevisionCheckpointV1
      assertedBehavior: 旧读事务阻挡主文件追赶，释放reader后checkpoint回执hash匹配当次主文件。
      assertionExcerpt: expect(receipt.databaseHash).toBe(hashBytes(fs.readFileSync(handle.resolver.databasePath)));
      scenarioKind: recovered
    aliases:
      - stf-wal-not-sealed--旧读事务使full-wal-checkpoint-busy或log页未全部checkpointed
    moduleRefs:
      - M15-07
      - M15-17
    graphRefs:
      - strict-final-serving
      - strict-recovery
      - strict-wal-checkpoint
    apiRefs:
      - ./production
      - ./workspace
    runbook:
      preconditions: 同一revision/handle/runtime/expected context可核验，保留原错误；仅操作本运行负责的数据库。
      checks: &a2
        - observe: 读取精确错误码与stderr的runId/revisionId/busy/logPages/checkpointedPages。
          meaning: FULL可能返回busy而不抛SQLite错误；Core据状态拒绝签发，已提交数据仍可在WAL。
          source:
            path: src/service/production/ProductionPersistenceContracts.ts
            symbol: createPrivateCorpusRevisionCheckpointV1
            excerpt: const code = 'PRIVATE_CORPUS_REVISION_WAL_CHECKPOINT_INCOMPLETE';
          fields:
            - busy
            - logPages
            - checkpointedPages
            - nextAction
        - observe: 由持有reader的owner确认读事务及可见数据，另查writer提交状态。
          meaning: 旧reader只见旧快照不代表writer未提交；Core不会替owner释放事务。
          source:
            path: src/service/production/ProductionPersistenceContracts.ts
            symbol: createPrivateCorpusRevisionCheckpointV1
            excerpt: "nextAction: 'release active read transactions and retry checkpoint before sealing',"
          fields:
            - reader.inTransaction
            - writerRows
            - readerRows
        - observe: 显式重试后核对integrity/FK，并将receipt.databaseHash与当次主文件字节比较。
          meaning: 随后调用validator校验context；不能用历史validator通过替代现场磁盘读回。
          source:
            path: src/service/production/ProductionPersistenceContracts.ts
            symbol: createPrivateCorpusRevisionCheckpointV1
            excerpt: "databaseHash: hashBytes(fs.readFileSync(handle.resolver.databasePath)),"
          fields:
            - databaseHash
            - checkpointHash
            - initReceiptHash
            - sqliteIntegrity
            - foreignKeyViolationCount
      action: 持有reader的owner正常结束自己的读事务后，调用者显式再次createPrivateCorpusRevisionCheckpointV1；成功后另调validator并独立核对当次主文件hash。
      identity: 复用同run/revision/fixpoint/config/runtimeReceiptHash
        context；同handle注册的新SQLite连接可用，未注册或其他revision的runtime拒绝。context变更不能复用旧回执身份。
      verify: 无阻挡样本中writer/reader均可见2行；回执hash与主文件一致，独立validator通过。probe的checkpointAfterRetry是另一次PASSIVE读数，不伪称内部FULL返回。
      stop: reader仍阻挡、context错配、integrity/FK失败或hash无法对照时停止；不得删除-wal/-shm、换DB文件或造receipt。
  - id: stf-r01-value-integrity-gap
    trigger: 结构复制/序列化后的FactRecord.value改变但保留factId/valueHash等身份（R01）
    remainingState: 当前公开重验仍可能通过，authorityHash不变；不是已被系统拒绝的安全失败
    automaticAction: 当前validateFactRecordGraphV1只验证ID图/前提/无环，不重建每个valueHash
    explicitRecovery: Core owner需另行修复内容重派生与回放负例；当前消费者不能把该统一receipt当充分内容完整性证明，本轮不改产品
    stopCondition: 未修复前不得将自洽摘要等同实际value未变；也未据此证明完整外层发布利用链
    source:
      path: src/service/production/StrictAnalysisContracts.ts
      symbol: validateFactRecordGraphV1
      excerpt: const byFactId = new Map<string, FactRecordV1>();
    test:
      relation: none
      reason: 前轮独立probe确认R01；本轮未运行新probe，不用正常authority fixture宣称已覆盖/已修复。
    aliases:
      - stf-r01-value-integrity-gap--结构复制序列化后的factrecordvalue改变但保留factidvaluehash等身份r01
    moduleRefs:
      - M15-08
    graphRefs:
      - strict-facts
      - strict-induction-falsification-formation
    apiRefs:
      - ./host-agent-workflows
      - ./production
  - id: stf-population-unknown
    trigger: 声明 complete 但实际执行不足、含 error/omitted，或仍有 truncation/continuation
    remainingState: 规范 population 保留分母与五类处置、omitted IDs；completion=unknown，未写任何持久对象。
    automaticAction: 依据 receiptAuthorityComplete 和剩余字段计算 unknown；不补跑，不将 error 静默排除。
    explicitRecovery: 调用者检查 obligation/receipt/output/denominator集合及失败观察；完成缺失执行后形成有父hash的新 population revision，重新构造下游材料。
    stopCondition: 不能复用旧 complete 标记或删除 error/omitted 减小分母；未知状态不能当作最终完整证据。
    source:
      path: src/service/production/StrictAnalysisContracts.ts
      symbol: canonicalizeObservationPopulationV1
      excerpt: |-
        ? ('complete' as const)
              : ('unknown' as const);
    test:
      relation: direct
      path: test/StrictSemanticEvidenceAuthority.test.ts
      caseTitle: fails caller-declared completion closed and conserves every disposition with execution lineage
      anchorSymbol: canonicalizeObservationPopulationV1
      assertedBehavior: 完整声明仍需真实 receipt 集合及错误观察约束；有 error 的五类 disposition 守恒为 unknown。
      assertionExcerpt: |-
        expect(canonicalizeObservationPopulationV1(input)).toMatchObject({
              completion: 'unknown',
      scenarioKind: positive-and-negative
    moduleRefs:
      - M15-09
    graphRefs:
      - strict-population-cluster-formation
    apiRefs:
      - ./host-agent-workflows
      - ./production
  - id: stf-cluster-member-evidence
    trigger: 机制簇声明的成员 facts 与 mechanismEvidenceFactIds 不相等
    remainingState: 原 population 和调用者提案保持原样；没有成功 clusterSet。
    automaticAction: canonicalizeKnowledgeCluster 抛 CLUSTER_MEMBER_EVIDENCE_INCOMPLETE。
    explicitRecovery: 调用者修正实际成员/机制提案与全部证据，再重建 clusterSet；分簇/合簇不得擅改未评审补集。
    stopCondition: 不能以 mechanismKey 相同或文本相似替代完整 member facts；未知 observation 也必须停止。
    source:
      path: src/service/production/StrictAnalysisContracts.ts
      symbol: canonicalizeKnowledgeCluster
      excerpt: fail('CLUSTER_MEMBER_EVIDENCE_INCOMPLETE');
    test:
      relation: indirect
      path: test/StrictAnalysisProductionContracts.test.ts
      caseTitle: canonicalizes one-to-many cluster membership while giving every observation one disposition
      anchorSymbol: canonicalizeKnowledgeClustersV1
      assertedBehavior: 同一观察可属于多个机制簇；合并时必须覆盖全部成员 fact，缺失成员证据拒绝。
      assertionExcerpt: ).toThrow('CLUSTER_MEMBER_EVIDENCE_INCOMPLETE');
      scenarioKind: positive-and-negative
      reason: case 调用公开 canonicalizer，经内部 canonicalizeKnowledgeCluster 命中成员证据门。
    moduleRefs:
      - M15-10
    graphRefs:
      - strict-population-cluster-formation
    apiRefs: []
  - id: stf-induction-mode
    trigger: recurring 只有一条观察，或 bounded-singleton 不是恰一条
    remainingState: 输入观察与假设不变；没有成功 induction receipt。
    automaticAction: validateInductionObservationMode 拒绝不足或错误分母。
    explicitRecovery: 调用者按已获得证据选择有界单例，或取得真正不同观察后重建 population/cluster/induction 谱系。
    stopCondition: 不能复制同一 observation ID 来凑重复次数；normalizeStrings 会去重。
    source:
      path: src/service/production/StrictAnalysisContracts.ts
      symbol: validateInductionObservationMode
      excerpt: fail('INDUCTION_RECURRING_DENOMINATOR_INSUFFICIENT');
    test:
      relation: indirect
      path: test/StrictAnalysisProductionContracts.test.ts
      caseTitle: supports singleton and recurring induction while rejecting string-certified zero
      anchorSymbol: createInductionReceiptV1
      assertedBehavior: 仅一个 observation 不能声称 recurring；需明确 bounded-singleton 或补齐真实重复观察。
      assertionExcerpt: |-
        expect(() =>
              createInductionReceiptV1({
                populationHash: 'sha256:population',
                clusterHash: 'sha256:cluster-one',
                clusterId: 'cluster-one',
                observationIds: ['o1'],
                mode: 'recurring',
                currentAnalysisFixpointHash: `sha256:${'b'.repeat(64)}`,
                hypotheses: [{ hypothesisId: 'h1', statement: 'not recurring', premiseFactIds: ['f1'] }],
              })
            ).toThrow('INDUCTION_RECURRING_DENOMINATOR_INSUFFICIENT');
      scenarioKind: positive-and-negative
      reason: 公开构造器调用内部 mode 校验；case 直接断言 recurring 分母不足。
    moduleRefs:
      - M15-11
    graphRefs:
      - strict-induction-falsification-formation
    apiRefs: []
  - id: stf-induction-zero-unreviewed
    trigger: 空 hypotheses 没有精确绑定当前 population/cluster/observations/fixpoint 的独立 pass review
    remainingState: 没有新 induction receipt；原事实、population、cluster 与提案仍是调用者材料。
    automaticAction: validateZeroInductionDisposition 抛 INDUCTION_ZERO_REASON_REQUIRED；receiptId 字符串不被当作独立授权。
    explicitRecovery: 调用者提交精确零假设提案给独立评审，使用匹配的 review 构造；任一输入变化都重新绑定。
    stopCondition: 不能拿别的 cluster/subject 的 review 或只给字符串 ID；有非空假设时不能同时夹带零假设理由。
    source:
      path: src/service/production/StrictAnalysisContracts.ts
      symbol: validateZeroInductionDisposition
      excerpt: fail('INDUCTION_ZERO_REASON_REQUIRED');
    test:
      relation: indirect
      path: test/StrictAnalysisProductionContracts.test.ts
      caseTitle: supports singleton and recurring induction while rejecting string-certified zero
      anchorSymbol: createInductionReceiptV1
      assertedBehavior: 空 hypotheses 不能仅以 zeroHypothesisReviewReceiptId 字符串获得授权。
      assertionExcerpt: |-
        expect(() =>
              createInductionReceiptV1({
                populationHash: 'sha256:population',
                clusterHash: 'sha256:cluster-zero',
                clusterId: 'cluster-zero',
                observationIds: ['o2', 'o3'],
                mode: 'recurring',
                currentAnalysisFixpointHash: `sha256:${'b'.repeat(64)}`,
                hypotheses: [],
                zeroHypothesisReason: 'refuted',
                zeroHypothesisReviewReceiptId: 'review:zero',
              })
            ).toThrow('INDUCTION_ZERO_REASON_REQUIRED');
      scenarioKind: positive-and-negative
      reason: 公开构造器通过内部零假设门拒绝仅字符串的伪授权。
    moduleRefs:
      - M15-11
    graphRefs:
      - strict-induction-falsification-formation
    apiRefs: []
  - id: stf-falsification-unknown
    trigger: 已登记 counterquery 未全部执行，或执行 failed/unknown/零分母/未完全检查/截断
    remainingState: FalsificationReceipt 返回 unknown；已有 executions 与 review 仍在回执中，不发生持久化。
    automaticAction: decideFalsificationVerdict 优先判 incomplete，既有反例或没有反例都不能跳过未完成义务。
    explicitRecovery: 调用者完成相同冻结范围中的全部登记 counterquery；更新精确提案和独立 review 后重新构造。
    stopCondition: 禁止把空 executions 解释为无反例，或删掉已登记项以得到 survived。
    source:
      path: src/service/production/StrictAnalysisContracts.ts
      symbol: decideFalsificationVerdict
      excerpt: |-
        if (incomplete) {
            return 'unknown';
          }
    test:
      relation: indirect
      path: test/StrictSemanticEvidenceAuthority.test.ts
      caseTitle: never lets an enrolled but empty counterquery execution survive falsification
      anchorSymbol: createFalsificationReceiptV1
      assertedBehavior: 已登记 counterquery 却没有 executions 时结果 unknown，补上完整执行且无反例才 survived。
      assertionExcerpt: expect(emptyExecution.verdict).toBe('unknown');
      scenarioKind: positive-and-negative
      reason: case 经公开构造器验证已登记但空 executions 的 unknown，未覆盖列出的每一种执行不足分支。
    moduleRefs:
      - M15-12
    graphRefs:
      - strict-induction-falsification-formation
    apiRefs: []
  - id: stf-falsification-receipt-tamper
    trigger: counterquery execution 的 outputHash 等内容与 receipt 身份不一致
    remainingState: 没有新反证回执；原执行对象仍属调用者输入。
    automaticAction: assertFactQueryExecutionReceiptV1 拒绝，随后不会产 survived/refuted。
    explicitRecovery: 调用者从真实 execution 存储重读原 receipt；输入确有变化时重跑对应义务并重做匹配 review。
    stopCondition: 不能仅重算某个外围 hash 来掩盖已变化的执行结果；R01 fact.value 缺口仍另外保留。
    source:
      path: src/service/production/StrictAnalysisContracts.ts
      symbol: normalizeFalsificationExecutions
      excerpt: assertFactQueryExecutionReceiptV1(execution.executionReceipt);
    test:
      relation: indirect
      path: test/StrictSemanticEvidenceAuthority.test.ts
      caseTitle: never lets an enrolled but empty counterquery execution survive falsification
      anchorSymbol: createFalsificationReceiptV1
      assertedBehavior: 篡改 execution receipt 的 outputHash 时在构造反证回执前拒绝。
      assertionExcerpt: |-
        expect(() =>
              createFalsificationReceiptV1({
                hypothesisId: 'hypothesis:counterquery',
                enrolledCounterqueryIds: [receipt.obligationId],
                executions: [
                  {
                    counterqueryId: receipt.obligationId,
                    obligationId: receipt.obligationId,
                    executionReceipt: { ...receipt, outputHash: `sha256:${'0'.repeat(64)}` },
                    counterexampleFactIds: [],
                  },
                ],
                counterqueryApplicability: {
                  status: 'required',
                  reasonCode: 'negative-search-required',
                  reviewerReceiptId: null,
                },
                currentAnalysisFixpointHash: FIXPOINT,
                dispositionReview: terminalReview,
              })
            ).toThrow('FACT_QUERY_EXECUTION_RECEIPT_INVALID');
      scenarioKind: positive-and-negative
      reason: case 通过公开构造器进入内部执行 receipt 校验。
    moduleRefs:
      - M15-12
    graphRefs:
      - strict-induction-falsification-formation
    apiRefs: []
  - id: stf-admission-corpus-incomplete
    trigger: accepted corpus inspection 不完整、truncated 或有 continuation
    remainingState: 候选/投影/G1 仍可保留；Admission 未成功且没有调用写入口。
    automaticAction: 完整 corpus 门拒绝 STRICT_ADMISSION_CORPUS_INCOMPLETE。
    explicitRecovery: 调用者修复真实 corpus inspection 并重新读取完整同 revision 集合，再执行准入。
    stopCondition: 不能把局部搜索、旧 revision 或分页第一批当作完整 accepted corpus。
    source:
      path: src/service/knowledge/RecipeProductionGateway.ts
      symbol: executeStrictCandidateAdmission
      excerpt: const corpusInspection = await loadStrictAcceptedCorpus(
    test:
      relation: indirect
      path: test/StrictPreparedRecipeGateway.test.ts
      caseTitle: rejects an incomplete or truncated accepted-corpus inspection
      anchorSymbol: RecipeProductionGateway
      assertedBehavior: complete=false/truncated=true的corpus在准入阶段拒绝。
      assertionExcerpt: ).rejects.toThrow('STRICT_ADMISSION_CORPUS_INCOMPLETE');
      scenarioKind: failure
      reason: 经admitCandidate间接命中loadStrictAcceptedCorpus完整性门。
    moduleRefs:
      - M15-13
    graphRefs:
      - strict-admission-persistence
    apiRefs: []
  - id: stf-prepared-authority-mismatch
    trigger: G1 → Admission → G2 链或 reviewed fingerprint 与 prepared 不匹配
    remainingState: prepared 输入与既有存储未由此调用改变；授权前拒绝。
    automaticAction: assertStrictPersistenceAuthorityV1 在 journal/inspection/create 之前停止。
    explicitRecovery: 调用者追查哪个候选内容或 revision 已变，重新完成同一输入链；保持现有未匹配数据供检查。
    stopCondition: 不能跳过 G2、换 prepared ID 或绕过 journal 授权继续写。
    source:
      path: src/service/knowledge/RecipeProductionGateway.ts
      symbol: RecipeProductionGateway
      excerpt: |-
        assertStrictPersistenceAuthorityV1({
              prepared,
    test:
      relation: direct
      path: test/StrictPreparedRecipeGateway.test.ts
      caseTitle: rejects a mismatched G1 → Admission → G2 chain before recovery inspection or write
      anchorSymbol: gateway
      assertedBehavior: G1→Admission→G2身份错配在端口访问之前拒绝。
      assertionExcerpt: expect(authorizePreparedRecipe).not.toHaveBeenCalled();
      scenarioKind: rejected
    moduleRefs:
      - M15-15
    graphRefs:
      - strict-admission-persistence
      - strict-final-serving
      - strict-prepared-replay
    apiRefs:
      - .
      - ./knowledge
    runbook:
      preconditions: 原输入、prepared、reviewed projection及G1/Admission/G2仍可追溯；先判定失败在授权前、inspect、create还是读回之后。
      checks: &a1
        - observe: 保留原item、preparedRecipeId、preparedHash、run/fixpoint/revision和全部G1/Admission/G2。
          meaning: ID相同仍可能preparedHash不同；payload或authority变化须停止旧材料重放。
          source:
            path: src/service/production/ProductionPersistenceContracts.ts
            symbol: prepareRecipePersistenceV1
            excerpt: const preparedRecipeId = deterministicUuid(hashCanonicalJson(preparedIdentity));
          fields:
            - runId
            - analysisFixpointHash
            - privateCorpusRevision
            - admissionId
            - authoredFingerprint
            - preparedHash
        - observe: 确认authorize端口存在且允许原token；记录inspect是否返回existing。
          meaning: token字符串不证明真实journal耐久。Core先授权后inspect，缺记录与冲突记录分开。
          source:
            path: src/service/knowledge/RecipeProductionGateway.ts
            symbol: RecipeProductionGateway
            excerpt: const existing = await this.#inspectPreparedRecipe(prepared);
          fields:
            - journalToken
            - existing
        - observe: 逐项对照inspection与prepared/context的10字段。
          meaning: 只比较端口返回值；该步骤不是现场文件/DB hash重算。
          source:
            path: src/service/knowledge/RecipeProductionGateway.ts
            symbol: assertPreparedRecipeInspection
            excerpt: inspection.fileHash !== prepared.expectedFileHash
          fields:
            - id
            - privateCorpusRevision
            - preparedHash
            - admissionId
            - g1ReceiptHash
            - admissionReceiptHash
            - g2ReceiptHash
            - authoredFingerprint
            - dbHash
            - fileHash
      action: 追查payload或authority链哪个版本已变化；对正确输入重新完成真实评审链，不能单改hash或跳过G2。
      identity: 恢复重调复用同item/prepared/context及有效原授权；不随机新ID、不改预期hash掩盖差异。
      verify: 精确已有inspection应返回recovered且本次不create；create后抛错的合同样本在第二次调用后总create=1。created须再次inspect匹配。保留fixture类型，不扩大为真实存储或journal恢复。
      stop: 写前拒绝是正确拒绝，不是已恢复；不得访问未获授权的create端口。
  - id: stf-coverage-nonterminal
    trigger: candidate coverage 中存在 failed/unknown cell
    remainingState: 原候选与持久化资料保持不变；没有 CandidateCoverageReceipt。
    automaticAction: validateCandidateCoverageCell 抛 CANDIDATE_COVERAGE_NONTERMINAL。
    explicitRecovery: 调用者完成该 cell 的真实候选或经复核 investigated-empty 终态，保持原 required universe 再构造。
    stopCondition: 不能遗漏 unknown cell、填虚假 ready recipe 或因其他 cell 通过就宣告全覆盖。
    source:
      path: src/service/production/ProductionPersistenceContracts.ts
      symbol: validateCandidateCoverageCell
      excerpt: throw new Error('CANDIDATE_COVERAGE_NONTERMINAL');
    test:
      relation: indirect
      path: test/ProductionPersistenceContracts.test.ts
      caseTitle: separates candidate coverage from final serving binding and rejects unknown cells
      anchorSymbol: createCandidateCoverageReceiptV1
      assertedBehavior: 存在 unknown cell 时拒绝候选覆盖；成功 final binding 另行绑定同一 candidate receipt。
      assertionExcerpt: ).toThrow('CANDIDATE_COVERAGE_NONTERMINAL');
      scenarioKind: positive-and-negative
    moduleRefs:
      - M15-16
    graphRefs:
      - strict-final-serving
    apiRefs: []
  - id: stf-route-byte-conflict
    trigger: 当前公开 route 字节与 prepared canonicalBytes 不同，即使语义hash相同
    remainingState: 现有公开 route 和 prepared 材料均保持不变；分类器不写文件。
    automaticAction: classifyPublicKnowledgeRouteRecoveryV1 返回 conflict。
    explicitRecovery: 调用者读取当前 route 与对应提交身份，确认原发布是否已由其他版本推进；按该流程做显式冲突决策。
    stopCondition: conflict 不能自动重发/覆盖；只有 exact bytes 才能归类 recover-rename-succeeded。
    source:
      path: src/service/production/ProductionPersistenceContracts.ts
      symbol: classifyPublicKnowledgeRouteRecoveryV1
      excerpt: return 'conflict';
    test:
      relation: direct
      path: test/ProductionPersistenceContracts.test.ts
      caseTitle: uses byte-exact public-route crash recovery; semantic equality is not enough
      anchorSymbol: classifyPublicKnowledgeRouteRecoveryV1
      assertedBehavior: 同语义但 committedAt 不同的 route 字节被分类为 conflict，分类器没有执行切换。
      assertionExcerpt: ).toBe('conflict');
      scenarioKind: positive-and-negative
    moduleRefs:
      - M15-16
    graphRefs:
      - strict-final-serving
      - strict-recovery
    apiRefs:
      - ./knowledge
      - ./production
  - id: stf-prepared-after-write
    trigger: 真实写入端口已保存行后抛错，Gateway尚未完成读回/消费结果
    remainingState: 注入create端口可能已保存其负责的数据后抛错，Gateway未返回；现成V08用内存stored模拟该边界，不证明真实落盘。
    automaticAction: 异常向调用者传播；此入口没有自动换ID或重跑。
    explicitRecovery: 调用者排故后使用同item/prepared/context再次进入；精确inspection则recovered、不再create；Core没有自动重试或消费journal。
    stopCondition: 旧记录的revision/hash/fingerprint不匹配则停止；不能仅凭ID存在就接受，不能新建UUID绕过。
    source:
      path: src/service/knowledge/RecipeProductionGateway.ts
      symbol: RecipeProductionGateway
      excerpt: const existing = await this.#inspectPreparedRecipe(prepared);
    test:
      relation: direct
      path: test/StrictPreparedRecipeGateway.test.ts
      caseTitle: replays a persist-before-journal-consumed crash without a second Recipe
      anchorSymbol: gateway
      assertedBehavior: create夹具先保存内存inspection再抛错；同身份重调recovered，总create仅一次。
      assertionExcerpt: expect(create).toHaveBeenCalledTimes(1);
      scenarioKind: recovered
    moduleRefs:
      - M15-15
    graphRefs:
      - strict-admission-persistence
      - strict-prepared-replay
    apiRefs:
      - .
      - ./knowledge
    runbook:
      preconditions: 原输入、prepared、reviewed projection及G1/Admission/G2仍可追溯；先判定失败在授权前、inspect、create还是读回之后。
      checks: *a1
      action: 排除端口故障后显式persistPreparedReviewedCandidate(item, prepared,
        context)，先允许Core检查existing，不能直接绕过inspection重复create。
      identity: 恢复重调复用同item/prepared/context及有效原授权；不随机新ID、不改预期hash掩盖差异。
      verify: 精确已有inspection应返回recovered且本次不create；create后抛错的合同样本在第二次调用后总create=1。created须再次inspect匹配。保留fixture类型，不扩大为真实存储或journal恢复。
      stop: 身份变更、authorize拒绝、inspection不匹配或持续missing时停止；不签外层发布完成。
  - id: stf-prepared-authorization
    trigger: authorizePreparedRecipe对当前journal token/prepared返回false
    remainingState: 尚未inspect/create；输入仍由调用者保留。
    automaticAction: await授权结果后抛STRICT_PREPARED_PERSISTENCE_UNAUTHORIZED。
    explicitRecovery: 由授权owner检查原token与真实journal依据；有效授权前不进入写入。
    stopCondition: 不能伪造token、改ID或绕过授权。
    source:
      path: src/service/knowledge/RecipeProductionGateway.ts
      symbol: RecipeProductionGateway
      excerpt: throw new Error('STRICT_PREPARED_PERSISTENCE_UNAUTHORIZED');
    test:
      relation: direct
      path: test/StrictPreparedRecipeGateway.test.ts
      caseTitle: fails closed for unauthorized or mismatched revision readback
      anchorSymbol: RecipeProductionGateway
      assertedBehavior: 授权false或旧revision inspection均拒绝。
      assertionExcerpt: .rejects.toThrow('STRICT_PREPARED_PERSISTENCE_UNAUTHORIZED');
      scenarioKind: rejected
    moduleRefs:
      - M15-15
    graphRefs:
      - strict-prepared-replay
    apiRefs:
      - ./knowledge
    aliases: []
    runbook:
      preconditions: 原输入、prepared、reviewed projection及G1/Admission/G2仍可追溯；先判定失败在授权前、inspect、create还是读回之后。
      checks: *a1
      action: 授权owner修正真实授权依据后再用匹配材料显式进入。
      identity: 恢复重调复用同item/prepared/context及有效原授权；不随机新ID、不改预期hash掩盖差异。
      verify: 精确已有inspection应返回recovered且本次不create；create后抛错的合同样本在第二次调用后总create=1。created须再次inspect匹配。保留fixture类型，不扩大为真实存储或journal恢复。
      stop: 授权持续拒绝或journal来源不明时停止。
  - id: stf-prepared-inspection-conflict
    trigger: existing/读回inspection与prepared/context任一身份字段不符
    remainingState: 现存inspection与存储由端口拥有，Core不覆盖冲突记录。
    automaticAction: assertPreparedRecipeInspection抛STRICT_PREPARED_PERSISTENCE_DIVERGENCE。
    explicitRecovery: 读回原数据与10项身份来源，由owner决定正确版本；保留冲突材料。
    stopCondition: 不能把相同ID当作精确恢复，也不能重写expected hashes消除冲突。
    source:
      path: src/service/knowledge/RecipeProductionGateway.ts
      symbol: assertPreparedRecipeInspection
      excerpt: throw new Error('STRICT_PREPARED_PERSISTENCE_DIVERGENCE');
    test:
      relation: indirect
      path: test/StrictPreparedRecipeGateway.test.ts
      caseTitle: fails closed for unauthorized or mismatched revision readback
      anchorSymbol: RecipeProductionGateway
      assertedBehavior: 通过Gateway返回旧revision inspection，assertPreparedRecipeInspection拒绝；此helper由Gateway间接调用。
      assertionExcerpt: .rejects.toThrow('STRICT_PREPARED_PERSISTENCE_DIVERGENCE');
      scenarioKind: rejected
    moduleRefs:
      - M15-15
    graphRefs:
      - strict-prepared-replay
    apiRefs:
      - ./knowledge
    aliases: []
    runbook:
      preconditions: 原输入、prepared、reviewed projection及G1/Admission/G2仍可追溯；先判定失败在授权前、inspect、create还是读回之后。
      checks: *a1
      action: 先复核inspection如何产生，确认哪个身份不同；没有一致材料就停止写入。
      identity: 恢复重调复用同item/prepared/context及有效原授权；不随机新ID、不改预期hash掩盖差异。
      verify: 精确已有inspection应返回recovered且本次不create；create后抛错的合同样本在第二次调用后总create=1。created须再次inspect匹配。保留fixture类型，不扩大为真实存储或journal恢复。
      stop: 旧revision、preparedHash或receipt链不符时停止。
  - id: stf-prepared-item-mismatch
    trigger: G1评审后的item字段或隐藏fallback payload改变
    remainingState: 未访问authorize/inspect/create，原持久对象未由该调用改变。
    automaticAction: assertPreparedRecipeAuthoringProjection在端口之前拒绝。
    explicitRecovery: 恢复正确被评审payload；真实内容改变应重做完整评审绑定。
    stopCondition: 不能用旧authority批准新内容。
    source:
      path: src/service/knowledge/RecipeProductionGateway.ts
      symbol: RecipeProductionGateway
      excerpt: const strictPayload = assertPreparedRecipeAuthoringProjection(
    test:
      relation: direct
      path: test/StrictPreparedRecipeGateway.test.ts
      caseTitle: rejects an item changed after G1 review before journal authorization or write
      anchorSymbol: gateway
      assertedBehavior: 评审后的payload变化在授权/inspection/create之前拒绝。
      assertionExcerpt: expect(inspectPreparedRecipe).not.toHaveBeenCalled();
      scenarioKind: rejected
    moduleRefs:
      - M15-15
    graphRefs:
      - strict-prepared-replay
    apiRefs:
      - ./knowledge
    aliases: []
    runbook:
      preconditions: 原输入、prepared、reviewed projection及G1/Admission/G2仍可追溯；先判定失败在授权前、inspect、create还是读回之后。
      checks: *a1
      action: 对照原reviewedProjection和item；变化合法也必须重新绑定评审链。
      identity: 恢复重调复用同item/prepared/context及有效原授权；不随机新ID、不改预期hash掩盖差异。
      verify: 精确已有inspection应返回recovered且本次不create；create后抛错的合同样本在第二次调用后总create=1。created须再次inspect匹配。保留fixture类型，不扩大为真实存储或journal恢复。
      stop: payload无法解释或隐藏fallback字段存在时停止。
  - id: stf-checkpoint-context
    trigger: handle/runtime或expected run/revision/fixpoint/config/runtime不匹配
    remainingState: 旧handle、回执和数据库仍保留；当前调用未获准把它们当新context使用。
    automaticAction: 身份校验在checkpoint或历史receipt重验时拒绝。
    explicitRecovery: 重取属于当前revision且在handle登记的runtime及正确context；同handle正常新开连接不要求创建新revision。
    stopCondition: 不能复制旧回执到新context或只替换字段。
    source:
      path: src/service/production/ProductionPersistenceContracts.ts
      symbol: createPrivateCorpusRevisionCheckpointV1
      excerpt: handle.assertRuntime(runtime);
    test:
      relation: direct
      path: test/ProductionPersistenceContracts.test.ts
      caseTitle: rejects an old revision receipt and checkpoint under a new current context
      anchorSymbol: createPrivateCorpusRevisionCheckpointV1
      assertedBehavior: 不同runtime/revision/context不能复用旧handle或checkpoint回执。
      assertionExcerpt: .toThrow('PRIVATE_CORPUS_REVISION_RUNTIME_MISMATCH');
      scenarioKind: rejected
    moduleRefs:
      - M15-17
    graphRefs:
      - strict-wal-checkpoint
    apiRefs:
      - ./workspace
    aliases: []
    runbook:
      preconditions: 同一revision/handle/runtime/expected context可核验，保留原错误；仅操作本运行负责的数据库。
      checks: *a2
      action: 排查哪个runtime/revision/context被混用，使用真正对应当前上下文的handle与材料再显式检查。
      identity: 复用同run/revision/fixpoint/config/runtimeReceiptHash
        context；同handle注册的新SQLite连接可用，未注册或其他revision的runtime拒绝。context变更不能复用旧回执身份。
      verify: 错配被拒绝且不签当前回执；正确context路径另由W1/W3证明。
      stop: reader仍阻挡、context错配、integrity/FK失败或hash无法对照时停止；不得删除-wal/-shm、换DB文件或造receipt。
---

一次评审只能说明特定证据上的判断已经作出。要让团队读取新的知识，仍需确认分析范围没有遗漏、实际保存的内容与批准的一致，并显式切换公开入口。

这条路线用于需要可复核证据的生产流程。普通提交不必逐一走完这些步骤。读图时先区分事实、判断、写入和公开四件事。

<!-- atlas:decision -->

## 同一个 ID，为什么仍然拒绝恢复？

`persistPreparedReviewedCandidate` 在写入前依次核对创作内容、准入材料和授权。只有授权成功，才会检查准备好的目标。已存在的记录需要同时对上以下 **10 个字段**。

| 核对对象 | 必须一致的字段 |
| --- | --- |
| 目标及其版本 | `id`、`privateCorpusRevision` |
| 准备和准入身份 | `preparedHash`、`admissionId` |
| 评审与准入记录 | `g1ReceiptHash`、`admissionReceiptHash`、`g2ReceiptHash` |
| 内容与实际字节 | `authoredFingerprint`、`dbHash`、`fileHash` |

全都匹配才可以返回 `recovered`。确认不存在时才带固定 ID 创建，核对返回的 ID 后再次检查实际记录。任一字段冲突都不能靠覆盖来“恢复”。[核对现有记录](#e-strict-prepared-replay--pr-4) · [写后检查](#e-strict-prepared-replay--pr-6) · [端口重放实验](../../evidence/README.md#V08)

再往下看数据库。`wal_checkpoint(FULL)` 必须返回结果，同时满足 `busy === 0` 且 `log === checkpointed`。旧读事务可能阻止写回，即使数据已提交，主文件摘要仍不足以代表本轮状态。由持有者释放读事务后，调用方要显式重试。[双连接实测](../../evidence/README.md#V09)与上面的端口实验覆盖不同层次。

<!-- atlas:detail -->

## 分母、执行与独立评审

严格计划从认证planning facts、维度和lens catalog及runtime硬预算生成完整义务分母；超cap或缺backend时关闭成功路径，不用first-N裁掉义务。executeStrictFactScheduleV1先校验输入和注册身份，再按义务执行。subject binding来自认证inventory，文件内容来自冻结工件；direct witness需要Evidence Ledger真实code.read内容、行范围、blob与ProjectContext ref共同匹配。

内部harvest逐文件调用真实AST、ProjectContext或配置backend。backend/witness authority有进程内注册身份，自报executeFile不能代替注册。每个文件都有执行账目；任一失败后不发布该harvest的部分fact，但保留staged/discarded/emitted分母。unknown、failed和完整空结果不同。Population保留重复、排除、无模式等处置；cluster、induction、falsification与expression lineage必须守恒，不能靠“已完成”字符串授权。

独立语义评审要求Producer和Reviewer的run/invocation/output不同。V5 durable gateway从evidenceStore实际load证据，核对harvest group、reviewer模型装载回执，再签Ed25519回执；消费端使用预先批准的trust policy验证，不能信任任务payload自带key root。模型推理由外层host adapter完成，Core拥有确定性约束和回执验证。

## 统一入口与接通范围

createStrictProductionAuthorityReceiptV1重验schedule lineage、fact execution、population、review、cluster、analysis evidence、expression closure、fixpoint以及candidate/admission/terminal证据，再产生authorityHash。它已实现且有公共合同组合测试，但本轮在Main、Plugin、Agent真实源码中仍未发现直接外层调用。Main实际消费executeStrictFactScheduleV1、private revision和route primitives；不能把统一入口画成所有外层生产必经节点。

R01已确认：结构复制后的FactRecord.value被改写而保留factId/valueHash等字段时，公开统一authority仍可能通过且authorityHash相同。当前validateFactRecordGraphV1校验ID图、premise和无环，未从value重建其hash；正例测试不抵消此缺口。该结论限定Core公开重验边界，不宣称已证明完整外层发布利用链。

## 准入、持久与恢复

G1硬轴通过后，Admission对完整accepted corpus做去重/合并；独立G2再绑定G1和Admission的fingerprint、revision与novelty/duplicate决策。prepared persistence由run/fixpoint/revision/admission/fingerprint派生确定ID并绑定DB/file/journal hash，真正Gateway写入后才能签持久回执。Candidate coverage与final serving coverage不同，不能用content-ready代替ready。

私有revision初始化创建固定且原先不存在的namespace，逐层拒绝symlink、执行真实migration、检查空corpus和SQLite；恢复只打开已有revision，不创建或迁移。checkpoint必须FULL WAL完成才能签DB hash。route preparation输出canonical bytes，Core仅分类null需写、完全相同表示rename已成功、其余冲突；真实route安装与切换由外层完成。下面恢复图包含两组独立保证，未用虚构箭头把checkpoint直接等同serving或发布。

## 准入到serving：精确输入输出与真实接线

| Core owner | 输入与输出 | 不能自动推导的结论 |
| --- | --- | --- |
| `RecipeProductionGateway.admitCandidate` | item、G1、reviewed projection与run/fixpoint/revision；通过注入inspection加载完整accepted corpus，输出projection与Admission receipt | 这是评估阶段，不调用知识写入；complete/truncated/continuation必须匹配 |
| `createStrictG2ReceiptV1` | G1、Admission、reviewed fingerprint、Producer/Reviewer身份、六轴、novelty、duplicate；输出pass/revise/reject receipt | 构造器不执行模型；相同Producer/Reviewer identity拒绝 |
| `prepareRecipePersistenceV1` | run、fixpoint、revision、admission、authoredFingerprint及预期DB/file/journal hashes；输出确定preparedRecipeId与preparedHash | 它不消费G2，也不写盘；顺序由宿主控制，不能画成G2内部自动调用prepare |
| `persistPreparedReviewedCandidate` | item、prepared、G1/Admission/G2、reviewedProjection、journalToken；校验后返回created/recovered与精确inspection | 先inspection已有行可直接恢复；新写才调用注入KnowledgeService.create，随后必须再inspection |
| `createStrictPersistenceReceiptV1` | prepared与完整授权链，以及实际ID、authoredFingerprint、storage/DB/file hashes、lifecycle；输出独立receipt | 此函数不读磁盘；Main从真实Gateway与存储检查结果组装输入，它并非Gateway内部自动调用 |
| refs与production binding | 三组非空同集ref、persistence receipt、run/plan/manifest/cell/module；输出ref receipt与bindingHash | 不能把外层未核验的普通字符串冒充已观察存储事实 |
| candidate/final coverage | 完整required cell宇宙和binding hashes→candidate receipt；candidate receipt、G4/data hashes、final IDs/fingerprints→final receipt | content-ready与ready是两个阶段；Core核对集合和绑定，实际G4/ready检查由宿主实施 |
| serving与route | finalCoverage、servingValidation、vector、certified facts等hash→serving manifest；manifest hash与lineage→canonical route | Core不构建向量、不执行外层serving oracle、不安装公共route |

真实Main `StrictPrivateCorpusRuntime`为Gateway注入KnowledgeService、repository/file inspection和journal授权，实际调用prepared写入；随后另行构造持久receipt、refs、binding并推进private corpus状态。`StrictFinalizationRuntime`聚合required cells，调用Core final coverage，执行外层serving验证后绑定Core serving manifest和route。Atlas的data边只表示这些构造器消费字段；消费者证据记录真实外层接线，不把它升级为统一authority已接通。Gateway测试中的create/inspection是注入fixture，能证明调用和幂等分支；真实Markdown/SQLite耐久写链另见知识持久化专题及其真实runtime测试。


## 视图与术语

本页手工图描述已核对的关系与关键分叉；F1 也承担所列调用范围的业务纵切（V0）阅读，不能推出未画出的宿主自动调度。F0 文件依赖精选由同页选择集和 TypeScript 导入图生成，不是运行时轨迹。S0/R0 只描述正文指定的 owner、状态和恢复前提。公开 API、全部文件及变更影响见阅读器的对应入口。

`source` 为代码来源，`direct` 为直接绑定调用及断言，`indirect` 为经 helper/fixture 或间接行为的断言，`none` 为明确未覆盖。正文中的“宿主”指真实外层装配，不属于 Core 内部运行时。

## 模块协作与恢复边界深化

独立语义评审的权威来自三段不同事实：证据store实际读到了什么，宿主adapter实际返回了什么，以及消费端预先信任谁。V5 gateway先按semanticRequest的完整harvest-group集合加载证据，生成evidence authority与load receipt，再构造固定V4 request/prompt交hostGateway。这里同一物理文件可支持多个scale/harvest，但不能丢掉其中一条执行receipt，也不能通过复制证据根多算分母。

V4 hostGateway保存实际adapter和模型load receipt的进程内authority。execute核对当前request，调用adapter.invoke，然后检查success、零tool calls、精确JSON decision和reviewer独立身份。之后才检查execution/invocation/output是否复用并登记Set。因此这套重复防护是结果权威防复用，不是外部模型调用前去重；失败或重复时已经发生的load/invoke不会被Core回滚。模型重试与执行日志属于宿主owner。

签名也有清晰边界。createDurableAttestationV5对request、host execution与load receipts的规范payload签Ed25519，并自验结果。新进程的assertSemanticDispositionReviewDurableAttestationV5只需要serialized材料和预批准trust policy，不依赖原WeakMap；它重建每个load receipt，核对一对一证据authority、完整执行集合、模型load receipt及签名。这个纯验证器不写跨进程一次消费账本，不能把valid signature误读成“本次从未消费”。消费合同还必须把完整请求与expectedSemanticRequest再比对，才产出可用于处置的KnowledgeDispositionReview。

可恢复与不可修补的情形也不同：损坏attestation应从可信store重取；输入请求变了就需新评审；reader阻塞WAL应由持有事务者释放后重试checkpoint。Core不自动丢弃已创建私有revision、不自动修改模型输出、不让旧签名改绑新请求。现有Atlas仍没有统一createStrictProductionAuthorityReceiptV1直接外层消费证据；本轮仅Core深化，不把primitive接线提升为统一入口必经。R01明确保留为当前内容完整性缺口，说明hash集合自洽与实际value内容可信仍有差距。

## 从执行结果形成可核验分析材料

事实执行返回receipt后，调用者还要说明每条观察的去向。population把accepted、duplicate、excluded、error、inspected-no-pattern与omitted都纳入完整分母，并以真实execution集合决定complete或unknown。仅传若干hash、标记complete或删去失败观察，都不能获得完整资格。

cluster承载调用者提出的机制，Core核验成员和全部事实，允许一条观察进入多个机制簇，但保留唯一disposition。induction记录recurring或bounded-singleton，既不生成假设也不扩写证据；零假设必须有独立精确review。falsification核验已登记反证、真实execution和review，缺项优先unknown，只有完整范围才能survived/refuted。R01仍限制fact.value完整性，不因新增解释或hash节点而消失。

## 评审、准入、写入和服务是不同完成点

V5 durable知识处置review与候选G1/Admission/G2是不同合同。全库Admission不写Recipe；prepared确定ID也不执行G2；Gateway仅在同链授权和journal许可后写入或精确恢复。持久化之后还需实际refs、production binding、完整candidate coverage、final ready与serving validation；Core的manifest/route构造器不代替这些外层检查，也不执行公开rename。J04逐段标明call、data/binding和host-action，避免把阅读顺序画成无人接线的自动流水线。

## 0.3 同身份重放与checkpoint恢复

Prepared重放依赖完整item/prepared/authority与注入端口的精确inspection。V08沿用内存端口合同，固定db/file hash不等于现场字节校验；Core不自动消费journal或重试。

WAL checkpoint由调用者在同context中显式请求。V09用真实双连接观察writer已提交而旧reader仍停在旧快照；释放reader后重试并独立读主文件hash。FULL失败可部分推进，validator也不会重读当前磁盘，二者边界分别保存。

<!-- atlas:generated:start -->

<a id="case-15-1"></a>

## 情境对照 · 在授权通过后，检查目标看到了什么？

| 条件 | 结果 | 如何理解 | 依据 |
| --- | --- | --- | --- |
| 记录完全一致 | 复用原有写入 | 已存在的记录与准备内容逐项匹配时，无需再创建一次。 | [pr-4](#e-strict-prepared-replay--pr-4) |
| 记录缺失 | 按固定身份创建 | 授权有效且明确不存在才写入。返回后还须再次检查实际记录。 | [pr-5](#e-strict-prepared-replay--pr-5) |
| 记录内容冲突 | 停止，保留现场 | 相同 ID 无法替代内容与身份核验。出现分歧时不会覆盖已有记录。 | [pr-10](#e-strict-prepared-replay--pr-10) |

<a id="case-15-2"></a>

## 情境对照 · SQLite 已提交，能签发主文件摘要了吗？

| 条件 | 结果 | 如何理解 | 依据 |
| --- | --- | --- | --- |
| 检查点被读取者阻挡 | 暂不能签发 | FULL 返回 busy 或日志帧尚未全部写回时，已提交的数据仍在。由持有者释放读取事务。 | [wc-2](#e-strict-wal-checkpoint--wc-2) |
| 已追赶且校验通过 | 可以绑定主文件摘要 | 使用同一上下文显式重试，核对外键、主文件字节和初始化凭据，再生成检查点回执。 | [wc-8](#e-strict-wal-checkpoint--wc-8) |

## 业务推演 · 写入后掉线，用原来的 ID 再试会重复创建吗？

固定已评审的候选、准备 ID、授权与预期私有版本。比较重试时检查端口看到的记录。所有调用计数只在所述范围内统计。

@alembic/core/knowledge · persistPreparedReviewedCandidate 验证内容和授权，再比对 ID、版本、准备摘要、准入 ID、G1、准入、G2 三个回执摘要、创作指纹、数据库及文件摘要。created 和 recovered 都不是公开切换凭据。

| 情境 | 改变的输入 | 步骤与原图 | 结束时可确认 | 还需核对 |
| --- | --- | --- | --- | --- |
| 重试时完全匹配 | 首次检查 · 已存在 · 版本正确，创建返回 · 没有再次创建，重试 · 只看恢复调用 | [重验内容](#e-strict-prepared-replay--pr-2) → [确认授权](#e-strict-prepared-replay--pr-3) → [发现已有记录](#e-strict-prepared-replay--pr-4) → [复用原记录](#e-strict-prepared-replay--pr-4) | 直接复用已有记录，这次 create 为零次。 status = recovered | 还要核对后续日志与公开路由。 |
| 重试时版本冲突 | 首次检查 · 已存在 · 旧版本，创建返回 · 没有再次创建，重试 · 只看恢复调用 | [重验内容](#e-strict-prepared-replay--pr-2) → [确认授权](#e-strict-prepared-replay--pr-3) → [发现已有记录](#e-strict-prepared-replay--pr-4) → [拒绝旧版本](#e-strict-prepared-replay--pr-10) | 旧版本不匹配，拒绝复用和覆盖。 STRICT_PREPARED_PERSISTENCE_DIVERGENCE | 先纠正版本与评审身份。不能靠无限重试或换新 ID 消除冲突。 |
| 写后抛错再试 | 首次检查 · 缺失，创建返回 · 先存后抛错，重试 · 原请求重试 | [重验内容](#e-strict-prepared-replay--pr-2) → [确认授权](#e-strict-prepared-replay--pr-3) → [确认目标缺失](#e-strict-prepared-replay--pr-5) → [保存目标](#e-strict-prepared-replay--pr-5) → [写后抛错](#e-strict-prepared-replay--pr-11) → [用原请求重试](#e-strict-prepared-replay--pr-13) → [发现已有记录](#e-strict-prepared-replay--pr-4) → [复用原记录](#e-strict-prepared-replay--pr-4) | 第一次未取得回执，第二次复用，累计只创建一次。 status = recovered | 重试前应保留 preparedRecipeId、私有版本及摘要。回执不证明文件已在真实崩溃后恢复。 |
| 首次创建成功 | 首次检查 · 缺失，创建返回 · 正常返回，重试 · 无需重试 | [重验内容](#e-strict-prepared-replay--pr-2) → [确认授权](#e-strict-prepared-replay--pr-3) → [确认目标缺失](#e-strict-prepared-replay--pr-5) → [保存目标](#e-strict-prepared-replay--pr-5) → [检查读回](#e-strict-prepared-replay--pr-7) | 按准备 ID 创建并读回，未分配新 UUID。 status = created | 持久化成功后，公开安装与版本切换还要分开验证。 |

## 业务推演 · 写端已经读到两行，为什么还不能封存？

同一私有版本的两个连接。读端保留只有 1 行时的事务，写端已提交第 2 行。V09-W3 记录了阻挡和解除后的两次读回。

@alembic/core/production · createPrivateCorpusRevisionCheckpointV1 先重验句柄、运行时和当前上下文。FULL 返回 busy 或页数未追齐时抛错。只有完成完整性与外键检查，才对当时的主文件计算摘要。

| 情境 | 改变的输入 | 步骤与原图 | 结束时可确认 | 还需核对 |
| --- | --- | --- | --- | --- |
| 保持旧读事务 | 旧读事务 · 保持 | [尝试追赶](#e-strict-wal-checkpoint--wc-1) → [拒绝签发](#e-strict-wal-checkpoint--wc-2) | 写端仍有两行，读端只见一行，本次无回执。 PRIVATE_CORPUS_REVISION_WAL_CHECKPOINT_INCOMPLETE | 单纯重放写入不能释放旧读事务。应由持有方先结束事务。 |
| 释放后重试 | 旧读事务 · 失败后释放并重试 | [尝试追赶](#e-strict-wal-checkpoint--wc-1) → [拒绝签发](#e-strict-wal-checkpoint--wc-2) → [释放旧事务](#e-strict-wal-checkpoint--wc-4) → [再次请求 FULL](#e-strict-wal-checkpoint--wc-5) → [验证主库](#e-strict-wal-checkpoint--wc-6) → [绑定摘要](#e-strict-wal-checkpoint--wc-8) → [再次读回](#e-strict-wal-checkpoint--wc-9) | 两端都读到两行，取得检查点回执。 checkpointHash · 已校验 | 检查点只确认当前版本的主文件。公开切换仍需独立证据。 |

## 业务推演 · 公开路由语义相同，能直接认定切换完成吗？

固定已准备的路由，假定其身份、清单和时间均合法。只改变重开时读到的规范字节。示例中的两个时间戳相差一秒。

@alembic/core/production · preparePublicKnowledgeRouteV1 生成规范字节、字节摘要和排除 committedAt 的语义摘要。classifyPublicKnowledgeRouteRecoveryV1 只返回分类。安装、改名与实际读取均由宿主核验。

| 情境 | 改变的输入 | 步骤与原图 | 结束时可确认 | 还需核对 |
| --- | --- | --- | --- | --- |
| 时间差一秒 | 当前路由 · 同语义 · 时间不同 | [确认服务清单](#e-strict-final-serving--st-c5) → [准备路由](#e-strict-final-serving--st-c6) → [时间差一秒](#e-strict-final-serving--st-c6) → [报告冲突](#e-strict-final-serving--st-c6) | 字节不同，恢复判为冲突。 conflict | 查当前字节和准备时间。仅语义摘要一致不足以跳过冲突。 |
| 字节完全一致 | 当前路由 · 完全相同 | [确认服务清单](#e-strict-final-serving--st-c5) → [准备路由](#e-strict-final-serving--st-c6) → [读到相同字节](#e-strict-final-serving--st-c6) → [返回已完成](#e-strict-final-serving--st-c6) | 分类器允许按已改名恢复。 recover-rename-succeeded | 需另从宿主读活动路由，确认能否对外服务。 |
| 路由缺失 | 当前路由 · null | [确认服务清单](#e-strict-final-serving--st-c5) → [准备路由](#e-strict-final-serving--st-c6) → [未读到路由](#e-strict-final-serving--st-c6) | 返回写入建议，尚未写入。 write-prepared-route | 由宿主按准备字节执行安装，再重新核对。 |

## 5 秒超时约定 · 写入完成后，谁能切换公开版本？

严格生产使用已评审的内容、版本和准备好的 ID。这是独立流程，普通提案维护不会自动进入这条路线。

宿主把已准备的候选和授权端口交给 @alembic/core/knowledge 的 RecipeProductionGateway，取得持久化回执或拒绝原因。@alembic/core/production 提供清单构造函数，宿主负责安装和切换。

### 目标不存在

只有授权通过且确认目标不存在，才创建并按准备好的 ID 回读。

[核对内容](#e-strict-prepared-replay--pr-2) → [授权](#e-strict-prepared-replay--pr-3) → [确认缺失](#e-strict-prepared-replay--pr-5) → [创建后回读](#e-strict-prepared-replay--pr-7)

| 核对对象 | 此前或输入 | 当前结果 | 回读位置 |
| --- | --- | --- | --- |
| 目标记录 | 已准备ID | 按原 ID 创建 | inspection |
| 持久化 | 尚待核实 | created | 回执与条目ID |
| 公开读取 | 原版本 | 未据此切换 | 宿主路由与清单 |

创建结果与事先确认的 ID 一致，未分配新 UUID。 核对回执和版本，再检查公开清单与宿主安装结果。

V08-P1 验证端口合同内的 ID 与返回值，未执行真实公开切换。 [V08-P1](../../evidence/README.md#case-V08-P1)

### 写入后中断

按原身份重试，已有记录完全一致时复用，不再次创建。

[写后抛错](#e-strict-prepared-replay--pr-11) → [原请求重试](#e-strict-prepared-replay--pr-13) → [再次授权](#e-strict-prepared-replay--pr-3) → [核对已有记录](#e-strict-prepared-replay--pr-4)

| 核对对象 | 此前或输入 | 当前结果 | 回读位置 |
| --- | --- | --- | --- |
| 目标记录 | 已准备ID | 同一条记录 | inspection |
| 持久化 | 尚待核实 | recovered · 共创建 1 次 | 回执与条目ID |
| 公开读取 | 原版本 | 未据此切换 | 宿主路由与清单 |

第一次创建已经留下可检查的记录，第二次只核对并返回 recovered。 保留准备好的 ID、私有版本与内容摘要。不能换新 ID 绕过冲突。

V08-P3 在内存端口模拟写后抛错，没有验证进程崩溃时的物理落盘。 [V08-P3](../../evidence/README.md#case-V08-P3)

### 版本冲突

读回身份与批准版本不同，停止复用，也不覆盖旧记录。

[核对内容](#e-strict-prepared-replay--pr-2) → [核验授权](#e-strict-prepared-replay--pr-3) → [发现版本冲突](#e-strict-prepared-replay--pr-10)

| 核对对象 | 此前或输入 | 当前结果 | 回读位置 |
| --- | --- | --- | --- |
| 目标记录 | 已准备ID | 保留冲突记录 | inspection |
| 持久化 | 尚待核实 | 未取得有效回执 | 回执与条目ID |
| 公开读取 | 原版本 | 未据此切换 | 宿主路由与清单 |

检查发现旧版本，拒绝继续。 核对版本、ID 与评审材料。确认原因前不要循环重试。

V08-P4 分别验证授权拒绝和旧版本冲突，这里只读后一个分支。 [V08-P4](../../evidence/README.md#case-V08-P4)

### 核对公开切换

清单绑定验证结果。是否真的可读，要从宿主当前路由确认。

[核对同链绑定](#e-strict-final-serving--st-c2) → [核对完整集合](#e-strict-final-serving--st-c4) → [生成服务清单](#e-strict-final-serving--st-c5) → [交给宿主](#e-strict-final-serving--st-c6)

| 核对对象 | 此前或输入 | 当前结果 | 回读位置 |
| --- | --- | --- | --- |
| 目标记录 | 已准备ID | 有持久化凭据 | inspection |
| 持久化 | 尚待核实 | 清单绑定验证摘要 | 回执与条目ID |
| 公开读取 | 原版本 | 仍需宿主确认 | 宿主路由与清单 |

本仓可核对清单身份与验证输入。实际安装和活动版本切换在外层。 按当前公开入口读取活动版本，比较 manifestHash 和 lineage。

直接断言覆盖验证摘要改变时清单身份改变。没有跨仓联合运行。

## 功能单元与调用接缝

各单元按真实入口拆分职责；门面暴露、内部调用和宿主装配是不同关系。关联图提供相邻阅读上下文，故障产生位置以条目源码为准。

<a id="m-M15-01" class="stable-anchor"></a>
<a id="严格事实执行完整冻结subject" class="stable-anchor"></a>

### 严格事实执行：完整冻结subject

入口：`src/service/production/StrictFactExecution.ts#executeStrictFactScheduleV1`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | 认证artifact、planningFacts、catalog/schedule、完整subject与witness bindings、已注册backend |
| 输出 | facts、每义务/每文件执行receipt与manifest |
| 后续调用 / 绑定 | verifyStrictFactExecutionInputs；executeStrictFactObligation；createStrictFactScheduleResult |
| 状态与副作用 | 读冻结字节，执行已注册真实backend；内存登记authority，不调用模型 |
| 能力边界 | 缺backend/witness不以空成功替代；部分失败保留账目但整harvest不放行局部facts |

关联：[计划里的问题都回答了吗？](README.md#graph-strict-facts) · 包入口 [@alembic/core/host-agent-workflows](../../data/public-api.json)、[@alembic/core/production](../../data/public-api.json)

返回业务旅程：[怎样确认分析没有漏掉关键代码？ · 显式装配冻结subject、witness和backend](../../journeys/j03.md#J03-S03) · [怎样确认分析没有漏掉关键代码？ · 逐义务执行完整冻结文件分母](../../journeys/j03.md#J03-S04)

<a id="m-M15-02" class="stable-anchor"></a>
<a id="v4-review-request绑定完整证据与固定prompt" class="stable-anchor"></a>

### V4 review request：绑定完整证据与固定prompt

入口：`src/service/production/SemanticDispositionReviewExecution.ts#createAgentSemanticDispositionReviewRequestV4`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | semanticRequest与由实际读取认证的evidenceAuthorities |
| 输出 | 规范request、requestHash、compiledPrompt与promptHash |
| 后续调用 / 绑定 | assertSemanticDispositionReviewRequestV1；assertAndFreezeEvidenceAuthorityV4；evidenceSummaryFromAuthorityV4；JSON.stringify（固定prompt）；hashBytes；hashCanonicalJson |
| 状态与副作用 | 纯构造验证；不调用模型或存储 |
| 能力边界 | 同一物理证据跨scale/harvest必须完整集合，重排/遗漏不能重新hash自证 |

关联：[换一个进程怎样复核评审？](README.md#graph-strict-durable-review)

返回业务旅程：[评审通过后，还要做什么才能发布？ · 读取真实证据并执行独立语义评审](../../journeys/j04.md#J04-S01)

<a id="m-M15-03" class="stable-anchor"></a>
<a id="v4-host-execution真实adapter调用与独立性" class="stable-anchor"></a>

### V4 host execution：真实adapter调用与独立性

入口：`src/service/production/SemanticDispositionReviewExecution.ts#createAgentSemanticDispositionReviewHostGatewayV4`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | reviewerModelLoadReceipt与invoke adapter |
| 输出 | 带进程内authority的execute；产出验证后的host execution和decision |
| 后续调用 / 绑定 | executeAgentSemanticDispositionReviewV4；adapter.invoke；buildSemanticDispositionReviewExecutionV4 |
| 状态与副作用 | WeakMap存储adapter与已接受execution/invocation/output集合；invoke可有真实宿主效果 |
| 能力边界 | 必须success/无tools/JSON精确匹配；reviewer独立于Producer；重复检测在invoke之后，不保证模型只调用一次 |

关联：[换一个进程怎样复核评审？](README.md#graph-strict-durable-review) · [stf-host-output-independence · host非success、包含tool调用、输出非合法精确decision JSON，或reviewer与Producer的run/invocation/output身份重合](README.md#f-stf-host-output-independence) · [stf-host-execution-reused · 同一gateway返回已经接受过的execution hash、evaluatorRun/invocation坐标或output hash](README.md#f-stf-host-execution-reused)

返回业务旅程：[评审通过后，还要做什么才能发布？ · 读取真实证据并执行独立语义评审](../../journeys/j04.md#J04-S01)

<a id="m-M15-04" class="stable-anchor"></a>
<a id="v5-durable-gateway实际取证与签名" class="stable-anchor"></a>

### V5 durable gateway：实际取证与签名

入口：`src/service/production/DurableSemanticDispositionReviewAuthority.ts#createAgentSemanticDispositionReviewDurableGatewayV5`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | 预批准trust坐标、Ed25519私钥、reviewerHost和evidenceStore adapters |
| 输出 | signed attestation、evidenceLoadReceipts与trustPolicy |
| 后续调用 / 绑定 | evidenceStore.load；createSemanticDispositionReviewEvidenceAuthorityV4；createAgentSemanticDispositionReviewRequestV4；hostGateway.execute；createDurableAttestationV5 |
| 状态与副作用 | 调用证据store与host；本函数本身不持久保存receipt文件 |
| 能力边界 | loadOperationId只在单次execute内唯一；每次load要与证据ID/session/role/harvest集合相符；失败无有效attestation |

关联：[换一个进程怎样复核评审？](README.md#graph-strict-durable-review) · [stf-evidence-load · evidenceStore loadOperationId为空/同次重复，或证据ID/session/semanticRole/harvest集合与请求不一致](README.md#f-stf-evidence-load) · 包入口 [@alembic/core/host-agent-workflows](../../data/public-api.json)

返回业务旅程：[评审通过后，还要做什么才能发布？ · 读取真实证据并执行独立语义评审](../../journeys/j04.md#J04-S01)

<a id="m-M15-05" class="stable-anchor"></a>
<a id="v5-durable-verifier新进程可复验" class="stable-anchor"></a>

### V5 durable verifier：新进程可复验

入口：`src/service/production/DurableSemanticDispositionReviewAuthority.ts#assertSemanticDispositionReviewDurableAttestationV5`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | serialized attestation与调用方预先批准expectedTrustPolicy |
| 输出 | 验证成功返回void；不符则带code抛错 |
| 后续调用 / 绑定 | assertSemanticDispositionReviewTrustPolicyV3；assertSemanticDispositionReviewExecutionStructureV4ForDurableTrust；assertEvidenceStoreLoadReceiptsV5；verifyAttestationSignatureV3 |
| 状态与副作用 | 纯验证，无数据库消耗记录 |
| 能力边界 | 不依赖producer WeakMap；签名验证不构成跨进程一次消费账本；不得从attestation自带字段自选信任根 |

关联：[换一个进程怎样复核评审？](README.md#graph-strict-durable-review) · [stf-durable-tamper · serialized attestation的group、root、request、load receipt、hash或signature被改；或expected trust policy不符](README.md#f-stf-durable-tamper) · 包入口 [@alembic/core/production](../../data/public-api.json)

返回业务旅程：[评审通过后，还要做什么才能发布？ · 消费端验证同一预期请求并形成处置review](../../journeys/j04.md#J04-S02)

<a id="m-M15-06" class="stable-anchor"></a>
<a id="main消费合同绑定当前预期请求" class="stable-anchor"></a>

### Main消费合同：绑定当前预期请求

入口：`src/service/production/DurableSemanticDispositionReviewAuthority.ts#consumeMainSemanticDispositionReviewDurableAttestationV5`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | attestation、expectedSemanticRequest、expectedTrustPolicy |
| 输出 | KnowledgeDispositionReviewV1，绑定semanticExecutionResultHash |
| 后续调用 / 绑定 | assertSemanticDispositionReviewDurableAttestationV5；assertSemanticDispositionReviewRequestV1；createKnowledgeDispositionReviewV1 |
| 状态与副作用 | 纯构造review；不写入producer/consumer日志 |
| 能力边界 | requestHash和完整canonical request都须等于预期；不能把别次有效签名移用到当前处置 |

关联：[换一个进程怎样复核评审？](README.md#graph-strict-durable-review) · [stf-current-request-mismatch · 签名本身有效，但消费端expectedSemanticRequest与attestation内请求不完全相同](README.md#f-stf-current-request-mismatch) · 包入口 [@alembic/core/production](../../data/public-api.json)

返回业务旅程：[评审通过后，还要做什么才能发布？ · 消费端验证同一预期请求并形成处置review](../../journeys/j04.md#J04-S02)

<a id="m-M15-07" class="stable-anchor"></a>
<a id="private-revision耐久命名空间与checkpoint" class="stable-anchor"></a>

### private revision：耐久命名空间与checkpoint

入口：`src/service/production/ProductionPersistenceContracts.ts#initializePrivateCorpusRevisionV1`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | workspace resolver、run/revision/fixpoint/config/migration身份；恢复另用sealed receipt |
| 输出 | 受授权handle/runtime/initReceipt；checkpoint另产DB字节hash回执 |
| 后续调用 / 绑定 | preparePrivateCorpusRevisionRoot；openAlembicDatabase；createPrivateCorpusRevisionInitReceipt |
| 状态与副作用 | 创建独占leaf并执行迁移；rehydrate是独立入口只打开已有库；checkpoint FULL WAL会写主DB |
| 能力边界 | 初始化失败可能留leaf；不自动删除证据；WAL未全落主DB不能签hash；旧handle替换后失效 |

关联：[stf-wal-not-sealed · 旧读事务使FULL WAL checkpoint busy或log页未全部checkpointed](README.md#f-stf-wal-not-sealed) · 包入口 [@alembic/core/production](../../data/public-api.json)、[@alembic/core/workspace](../../data/public-api.json)

<a id="m-M15-08" class="stable-anchor"></a>
<a id="统一authority证据集合守恒重验" class="stable-anchor"></a>

### 统一authority：证据集合守恒重验

入口：`src/service/production/StrictProductionAuthority.ts#createStrictProductionAuthorityReceiptV1`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | schedule lineage、fact/population/cluster/review/fixpoint、候选/准入/终态及资源cap |
| 输出 | authorityHash与被消费证据摘要、资源守恒 |
| 后续调用 / 绑定 | validateFactExecution；validatePopulations；validateSemanticDispositionReviewExecutions；validateClusters；validateCandidateAndAdmissionConservation |
| 状态与副作用 | 纯验证与冻结receipt；无真实发布或外层route切换 |
| 能力边界 | 现有Atlas证据未找到直接外层consumer；统一入口可用不等于外层已收口；R01 value/hash重验缺口仍在 |

关联：[stf-r01-value-integrity-gap · 结构复制/序列化后的FactRecord.value改变但保留factId/valueHash等身份（R01）](README.md#f-stf-r01-value-integrity-gap) · 包入口 [@alembic/core/production](../../data/public-api.json)

<a id="m-M15-09" class="stable-anchor"></a>


### ObservationPopulation：每条观察与执行分母守恒

入口：`src/service/production/StrictAnalysisContracts.ts#canonicalizeObservationPopulationV1`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | populationId/revision/parentPopulationHash/sourceRevisionVectorHash；expected observation/obligation 与 receipt/output/denominator hashes；五类观察和 omitted IDs；实际 executionReceipts。 |
| 输出 | 按 ID 规范的 ObservationPopulationV1、conservation、completion=complete\|unknown、populationHash。revision=1 无 parent，后续 revision 必须带 parent。 |
| 后续调用 / 绑定 | revision→rows→denominator→execution receipts→观察 lineage/duplicate target/no-pattern→conservation→receipt conservation；complete 还要求 caller complete、无 truncation/continuation/omitted/error。 |
| 状态与副作用 | 纯内存规范化与冻结。不会扫描源码、补跑缺失义务或删除失败观察；unknown 返回保留输入中的可解释分母。 |
| 能力边界 | 只有哈希字符串而没有实际执行 receipt，不能签出 complete；每个 disposition 的去向需与 expected IDs 一致。canonicalizer 只核验本合同，完整 fact value 真实性仍受 R01 已知缺口约束。 |

关联：[只有成功样本够吗？](README.md#graph-strict-population-cluster-formation) · [stf-population-unknown · 声明 complete 但实际执行不足、含 error/omitted，或仍有 truncation/continuation](README.md#f-stf-population-unknown) · 包入口 [@alembic/core/host-agent-workflows](../../data/public-api.json)、[@alembic/core/production](../../data/public-api.json)

返回业务旅程：[怎样确认分析没有漏掉关键代码？ · 把观察与所有处置归入population](../../journeys/j03.md#J03-S05)

<a id="m-M15-10" class="stable-anchor"></a>


### KnowledgeClusterSet：成员证据与逐观察处置

入口：`src/service/production/StrictAnalysisContracts.ts#canonicalizeKnowledgeClustersV1`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | 已构造 population 与 Analyst 提供的 clusters（机制内容、observationIds、全部 mechanismEvidenceFactIds、lens IDs），以及未成簇观察的 nonClusteredDispositions。 |
| 输出 | 每个簇的 canonical clusterId/memberLineage/成员 facts、subject/variant/outlier/negativeControl 聚合；每条 accepted observation 恰一条 disposition；clusterSetHash。 |
| 后续调用 / 绑定 | canonicalizeKnowledgeCluster→校验重复 cluster/disposition→createKnowledgeClusterDisposition→validateNonClusteredDisposition；discarded 必须独立 review 绑定同 population 和精确提案，unresolved 必须 owner/resumePoint。 |
| 状态与副作用 | 不自动推断或生成语义机制，不调用模型，不改变 population。一个 observation 可属于多个簇，但不能同时被声明 non-clustered。 |
| 能力边界 | 同名 mechanismKey 不是合并授权：机制内容与所有成员 fact 也进入身份。unknown population 可以被规范化，不因此变成可终结的生产授权；终态须由后续 authority/fixpoint 再验。 |

关联：[只有成功样本够吗？](README.md#graph-strict-population-cluster-formation) · [stf-cluster-member-evidence · 机制簇声明的成员 facts 与 mechanismEvidenceFactIds 不相等](README.md#f-stf-cluster-member-evidence) · 包入口 [@alembic/core/host-agent-workflows](../../data/public-api.json)、[@alembic/core/production](../../data/public-api.json)

返回业务旅程：[怎样确认分析没有漏掉关键代码？ · 提交机制分簇并保存每条观察的去向](../../journeys/j03.md#J03-S06)

<a id="m-M15-11" class="stable-anchor"></a>


### InductionReceipt：重复模式、有界单例与零假设复核

入口：`src/service/production/StrictAnalysisContracts.ts#createInductionReceiptV1`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | populationHash/clusterHash/clusterId/observationIds/currentAnalysisFixpointHash；mode；调用者提出的 hypotheses（ID、statement、premiseFactIds）；零假设时的 reason 与独立 disposition review。 |
| 输出 | 规范、冻结的 InductionReceiptV1 和 receiptHash；保留 mode、当前 fixpoint、假设及零假设 review ID。 |
| 后续调用 / 绑定 | 验证 fixpoint SHA→规范 observations 并核对 mode→规范 grounded hypotheses→核验 zeroReview integrity→validateZeroInductionDisposition→hash。 |
| 状态与副作用 | 无生成式推理或 I/O；函数只构造/拒绝调用者提供的结果。不会把单例扩写成重复规律，也不会自动申请独立 review。 |
| 能力边界 | recurring 至少2条不同观察，bounded-singleton 恰好1条。空 hypotheses 需要匹配 population、cluster、observations、mode、reason 和当前 fixpoint 的 pass review；单个 receiptId 字符串不足。事实集合与簇内容的全链重验仍在统一 authority。 |

关联：[没有找到反例，还是没有查完？](README.md#graph-strict-induction-falsification-formation) · [stf-induction-mode · recurring 只有一条观察，或 bounded-singleton 不是恰一条](README.md#f-stf-induction-mode) · [stf-induction-zero-unreviewed · 空 hypotheses 没有精确绑定当前 population/cluster/observations/fixpoint 的独立 pass review](README.md#f-stf-induction-zero-unreviewed) · 包入口 [@alembic/core/host-agent-workflows](../../data/public-api.json)、[@alembic/core/production](../../data/public-api.json)

返回业务旅程：[怎样确认分析没有漏掉关键代码？ · 按真实证据形成归纳回执](../../journeys/j03.md#J03-S07)

<a id="m-M15-12" class="stable-anchor"></a>


### FalsificationReceipt：已登记反证、真实执行与三种判定

入口：`src/service/production/StrictAnalysisContracts.ts#createFalsificationReceiptV1`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | hypothesisId、enrolledCounterqueryIds、CounterqueryExecutionV1（execution receipt 与 counterexampleFactIds）、required/not-required applicability、currentAnalysisFixpointHash、独立 dispositionReview。 |
| 输出 | 冻结的 FalsificationReceiptV1、receiptHash，verdict 为 unknown/refuted/survived/not-required。每项反例必须属于相应 execution receipt emittedFactIds。 |
| 后续调用 / 绑定 | review integrity/current fixpoint→执行去重并检查 enrolled/receipt 身份→applicability→精确提案 hash→not-required 专门分支，或校验 review执行集合→判定完整性和反例。 |
| 状态与副作用 | 不会运行 counterquery、寻找反例或重试；只核验已提供的执行和独立评审材料。 |
| 能力边界 | required 至少登记一项；漏执行、failed/unknown、零 expectedFileCount、未完全 inspected、truncated/continuation 均使 verdict unknown。survived 只对已登记且完整执行的范围成立；not-required 需要 review 证明且登记/执行都为空。 |

关联：[没有找到反例，还是没有查完？](README.md#graph-strict-induction-falsification-formation) · [stf-falsification-unknown · 已登记 counterquery 未全部执行，或执行 failed/unknown/零分母/未完全检查/截断](README.md#f-stf-falsification-unknown) · [stf-falsification-receipt-tamper · counterquery execution 的 outputHash 等内容与 receipt 身份不一致](README.md#f-stf-falsification-receipt-tamper) · 包入口 [@alembic/core/host-agent-workflows](../../data/public-api.json)、[@alembic/core/production](../../data/public-api.json)

返回业务旅程：[怎样确认分析没有漏掉关键代码？ · 执行材料齐备后才判定反证结果](../../journeys/j03.md#J03-S08)

<a id="m-M15-13" class="stable-anchor"></a>


### G1 与全库 Admission：先验投影，准入不写入

入口：`src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | CreateRecipeItem、reviewedProjection、G1 receipt、run/fixpoint/private revision 坐标；注入完整 accepted corpus inspector 与 consolidation advisor。 |
| 输出 | StrictCandidateAdmissionResultV1：与同一 reviewed fingerprint 绑定的 admission 结果和 corpus inspection；尚无新的 Recipe 持久写入。 |
| 后续调用 / 绑定 | admitCandidate 检查必要 adapter/G1 pass/投影相同后 executeStrictCandidateAdmission；加载完整 corpus，再运行现有 validation/dedup/consolidation 并构造 receipt。 |
| 状态与副作用 | 读取完整 accepted corpus；此准入方法不调用 KnowledgeService.create/update 或 proposal 写路径。G1 receipt 自身是轴结果的纯构造。 |
| 能力边界 | 缺 inspector/advisor、G1 mismatch 或 corpus incomplete/truncated 必须停止；不得用局部搜索结果冒充完整 accepted corpus。准入与后续 G2/持久化是独立调用。 |

关联：[两轮评审之间为什么还要查重？](README.md#graph-strict-admission-persistence) · [stf-admission-corpus-incomplete · accepted corpus inspection 不完整、truncated 或有 continuation](README.md#f-stf-admission-corpus-incomplete) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/knowledge](../../data/public-api.json)

返回业务旅程：[评审通过后，还要做什么才能发布？ · 候选通过G1后对完整accepted corpus做准入](../../journeys/j04.md#J04-S03)

<a id="m-M15-14" class="stable-anchor"></a>


### 独立 G2：固定准入链上的语义决策

入口：`src/service/production/ProductionPersistenceContracts.ts#createStrictG2ReceiptV1`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | 同 candidate fingerprint 的 G1 pass、Admission admit；producer/reviewer 身份；六轴 rows、novelty、duplicate、repairAttempt、calibration/ruleVersion 与 permittedRepairFields。 |
| 输出 | 包含 G1/Admission hashes、run/fixpoint/private revision、各轴与 novelty/duplicate 决策的 StrictG2ReceiptV1；deriveStrictG2Verdict 决定 verdict。 |
| 后续调用 / 绑定 | 先 assert G1/Admission 完整性和 fingerprint 链，再规范并区分 producer/reviewer；duplicate 必须与同一 corpus revision/算法的 no-match 一致；规范修复字段后冻结。 |
| 状态与副作用 | 纯构造，不调用评审模型、Admission 或 prepared writer；也不因构造成功而自动创建 recipe。 |
| 能力边界 | producer/reviewer 同身份拒绝；admission 的合并/重复结果不能改写成 admit；只有 revise 可带 permittedRepairFields。此卡不把 V5 知识处置评审自动等同于候选 G2。 |

关联：[两轮评审之间为什么还要查重？](README.md#graph-strict-admission-persistence) · 包入口 [@alembic/core/knowledge](../../data/public-api.json)、[@alembic/core/production](../../data/public-api.json)

返回业务旅程：[评审通过后，还要做什么才能发布？ · 独立G2与同一fingerprint链绑定](../../journeys/j04.md#J04-S04)

<a id="m-M15-15" class="stable-anchor"></a>


### Prepared 持久化：确定 ID、journal 授权与精确读回

入口：`src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | reviewed item/projection；prepareRecipePersistenceV1 派生的 ID 和预期 DB/file/journal hashes；G1/Admission/G2 同链 receipts；journalToken 与 authorize/inspect adapters。 |
| 输出 | created或recovered及strictUuidAllocations=0；写前拒绝、ID分歧、读回缺失或读回冲突均抛错。 |
| 后续调用 / 绑定 | 先同步admit source、端口存在、authored projection和G1→Admission→G2；再await authorize，再await inspect；existing全10字段匹配则recovered。missing才await create，核对ID后再次await inspect并返回created。 |
| 状态与副作用 | Core只执行注入的授权/inspection/knowledgeService.create协议。create已产生效果后抛错会直接传播，无内部回滚、自动重试或journal consumed写入。 |
| 能力边界 | preparedRecipeId仅绑定规定的5项身份，preparedHash另外绑定cell/parents/expected hashes/journal step；ID一致不足。inspection只比较端口返回的10字段，不负责重新计算文件/DB hash。V08是内存/注入端口合同；返回recovered不证明refs、coverage、Serving或外层journal完成。 |

关联：[两轮评审之间为什么还要查重？](README.md#graph-strict-admission-persistence) · [怎样判断可以交付的集合完整？](README.md#graph-strict-final-serving) · [重复提交会不会多写一条？](README.md#graph-strict-prepared-replay) · [stf-prepared-authority-mismatch · G1 → Admission → G2 链或 reviewed fingerprint 与 prepared 不匹配](README.md#f-stf-prepared-authority-mismatch) · [stf-prepared-after-write · 真实写入端口已保存行后抛错，Gateway尚未完成读回/消费结果](README.md#f-stf-prepared-after-write) · [stf-prepared-authorization · authorizePreparedRecipe对当前journal token/prepared返回false](README.md#f-stf-prepared-authorization) · [stf-prepared-inspection-conflict · existing/读回inspection与prepared/context任一身份字段不符](README.md#f-stf-prepared-inspection-conflict) · [stf-prepared-item-mismatch · G1评审后的item字段或隐藏fallback payload改变](README.md#f-stf-prepared-item-mismatch) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/knowledge](../../data/public-api.json)

返回业务旅程：[评审通过后，还要做什么才能发布？ · 准备确定身份并写入或精确恢复](../../journeys/j04.md#J04-S05) · [评审通过后，还要做什么才能发布？ · 把真实读回结果绑定持久化与引用](../../journeys/j04.md#J04-S06)

相关运行证据

- [V08-P1 · 有效输入在端口合同内固定prepared ID并读回created，UUID新增为0。](../../evidence/README.md#case-V08-P1) — 正常路径；所列断言已核验
- [V08-P2 · 精确已有inspection返回recovered，本次不调用create。](../../evidence/README.md#case-V08-P2) — 恢复验证；所列断言已核验
- [V08-P3 · create夹具先保存内存inspection再抛错；同身份重调recovered，总create仅一次。](../../evidence/README.md#case-V08-P3) — 恢复验证；所列断言已核验
- [V08-P4 · 授权false或旧revision inspection均拒绝。](../../evidence/README.md#case-V08-P4) — 拒绝验证；所列断言已核验
- [V08-P5 · 评审后的payload变化在授权/inspection/create之前拒绝。](../../evidence/README.md#case-V08-P5) — 拒绝验证；所列断言已核验
- [V08-P6 · G1→Admission→G2身份错配在端口访问之前拒绝。](../../evidence/README.md#case-V08-P6) — 拒绝验证；所列断言已核验
- [V08-P7 · ID只绑定规定身份；cell/parents变化可保留ID但preparedHash改变。](../../evidence/README.md#case-V08-P7) — 正常路径；所列断言已核验

<a id="m-M15-16" class="stable-anchor"></a>


### Coverage 到 Serving：逐段绑定，公开切换由调用者完成

入口：`src/service/production/ProductionPersistenceContracts.ts#createFinalCoverageBindingReceiptV1`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | candidate coverage 的完整 required cells 与 production binding hashes；实际 G4/candidate data manifest；final recipe IDs/fingerprints；serving validation/vector/certified facts 与 route lineage。 |
| 输出 | 独立的 CandidateCoverageReceipt、FinalCoverageBindingReceipt、ServingSnapshotManifest 和 PreparedPublicKnowledgeRoute。每段各有 hash，不能相互替代。 |
| 后续调用 / 绑定 | createCandidateCoverageReceiptV1 拒绝 missing/duplicate/nonterminal cells；createFinalCoverageBindingReceiptV1 重验 candidate hash 与相同 cell/recipe 集合；createServingSnapshotManifestV1 绑定 validation hash；preparePublicKnowledgeRouteV1 仅返回 canonical bytes，classify... 按字节分类恢复。 |
| 状态与副作用 | 这些构造器不查询磁盘、不执行 G4/向量检索、不 rename 公共路由。实际检查、收集各 hash 和原子切换由外层显式调用方负责。 |
| 能力边界 | content-ready candidate 与 final ready 不同；hash 绑定不证明被引用材料确实执行。公开 route 时间变化即使 semanticHash 相同也可能 byte conflict；不得把语义相等当作可覆盖授权。 |

关联：[怎样判断可以交付的集合完整？](README.md#graph-strict-final-serving) · [中断后先分清要恢复什么](README.md#graph-strict-recovery) · [stf-coverage-nonterminal · candidate coverage 中存在 failed/unknown cell](README.md#f-stf-coverage-nonterminal) · [stf-route-byte-conflict · 当前公开 route 字节与 prepared canonicalBytes 不同，即使语义hash相同](README.md#f-stf-route-byte-conflict) · 包入口 [@alembic/core/knowledge](../../data/public-api.json)、[@alembic/core/production](../../data/public-api.json)

返回业务旅程：[评审通过后，还要做什么才能发布？ · 完整候选覆盖与最终ready集合分别闭合](../../journeys/j04.md#J04-S07) · [评审通过后，还要做什么才能发布？ · 形成Serving快照合同，公开route仍显式切换](../../journeys/j04.md#J04-S08)

<a id="m-M15-17" class="stable-anchor"></a>


### Private revision checkpoint：读事务、主文件与回执边界

入口：`src/service/production/ProductionPersistenceContracts.ts#createPrivateCorpusRevisionCheckpointV1`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | 同revision的注册handle/runtime、expectedCurrentContext；数据库可能存在已提交但尚在WAL的页。 |
| 输出 | FULL完整、integrity=ok、FK无违规后返回冻结checkpoint receipt；busy/partial、runtime/context错配或完整性失败均拒绝。 |
| 后续调用 / 绑定 | handle与context重验→同步SQLite FULL→检查busy/log/checkpointed→integrity_check→foreign_key_check→读取主DB字节hash→绑定initReceipt/context。validatePrivateCorpusRevisionCheckpointV1由调用者另行调用。 |
| 状态与副作用 | FULL可推进主文件；失败也可能部分checkpoint。错误不回滚writer已提交数据，不释放别人的reader，也不自动重试。 |
| 能力边界 | 主文件hash只代表该次读取；没有额外writer的隔离样本不等于全系统封存。validator核对身份/回执自洽，不重新读当前磁盘。fixture busy_timeout=1ms不是生产默认值。 |

关联：[数据库已提交，为何仍不能签发摘要？](README.md#graph-strict-wal-checkpoint) · [stf-wal-not-sealed · 旧读事务使FULL WAL checkpoint busy或log页未全部checkpointed](README.md#f-stf-wal-not-sealed) · [stf-checkpoint-context · handle/runtime或expected run/revision/fixpoint/config/runtime不匹配](README.md#f-stf-checkpoint-context) · 包入口 [@alembic/core/workspace](../../data/public-api.json)

返回业务旅程：[评审通过后，还要做什么才能发布？ · 形成Serving快照合同，公开route仍显式切换](../../journeys/j04.md#J04-S08)

相关运行证据

- [V09-W1 · 旧读事务阻挡主文件追赶，释放reader后checkpoint回执hash匹配当次主文件。](../../evidence/README.md#case-V09-W1) — 恢复验证；所列断言已核验
- [V09-W2 · 错配runtime/revision/context不能混用handle或checkpoint；同handle注册的新连接不等于错配。](../../evidence/README.md#case-V09-W2) — 拒绝验证；所列断言已核验
- [V09-W3 · writer已提交2行而旧reader只见1行；释放后同context重试，回执hash等于真实主文件。](../../evidence/README.md#case-V09-W3) — 恢复验证；所列断言已核验


## 生成的图与逐边依据

此区域由同页结构化图模型生成；请修改 frontmatter，再显式运行 `npm run inventory:write`，不要单独修改表格或 Mermaid。

<a id="graph-strict-facts"></a>

### 计划里的问题都回答了吗？

图 ID：`strict-facts` · F1 · 每项任务要能追到实际处理的源码和对应结果。只看最终发现了多少条知识，会漏掉没有完成的分析。

```mermaid
flowchart TD
accTitle: 计划里的问题都回答了吗？
accDescr: 每项任务要能追到实际处理的源码和对应结果。只看最终发现了多少条知识，会漏掉没有完成的分析。
n0["执行事实计划"]
n1["一项分析任务"]
n2["完整文件集合"]
n3["冻结的文件内容"]
n4["实际执行查询"]
n5["事实与执行凭据"]
n0 e0@-->|"按次序执行"| n1
n1 e1@-->|"选取任务覆盖的文件"| n2
n2 e2@-->|"逐一读取"| n3
n3 e3@-->|"核对证据来源"| n4
n0 e4@-->|"汇总每项执行结果"| n5
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
class n0 host
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-strict-facts--st-f1"></a>st-f1 | 按次序执行 | `src/service/production/StrictFactExecution.ts#executeStrictFactScheduleV1` | indirect | executes a real AST backend over every frozen subject file and binds direct witnesses | [J03 · 逐义务执行完整冻结文件分母](../../journeys/j03.md#J03-S04) |
| <a id="e-strict-facts--st-f2"></a>st-f2 | 选取任务覆盖的文件 | `src/service/production/StrictFactExecution.ts#executeStrictFactObligation` | indirect | executes a real AST backend over every frozen subject file and binds direct witnesses | [J03 · 逐义务执行完整冻结文件分母](../../journeys/j03.md#J03-S04) |
| <a id="e-strict-facts--st-f3"></a>st-f3 | 逐一读取 | `src/service/production/StrictFactExecution.ts#executeStrictDirectFactHarvest` | indirect | executes a real AST backend over every frozen subject file and binds direct witnesses | [J03 · 逐义务执行完整冻结文件分母](../../journeys/j03.md#J03-S04) |
| <a id="e-strict-facts--st-f4"></a>st-f4 | 核对证据来源 | `src/service/production/StrictFactExecution.ts#executeStrictFactFile` | indirect | executes a real AST backend over every frozen subject file and binds direct witnesses | [J03 · 逐义务执行完整冻结文件分母](../../journeys/j03.md#J03-S04) |
| <a id="e-strict-facts--st-f5"></a>st-f5 | 汇总每项执行结果 | `src/service/production/StrictFactExecution.ts#executeStrictFactScheduleV1` | indirect | inspects the complete denominator and discards partial facts after a backend failure | [J03 · 逐义务执行完整冻结文件分母](../../journeys/j03.md#J03-S04) |

<a id="graph-strict-authority"></a>

### 谁作出判断，谁负责核对？

图 ID：`strict-authority` · V0 · 宿主负责独立语义评审。Core 核对证据与当前任务的对应关系，并检查每条观察最终被如何处理。

```mermaid
flowchart TD
accTitle: 谁作出判断，谁负责核对？
accDescr: 宿主负责独立语义评审。Core 核对证据与当前任务的对应关系，并检查每条观察最终被如何处理。
n0["统一authority输入"]
n1["schedule与fact重验"]
n2["population分母"]
n3["独立review与attestation"]
n4["cluster表达式与fixpoint"]
n5["candidate admission terminal守恒"]
n6["authorityHash回执"]
n0 e0@-->|"重验lineage和事实"| n1
n1 e1@-->|"以factIndex重验population"| n2
n0 e2@-->|"核验独立语义执行"| n3
n2 e3@-->|"population与review共同约束cluster"| n4
n3 e4@-->|"review决定受约束处置"| n4
n4 e5@-->|"fixpoint之后核对准入资源"| n5
n5 e6@-->|"绑定已消费证据摘要"| n6
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
class n0 host
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-strict-authority--st-a1"></a>st-a1 | 重验lineage和事实 | `src/service/production/StrictProductionAuthority.ts#createStrictProductionAuthorityReceiptV1` | direct | consumes fact, population, cluster, review, expression, attempt, admission, and cap primitives through one public contract |  |
| <a id="e-strict-authority--st-a2"></a>st-a2 | 以factIndex重验population | `src/service/production/StrictProductionAuthority.ts#createStrictProductionAuthorityReceiptV1` | direct | consumes fact, population, cluster, review, expression, attempt, admission, and cap primitives through one public contract |  |
| <a id="e-strict-authority--st-a3"></a>st-a3 | 核验独立语义执行 | `src/service/production/StrictProductionAuthority.ts#createStrictProductionAuthorityReceiptV1` | direct | consumes fact, population, cluster, review, expression, attempt, admission, and cap primitives through one public contract |  |
| <a id="e-strict-authority--st-a4"></a>st-a4 | population与review共同约束cluster | `src/service/production/StrictProductionAuthority.ts#createStrictProductionAuthorityReceiptV1` | direct | consumes fact, population, cluster, review, expression, attempt, admission, and cap primitives through one public contract |  |
| <a id="e-strict-authority--st-a5"></a>st-a5 | review决定受约束处置 | `src/service/production/StrictProductionAuthority.ts#createStrictProductionAuthorityReceiptV1` | direct | consumes fact, population, cluster, review, expression, attempt, admission, and cap primitives through one public contract |  |
| <a id="e-strict-authority--st-a6"></a>st-a6 | fixpoint之后核对准入资源 | `src/service/production/StrictProductionAuthority.ts#createStrictProductionAuthorityReceiptV1` | direct | consumes fact, population, cluster, review, expression, attempt, admission, and cap primitives through one public contract |  |
| <a id="e-strict-authority--st-a7"></a>st-a7 | 绑定已消费证据摘要 | `src/service/production/StrictProductionAuthority.ts#createStrictProductionAuthorityReceiptV1` | direct | consumes fact, population, cluster, review, expression, attempt, admission, and cap primitives through one public contract |  |

<a id="graph-strict-recovery"></a>

### 中断后先分清要恢复什么

图 ID：`strict-recovery` · R0 · 重开私有数据库、确认文件摘要和恢复公开入口各有自己的条件。已有内容与准备的字节冲突时，不能直接覆盖。

```mermaid
flowchart TD
accTitle: 中断后先分清要恢复什么
accDescr: 重开私有数据库、确认文件摘要和恢复公开入口各有自己的条件。已有内容与准备的字节冲突时，不能直接覆盖。
n0["sealed init receipt"]
n1["校验既有revision后打开DB"]
n2["完整WAL后的DB hash"]
n3["prepared canonical route"]
n4["比较当前route字节"]
n5["不存在：待宿主写入"]
n6["相同：rename已成功"]
n7["其他：冲突停止"]
n0 e0@-->|"恢复不创建、不迁移"| n1
n1 e1@-->|"FULL WAL后才能签DB字节hash"| n2
n3 e2@-->|"消费准备的精确字节"| n4
n4 e3@-->|"null分类为待写"| n5
n4 e4@-->|"bytes与hash同值"| n6
n4 e5@-->|"其余值均冲突"| n7
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
class n5 host
class n7 error
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-strict-recovery--st-r1"></a>st-r1 | 恢复不创建、不迁移 | `src/service/production/ProductionPersistenceContracts.ts#rehydratePrivateCorpusRevisionInternal` | indirect | rehydrates an initialized private revision through the public workspace API |  |
| <a id="e-strict-recovery--st-r2"></a>st-r2 | FULL WAL后才能签DB字节hash | `src/service/production/ProductionPersistenceContracts.ts#createPrivateCorpusRevisionCheckpointV1` | direct | refuses a checkpoint receipt while a reader prevents committed WAL pages from reaching the database file |  |
| <a id="e-strict-recovery--st-r3"></a>st-r3 | 消费准备的精确字节 | `src/service/production/ProductionPersistenceContracts.ts#classifyPublicKnowledgeRouteRecoveryV1` | direct | uses byte-exact public-route crash recovery; semantic equality is not enough |  |
| <a id="e-strict-recovery--st-r4"></a>st-r4 | null分类为待写 | `src/service/production/ProductionPersistenceContracts.ts#classifyPublicKnowledgeRouteRecoveryV1` | direct | uses byte-exact public-route crash recovery; semantic equality is not enough | [J04 · 形成Serving快照合同，公开route仍显式切换](../../journeys/j04.md#J04-S08) |
| <a id="e-strict-recovery--st-r5"></a>st-r5 | bytes与hash同值 | `src/service/production/ProductionPersistenceContracts.ts#classifyPublicKnowledgeRouteRecoveryV1` | direct | uses byte-exact public-route crash recovery; semantic equality is not enough | [J04 · 形成Serving快照合同，公开route仍显式切换](../../journeys/j04.md#J04-S08) |
| <a id="e-strict-recovery--st-r6"></a>st-r6 | 其余值均冲突 | `src/service/production/ProductionPersistenceContracts.ts#classifyPublicKnowledgeRouteRecoveryV1` | direct | uses byte-exact public-route crash recovery; semantic equality is not enough | [J04 · 形成Serving快照合同，公开route仍显式切换](../../journeys/j04.md#J04-S08) |

<a id="graph-strict-admission-persistence"></a>

### 两轮评审之间为什么还要查重？

图 ID：`strict-admission-persistence` · F1 · 第一轮评审确认候选，再与完整的已接受语料比较。第二轮结论要绑定同一候选和准入结果，写入前还要复核这条关系。

```mermaid
flowchart TD
accTitle: 两轮评审之间为什么还要查重？
accDescr: 第一轮评审确认候选，再与完整的已接受语料比较。第二轮结论要绑定同一候选和准入结果，写入前还要复核这条关系。
n0["Gateway.admitCandidate的G1门"]
n1["完整准入执行器"]
n2["完整accepted corpus检查"]
n3["Admission去重合并回执"]
n4["独立G2：六轴与重复决策"]
n5["确定ID与DB/file/journal预期"]
n6["Gateway授权与精确投影校验"]
n7["注入KnowledgeService.create"]
n8["inspection精确读回或恢复"]
n9["独立StrictPersistenceReceipt"]
n0 e0@-->|"G1与reviewed投影相符才执行"| n1
n1 e1@-->|"调用完整corpus加载"| n2
n2 e2@-->|"完整corpus进入receipt构造"| n3
n3 e3@-->|"G2输入绑定Admission和G1"| n4
n4 e4@-->|"持久入口重验G1/Admission/G2"| n6
n5 e5@-->|"prepared与reviewed链共同授权"| n6
n6 e6@-->|"journal授权且无既有行才create"| n7
n7 e7@-->|"写后必须重新inspection"| n8
n8 e8@-->|"外层另交实际ID/hash/lifecycle"| n9
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-strict-admission-persistence--st-p1"></a>st-p1 | G1与reviewed投影相符才执行 | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | indirect | admits against a complete accepted corpus without invoking any write path | [J04 · 候选通过G1后对完整accepted corpus做准入](../../journeys/j04.md#J04-S03) |
| <a id="e-strict-admission-persistence--st-p1-load"></a>st-p1-load | 调用完整corpus加载 | `src/service/knowledge/RecipeProductionGateway.ts#executeStrictCandidateAdmission` | indirect | admits against a complete accepted corpus without invoking any write path | [J04 · 候选通过G1后对完整accepted corpus做准入](../../journeys/j04.md#J04-S03) |
| <a id="e-strict-admission-persistence--st-p2"></a>st-p2 | 完整corpus进入receipt构造 | `src/service/knowledge/RecipeProductionGateway.ts#createStrictAdmissionReceiptFromAdvice` | indirect | rejects an incomplete or truncated accepted-corpus inspection | [J04 · 候选通过G1后对完整accepted corpus做准入](../../journeys/j04.md#J04-S03) |
| <a id="e-strict-admission-persistence--st-p3"></a>st-p3 | G2输入绑定Admission和G1 | `src/service/production/ProductionPersistenceContracts.ts#createStrictG2ReceiptV1` | none | 已核对createStrictG2ReceiptV1逐字段和producer/reviewer独立性门；现有选读case用预制G2，不能算该构造器独立性分支直接断言。 | [J04 · 独立G2与同一fingerprint链绑定](../../journeys/j04.md#J04-S04) |
| <a id="e-strict-admission-persistence--st-p4"></a>st-p4 | 持久入口重验G1/Admission/G2 | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | indirect | rejects a mismatched G1 → Admission → G2 chain before recovery inspection or write | [J04 · 独立G2与同一fingerprint链绑定](../../journeys/j04.md#J04-S04) |
| <a id="e-strict-admission-persistence--st-p5"></a>st-p5 | prepared与reviewed链共同授权 | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | indirect | rejects a mismatched G1 → Admission → G2 chain before recovery inspection or write | [J04 · 准备确定身份并写入或精确恢复](../../journeys/j04.md#J04-S05) |
| <a id="e-strict-admission-persistence--st-p6"></a>st-p6 | journal授权且无既有行才create | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | direct | authorizes the internal prepared ID, reads it back, and reports zero UUID allocation | [J04 · 准备确定身份并写入或精确恢复](../../journeys/j04.md#J04-S05) |
| <a id="e-strict-admission-persistence--st-p7"></a>st-p7 | 写后必须重新inspection | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | direct | authorizes the internal prepared ID, reads it back, and reports zero UUID allocation | [J04 · 准备确定身份并写入或精确恢复](../../journeys/j04.md#J04-S05) |
| <a id="e-strict-admission-persistence--st-p8"></a>st-p8 | 外层另交实际ID/hash/lifecycle | `src/service/production/ProductionPersistenceContracts.ts#createStrictPersistenceReceiptV1` | direct | separates authored fingerprint, persistence, refs, and production binding receipts | [J04 · 把真实读回结果绑定持久化与引用](../../journeys/j04.md#J04-S06) |

<a id="graph-strict-final-serving"></a>

### 怎样判断可以交付的集合完整？

图 ID：`strict-final-serving` · V0 · 先核对实际写入和来源引用，再核对每个候选的处置与最终可用集合。准备好清单后还要单独切换公开入口。

```mermaid
flowchart TD
accTitle: 怎样判断可以交付的集合完整？
accDescr: 先核对实际写入和来源引用，再核对每个候选的处置与最终可用集合。准备好清单后还要单独切换公开入口。
n0["StrictPersistenceReceipt"]
n1["非空且一致的三组ref"]
n2["run/plan/cell production binding"]
n3["完整required cells候选覆盖"]
n4["G4与final ready绑定"]
n5["serving manifest与validation hash"]
n6["consumer-neutral canonical route"]
n0 e0@-->|"绑定persistence回执与recipeId"| n1
n1 e1@-->|"refs与persistence同链后绑定plan/cell"| n2
n2 e2@-->|"外层聚合binding hashes；Core规范集合"| n3
n3 e3@-->|"核对candidate与final cell宇宙"| n4
n4 e4@-->|"宿主提供final coverage与validation hash"| n5
n5 e5@-->|"宿主提供manifestHash与lineage"| n6
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-strict-final-serving--st-c1"></a>st-c1 | 绑定persistence回执与recipeId | `src/service/production/ProductionPersistenceContracts.ts#createRefReconciliationReceiptV1` | direct | separates authored fingerprint, persistence, refs, and production binding receipts | [J04 · 把真实读回结果绑定持久化与引用](../../journeys/j04.md#J04-S06) |
| <a id="e-strict-final-serving--st-c2"></a>st-c2 | refs与persistence同链后绑定plan/cell | `src/service/production/ProductionPersistenceContracts.ts#createRecipeProductionBindingV1` | direct | separates authored fingerprint, persistence, refs, and production binding receipts | [J04 · 把真实读回结果绑定持久化与引用](../../journeys/j04.md#J04-S06) |
| <a id="e-strict-final-serving--st-c3"></a>st-c3 | 外层聚合binding hashes；Core规范集合 | `src/service/production/ProductionPersistenceContracts.ts#normalizeCandidateCoverageCells` | none | Core在此规范hash集合及数量，未自动查询生产binding或磁盘；外层真实聚合由consumer证据支撑，候选fixture测试不能证明全部生产binding来源。 | [J04 · 完整候选覆盖与最终ready集合分别闭合](../../journeys/j04.md#J04-S07) |
| <a id="e-strict-final-serving--st-c4"></a>st-c4 | 核对candidate与final cell宇宙 | `src/service/production/ProductionPersistenceContracts.ts#createFinalCoverageBindingReceiptV1` | direct | separates candidate coverage from final serving binding and rejects unknown cells | [J04 · 完整候选覆盖与最终ready集合分别闭合](../../journeys/j04.md#J04-S07) |
| <a id="e-strict-final-serving--st-c5"></a>st-c5 | 宿主提供final coverage与validation hash | `src/service/production/ProductionPersistenceContracts.ts#createServingSnapshotManifestV1` | direct | binds tool-neutral serving validation into the serving manifest | [J04 · 形成Serving快照合同，公开route仍显式切换](../../journeys/j04.md#J04-S08) |
| <a id="e-strict-final-serving--st-c6"></a>st-c6 | 宿主提供manifestHash与lineage | `src/service/production/ProductionPersistenceContracts.ts#preparePublicKnowledgeRouteV1` | none | 该Core函数仅消费manifest hash并准备canonical bytes；真实manifest到route接线由Main consumer确认，byte-exact recovery测试不证明完整finalization运行。 | [J04 · 形成Serving快照合同，公开route仍显式切换](../../journeys/j04.md#J04-S08) |

<a id="graph-strict-durable-review"></a>

### 换一个进程怎样复核评审？

图 ID：`strict-durable-review` · F1 · 消费方按预先批准的验证策略检查签名与原请求。能验证身份不代表机器已经证明判断内容正确。

```mermaid
flowchart TD
accTitle: 换一个进程怎样复核评审？
accDescr: 消费方按预先批准的验证策略检查签名与原请求。能验证身份不代表机器已经证明判断内容正确。
n0["V5 durable gateway"]
n1["注入evidenceStore.load"]
n2["V4完整证据request/prompt"]
n3["V4 host gateway执行"]
n4["Ed25519 durable attestation"]
n5["消费端Core合同"]
n6["验证预批准policy/签名/load集合"]
n7["KnowledgeDispositionReview"]
n0 e0@-->|"按请求实际加载证据"| n1
n0 e1@-->|"完整authorities构造固定request"| n2
n2 e2@-->|"request传入host execute"| n3
n3 e3@-->|"成功execution与load receipts签名"| n4
n4 e4@-->|"调用方显式传serialized attestation"| n5
n5 e5@-->|"先以expected policy验签"| n6
n5 e6@-->|"完整请求相同才产review"| n7
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
class n1 host
class n5 host
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-strict-durable-review--sdr-1"></a>sdr-1 | 按请求实际加载证据 | `src/service/production/DurableSemanticDispositionReviewAuthority.ts#createAgentSemanticDispositionReviewDurableGatewayV5` | indirect | binds one physical evidence root across the complete canonical harvest-group set | [J04 · 读取真实证据并执行独立语义评审](../../journeys/j04.md#J04-S01) |
| <a id="e-strict-durable-review--sdr-2"></a>sdr-2 | 完整authorities构造固定request | `src/service/production/DurableSemanticDispositionReviewAuthority.ts#createAgentSemanticDispositionReviewDurableGatewayV5` | indirect | binds one physical evidence root across the complete canonical harvest-group set | [J04 · 读取真实证据并执行独立语义评审](../../journeys/j04.md#J04-S01) |
| <a id="e-strict-durable-review--sdr-3"></a>sdr-3 | request传入host execute | `src/service/production/DurableSemanticDispositionReviewAuthority.ts#createAgentSemanticDispositionReviewDurableGatewayV5` | indirect | binds one physical evidence root across the complete canonical harvest-group set | [J04 · 读取真实证据并执行独立语义评审](../../journeys/j04.md#J04-S01) |
| <a id="e-strict-durable-review--sdr-4"></a>sdr-4 | 成功execution与load receipts签名 | `src/service/production/DurableSemanticDispositionReviewAuthority.ts#createAgentSemanticDispositionReviewDurableGatewayV5` | indirect | binds one physical evidence root across the complete canonical harvest-group set | [J04 · 读取真实证据并执行独立语义评审](../../journeys/j04.md#J04-S01) |
| <a id="e-strict-durable-review--sdr-5"></a>sdr-5 | 调用方显式传serialized attestation | `src/service/production/DurableSemanticDispositionReviewAuthority.ts#consumeMainSemanticDispositionReviewDurableAttestationV5` | direct | rehydrates and verifies a serialized Agent attestation without producer module state | [J04 · 消费端验证同一预期请求并形成处置review](../../journeys/j04.md#J04-S02) |
| <a id="e-strict-durable-review--sdr-6"></a>sdr-6 | 先以expected policy验签 | `src/service/production/DurableSemanticDispositionReviewAuthority.ts#consumeMainSemanticDispositionReviewDurableAttestationV5` | direct | rehydrates and verifies a serialized Agent attestation without producer module state | [J04 · 消费端验证同一预期请求并形成处置review](../../journeys/j04.md#J04-S02) |
| <a id="e-strict-durable-review--sdr-7"></a>sdr-7 | 完整请求相同才产review | `src/service/production/DurableSemanticDispositionReviewAuthority.ts#consumeMainSemanticDispositionReviewDurableAttestationV5` | direct | rehydrates and verifies a serialized Agent attestation without producer module state | [J04 · 消费端验证同一预期请求并形成处置review](../../journeys/j04.md#J04-S02) |

<a id="graph-strict-population-cluster-formation"></a>

### 只有成功样本够吗？

图 ID：`strict-population-cluster-formation` · V0 · 整理观察时要解释每条记录的去向。遗漏、截断或错误会影响完整性，不能只汇总支持结论的样本。

```mermaid
flowchart TD
accTitle: 只有成功样本够吗？
accDescr: 整理观察时要解释每条记录的去向。遗漏、截断或错误会影响完整性，不能只汇总支持结论的样本。
n0["观察与真实 execution receipts"]
n1["IDs和处置守恒"]
n2["receipt完整性与fact集合"]
n3["population complete / unknown"]
n4["调用者提供机制与成员"]
n5["全部成员 fact 与语义机制"]
n6["每条观察唯一 disposition"]
n7["clusterSetHash 与 lineage"]
n0 e0@-->|"规范expected与实际处置集合"| n1
n0 e1@-->|"真实执行决定完整资格"| n2
n2 e2@-->|"同时满足无遗漏/截断/error才complete"| n3
n3 e3@-->|"外层将population显式作为参数"| n4
n4 e4@-->|"逐簇规范机制/成员证据"| n5
n5 e5@-->|"每个accepted观察产生一条处置"| n6
n6 e6@-->|"绑定population与所有cluster/disposition"| n7
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
class n4 host
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-strict-population-cluster-formation--poc-1"></a>poc-1 | 规范expected与实际处置集合 | `src/service/production/StrictAnalysisContracts.ts#canonicalizeObservationPopulationV1` | direct | keeps a complete population denominator and allows Analyst-owned cross-subject mechanisms | [J03 · 把观察与所有处置归入population](../../journeys/j03.md#J03-S05) |
| <a id="e-strict-population-cluster-formation--poc-2"></a>poc-2 | 真实执行决定完整资格 | `src/service/production/StrictAnalysisContracts.ts#canonicalizeObservationPopulationV1` | direct | fails caller-declared completion closed and conserves every disposition with execution lineage | [J03 · 把观察与所有处置归入population](../../journeys/j03.md#J03-S05) |
| <a id="e-strict-population-cluster-formation--poc-3"></a>poc-3 | 同时满足无遗漏/截断/error才complete | `src/service/production/StrictAnalysisContracts.ts#canonicalizeObservationPopulationV1` | direct | fails caller-declared completion closed and conserves every disposition with execution lineage | [J03 · 把观察与所有处置归入population](../../journeys/j03.md#J03-S05) |
| <a id="e-strict-population-cluster-formation--poc-4"></a>poc-4 | 外层将population显式作为参数 | `src/service/production/StrictAnalysisContracts.ts#canonicalizeKnowledgeClustersV1` | direct | canonicalizes one-to-many cluster membership while giving every observation one disposition | [J03 · 提交机制分簇并保存每条观察的去向](../../journeys/j03.md#J03-S06) |
| <a id="e-strict-population-cluster-formation--poc-5"></a>poc-5 | 逐簇规范机制/成员证据 | `src/service/production/StrictAnalysisContracts.ts#canonicalizeKnowledgeClustersV1` | direct | canonicalizes one-to-many cluster membership while giving every observation one disposition | [J03 · 提交机制分簇并保存每条观察的去向](../../journeys/j03.md#J03-S06) |
| <a id="e-strict-population-cluster-formation--poc-6"></a>poc-6 | 每个accepted观察产生一条处置 | `src/service/production/StrictAnalysisContracts.ts#canonicalizeKnowledgeClustersV1` | direct | canonicalizes one-to-many cluster membership while giving every observation one disposition | [J03 · 提交机制分簇并保存每条观察的去向](../../journeys/j03.md#J03-S06) |
| <a id="e-strict-population-cluster-formation--poc-7"></a>poc-7 | 绑定population与所有cluster/disposition | `src/service/production/StrictAnalysisContracts.ts#canonicalizeKnowledgeClustersV1` | direct | canonicalizes one-to-many cluster membership while giving every observation one disposition | [J03 · 提交机制分簇并保存每条观察的去向](../../journeys/j03.md#J03-S06) |

<a id="graph-strict-induction-falsification-formation"></a>

### 没有找到反例，还是没有查完？

图 ID：`strict-induction-falsification-formation` · V0 · 先检查必须执行的查询是否齐全。缺少材料时结论保持未知，只有收齐证据才能判断假设是否经受住反证。

```mermaid
flowchart TD
accTitle: 没有找到反例，还是没有查完？
accDescr: 先检查必须执行的查询是否齐全。缺少材料时结论保持未知，只有收齐证据才能判断假设是否经受住反证。
n0["population/cluster 身份与观察"]
n1["recurring≥2 / singleton=1"]
n2["独立、精确提案review"]
n3["调用者假设或受审零假设"]
n4["登记的counterquery与真实执行"]
n5["review/执行/提案绑定校验"]
n6["完整性与反例判定"]
n7["unknown：仍有未完成项"]
n8["完整范围：refuted / survived"]
n9["not-required：经review且无登记"]
n0 e0@-->|"先规范观察并核对mode"| n1
n1 e1@-->|"grounded hypotheses进入回执"| n3
n2 e2@-->|"空假设需要完整pass review"| n3
n3 e3@-->|"外层选择hypothesisId并显式提交"| n5
n4 e4@-->|"登记/执行/反例fact必须同链"| n5
n2 e5@-->|"同fixpoint与精确提案的pass review"| n5
n5 e6@-->|"经复核not-required专门分支"| n9
n5 e7@-->|"required集合非空后判断完整性"| n6
n6 e8@-->|"缺项优先返回unknown"| n7
n6 e9@-->|"全部完整后再看反例"| n8
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
class n2 host
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-strict-induction-falsification-formation--ifc-1"></a>ifc-1 | 先规范观察并核对mode | `src/service/production/StrictAnalysisContracts.ts#createInductionReceiptV1` | direct | supports singleton and recurring induction while rejecting string-certified zero | [J03 · 按真实证据形成归纳回执](../../journeys/j03.md#J03-S07) |
| <a id="e-strict-induction-falsification-formation--ifc-2"></a>ifc-2 | grounded hypotheses进入回执 | `src/service/production/StrictAnalysisContracts.ts#createInductionReceiptV1` | direct | supports singleton and recurring induction while rejecting string-certified zero | [J03 · 按真实证据形成归纳回执](../../journeys/j03.md#J03-S07) |
| <a id="e-strict-induction-falsification-formation--ifc-3"></a>ifc-3 | 空假设需要完整pass review | `src/service/production/StrictAnalysisContracts.ts#createInductionReceiptV1` | direct | supports singleton and recurring induction while rejecting string-certified zero | [J03 · 按真实证据形成归纳回执](../../journeys/j03.md#J03-S07) |
| <a id="e-strict-induction-falsification-formation--ifc-4"></a>ifc-4 | 外层选择hypothesisId并显式提交 | `src/service/production/StrictAnalysisContracts.ts#createFalsificationReceiptV1` | none | 两个公开构造器之间没有自动调用；此边只声明 hypothesisId 输入关系，整体真实性由后续 authority 组合重验，不能以单一case推断外层编排。 | [J03 · 执行材料齐备后才判定反证结果](../../journeys/j03.md#J03-S08) |
| <a id="e-strict-induction-falsification-formation--ifc-5"></a>ifc-5 | 登记/执行/反例fact必须同链 | `src/service/production/StrictAnalysisContracts.ts#createFalsificationReceiptV1` | direct | never lets an enrolled but empty counterquery execution survive falsification | [J03 · 执行材料齐备后才判定反证结果](../../journeys/j03.md#J03-S08) |
| <a id="e-strict-induction-falsification-formation--ifc-6"></a>ifc-6 | 同fixpoint与精确提案的pass review | `src/service/production/StrictAnalysisContracts.ts#createFalsificationReceiptV1` | direct | never lets an enrolled but empty counterquery execution survive falsification | [J03 · 执行材料齐备后才判定反证结果](../../journeys/j03.md#J03-S08) |
| <a id="e-strict-induction-falsification-formation--ifc-7"></a>ifc-7 | 经复核not-required专门分支 | `src/service/production/StrictAnalysisContracts.ts#createFalsificationReceiptV1` | none | 该源码分支要求登记/执行为空且review ID一致；本次选读case没有独立运行not-required分支。 | [J03 · 执行材料齐备后才判定反证结果](../../journeys/j03.md#J03-S08) |
| <a id="e-strict-induction-falsification-formation--ifc-8"></a>ifc-8 | required集合非空后判断完整性 | `src/service/production/StrictAnalysisContracts.ts#createFalsificationReceiptV1` | direct | never lets an enrolled but empty counterquery execution survive falsification | [J03 · 执行材料齐备后才判定反证结果](../../journeys/j03.md#J03-S08) |
| <a id="e-strict-induction-falsification-formation--ifc-9"></a>ifc-9 | 缺项优先返回unknown | `src/service/production/StrictAnalysisContracts.ts#decideFalsificationVerdict` | indirect | never lets an enrolled but empty counterquery execution survive falsification | [J03 · 执行材料齐备后才判定反证结果](../../journeys/j03.md#J03-S08) |
| <a id="e-strict-induction-falsification-formation--ifc-10"></a>ifc-10 | 全部完整后再看反例 | `src/service/production/StrictAnalysisContracts.ts#decideFalsificationVerdict` | indirect | never lets an enrolled but empty counterquery execution survive falsification | [J03 · 执行材料齐备后才判定反证结果](../../journeys/j03.md#J03-S08) |

<a id="graph-strict-prepared-replay"></a>

### 重复提交会不会多写一条？

图 ID：`strict-prepared-replay` · R0 · 先验证授权再检查固定身份。完全匹配就复用，确认缺失才创建，内容冲突则停止。新建后还要读回。

```mermaid
flowchart TD
accTitle: 重复提交会不会多写一条？
accDescr: 先验证授权再检查固定身份。完全匹配就复用，确认缺失才创建，内容冲突则停止。新建后还要读回。
n0["同一次提交"]
n1["核对内容和权限"]
n2["请求授权"]
n3["检查目标记录"]
n4["复用已有记录"]
n5["按原编号创建"]
n6["再次读取"]
n7["确认创建"]
n8["中止本次操作"]
n9["核对实际结果"]
n0 e0@-->|"写入前"| n1
n1 e1@-->|"内容与身份一致"| n2
n2 e2@-->|"授权通过"| n3
n3 e3@-->|"已有记录完全吻合"| n4
n3 e4@-->|"确认不存在"| n5
n5 e5@-->|"创建返回"| n6
n6 e6@-->|"读回一致"| n7
n1 e7@-->|"内容或权限不符"| n8
n2 e8@-->|"拒绝授权"| n8
n3 e9@-->|"记录冲突"| n8
n5 e10@-->|"写入后仍可能报错"| n8
n8 e11@-->|"保留原身份"| n9
n9 e12@-->|"显式重试"| n0
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
class n9 host
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-strict-prepared-replay--pr-1"></a>pr-1 | 写入前 | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | direct | rejects a mismatched G1 → Admission → G2 chain before recovery inspection or write | [J04 · 准备确定身份并写入或精确恢复](../../journeys/j04.md#J04-S05) |
| <a id="e-strict-prepared-replay--pr-2"></a>pr-2 | 内容与身份一致 | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | direct | authorizes the internal prepared ID, reads it back, and reports zero UUID allocation | [J04 · 准备确定身份并写入或精确恢复](../../journeys/j04.md#J04-S05) |
| <a id="e-strict-prepared-replay--pr-3"></a>pr-3 | 授权通过 | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | direct | recovers an exact persist-before-consumed row without creating a duplicate | [J04 · 准备确定身份并写入或精确恢复](../../journeys/j04.md#J04-S05) |
| <a id="e-strict-prepared-replay--pr-4"></a>pr-4 | 已有记录完全吻合 | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | direct | recovers an exact persist-before-consumed row without creating a duplicate | [J04 · 准备确定身份并写入或精确恢复](../../journeys/j04.md#J04-S05) |
| <a id="e-strict-prepared-replay--pr-5"></a>pr-5 | 确认不存在 | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | direct | authorizes the internal prepared ID, reads it back, and reports zero UUID allocation | [J04 · 准备确定身份并写入或精确恢复](../../journeys/j04.md#J04-S05) |
| <a id="e-strict-prepared-replay--pr-6"></a>pr-6 | 创建返回 | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | direct | authorizes the internal prepared ID, reads it back, and reports zero UUID allocation | [J04 · 准备确定身份并写入或精确恢复](../../journeys/j04.md#J04-S05) |
| <a id="e-strict-prepared-replay--pr-7"></a>pr-7 | 读回一致 | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | direct | authorizes the internal prepared ID, reads it back, and reports zero UUID allocation | [J04 · 准备确定身份并写入或精确恢复](../../journeys/j04.md#J04-S05) |
| <a id="e-strict-prepared-replay--pr-8"></a>pr-8 | 内容或权限不符 | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | direct | rejects an item changed after G1 review before journal authorization or write | [J04 · 准备确定身份并写入或精确恢复](../../journeys/j04.md#J04-S05) |
| <a id="e-strict-prepared-replay--pr-9"></a>pr-9 | 拒绝授权 | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | direct | fails closed for unauthorized or mismatched revision readback | [J04 · 准备确定身份并写入或精确恢复](../../journeys/j04.md#J04-S05) |
| <a id="e-strict-prepared-replay--pr-10"></a>pr-10 | 记录冲突 | `src/service/knowledge/RecipeProductionGateway.ts#assertPreparedRecipeInspection` | indirect | fails closed for unauthorized or mismatched revision readback | [J04 · 准备确定身份并写入或精确恢复](../../journeys/j04.md#J04-S05) |
| <a id="e-strict-prepared-replay--pr-11"></a>pr-11 | 写入后仍可能报错 | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | direct | replays a persist-before-journal-consumed crash without a second Recipe | [J04 · 准备确定身份并写入或精确恢复](../../journeys/j04.md#J04-S05) |
| <a id="e-strict-prepared-replay--pr-12"></a>pr-12 | 保留原身份 | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | direct | replays a persist-before-journal-consumed crash without a second Recipe | [J04 · 准备确定身份并写入或精确恢复](../../journeys/j04.md#J04-S05) |
| <a id="e-strict-prepared-replay--pr-13"></a>pr-13 | 显式重试 | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | direct | replays a persist-before-journal-consumed crash without a second Recipe | [J04 · 准备确定身份并写入或精确恢复](../../journeys/j04.md#J04-S05) |

<a id="graph-strict-wal-checkpoint"></a>

### 数据库已提交，为何仍不能签发摘要？

图 ID：`strict-wal-checkpoint` · R0 · 写入可能还在预写日志里。只有完成检查点并核实主文件，摘要才对应要交付的数据库字节。

```mermaid
flowchart TD
accTitle: 数据库已提交，为何仍不能签发摘要？
accDescr: 写入可能还在预写日志里。只有完成检查点并核实主文件，摘要才对应要交付的数据库字节。
n0["同handle / runtime / context"]
n1["同步FULL checkpoint"]
n2["busy或页未完整追赶"]
n3["stderr诊断 / 不签receipt"]
n4["调用方释放自己reader"]
n5["integrity / FK检查"]
n6["读取当次主DB hash"]
n7["绑定context并签receipt"]
n8["独立validator / 磁盘对照"]
n0 e0@-->|"身份重验后FULL"| n1
n1 e1@-->|"busy或log不等于checkpointed"| n2
n2 e2@-->|"拒绝不回滚已提交数据"| n3
n3 e3@-->|"明确指示由owner释放事务"| n4
n4 e4@-->|"调用者显式同context重试"| n0
n1 e5@-->|"完整追赶后校验DB"| n5
n5 e6@-->|"FK检查后读主文件"| n6
n6 e7@-->|"绑定context与initReceipt"| n7
n7 e8@-->|"调用者独立重验 / 比较磁盘"| n8
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
class n4 host
class n8 host
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-strict-wal-checkpoint--wc-1"></a>wc-1 | 身份重验后FULL | `src/service/production/ProductionPersistenceContracts.ts#createPrivateCorpusRevisionCheckpointV1` | direct | rejects an old revision receipt and checkpoint under a new current context | [J04 · 形成Serving快照合同，公开route仍显式切换](../../journeys/j04.md#J04-S08) |
| <a id="e-strict-wal-checkpoint--wc-2"></a>wc-2 | busy或log不等于checkpointed | `src/service/production/ProductionPersistenceContracts.ts#createPrivateCorpusRevisionCheckpointV1` | direct | refuses a checkpoint receipt while a reader prevents committed WAL pages from reaching the database file | [J04 · 形成Serving快照合同，公开route仍显式切换](../../journeys/j04.md#J04-S08) |
| <a id="e-strict-wal-checkpoint--wc-3"></a>wc-3 | 拒绝不回滚已提交数据 | `src/service/production/ProductionPersistenceContracts.ts#createPrivateCorpusRevisionCheckpointV1` | direct | WAL reader blocking ends only after explicit release and checkpoint retry | [J04 · 形成Serving快照合同，公开route仍显式切换](../../journeys/j04.md#J04-S08) |
| <a id="e-strict-wal-checkpoint--wc-4"></a>wc-4 | 明确指示由owner释放事务 | `src/service/production/ProductionPersistenceContracts.ts#createPrivateCorpusRevisionCheckpointV1` | direct | refuses a checkpoint receipt while a reader prevents committed WAL pages from reaching the database file | [J04 · 形成Serving快照合同，公开route仍显式切换](../../journeys/j04.md#J04-S08) |
| <a id="e-strict-wal-checkpoint--wc-5"></a>wc-5 | 调用者显式同context重试 | `src/service/production/ProductionPersistenceContracts.ts#createPrivateCorpusRevisionCheckpointV1` | direct | WAL reader blocking ends only after explicit release and checkpoint retry | [J04 · 形成Serving快照合同，公开route仍显式切换](../../journeys/j04.md#J04-S08) |
| <a id="e-strict-wal-checkpoint--wc-6"></a>wc-6 | 完整追赶后校验DB | `src/service/production/ProductionPersistenceContracts.ts#createPrivateCorpusRevisionCheckpointV1` | direct | refuses a checkpoint receipt while a reader prevents committed WAL pages from reaching the database file | [J04 · 形成Serving快照合同，公开route仍显式切换](../../journeys/j04.md#J04-S08) |
| <a id="e-strict-wal-checkpoint--wc-7"></a>wc-7 | FK检查后读主文件 | `src/service/production/ProductionPersistenceContracts.ts#createPrivateCorpusRevisionCheckpointV1` | direct | WAL reader blocking ends only after explicit release and checkpoint retry | [J04 · 形成Serving快照合同，公开route仍显式切换](../../journeys/j04.md#J04-S08) |
| <a id="e-strict-wal-checkpoint--wc-8"></a>wc-8 | 绑定context与initReceipt | `src/service/production/ProductionPersistenceContracts.ts#createPrivateCorpusRevisionCheckpointV1` | direct | WAL reader blocking ends only after explicit release and checkpoint retry | [J04 · 形成Serving快照合同，公开route仍显式切换](../../journeys/j04.md#J04-S08) |
| <a id="e-strict-wal-checkpoint--wc-9"></a>wc-9 | 调用者独立重验 / 比较磁盘 | `src/service/production/ProductionPersistenceContracts.ts#validatePrivateCorpusRevisionCheckpointV1` | direct | refuses a checkpoint receipt while a reader prevents committed WAL pages from reaching the database file | [J04 · 形成Serving快照合同，公开route仍显式切换](../../journeys/j04.md#J04-S08) |

<a id="graph-dependencies-15"></a>

### 文件依赖精选 · 静态关系

图 ID：`dependencies-15` · F0 · 显式选择集内的实际导入；类型边不代表运行调用，动态未知保留在全量索引。

**严格生产如何从事实走到写入授权？**

从 StrictProductionAuthority 追到事实执行、语义复核和持久化合同。写入网关消费授权，最终可服务状态还要另行核验。

事实执行按计划产生证据，复核检查请求身份。持久化用已准备的身份检查目标记录，已有内容完全吻合时可复用，冲突时停止。

返回错误前写入可能已经生效。保留原身份并重读目标，按原请求显式重试。持久化回执本身无法证明宿主已经安装并切换。

[st-a1](#e-strict-authority--st-a1) · [pr-4](#e-strict-prepared-replay--pr-4) · [pr-11](#e-strict-prepared-replay--pr-11) · [pr-13](#e-strict-prepared-replay--pr-13) · [st-c1](#e-strict-final-serving--st-c1)

```mermaid
flowchart TD
accTitle: 文件依赖精选 · 静态关系
accDescr: 显式选择集内的实际导入；类型边不代表运行调用，动态未知保留在全量索引。
n0["production/StrictProductionAuthority.ts"]
n1["production/StrictFactExecution.ts"]
n2["production/ProductionPersistenceContracts.ts"]
n3["production/StrictAnalysisContracts.ts"]
n4["production/DurableSemanticDispositionReviewAuthority.ts"]
n5["production/SemanticDispositionReviewExecution.ts"]
n6["intent/coldStartProductionPlan.ts"]
n7["production/PrivateCorpusRevisionResolver.ts"]
n8["knowledge/RecipeProductionGateway.ts"]
n8 e0@-->|"混合导入"| n2
n4 e1@-->|"类型导入"| n2
n4 e2@-->|"混合导入"| n5
n4 e3@-->|"混合导入"| n3
n2 e4@-->|"值导入"| n7
n5 e5@-->|"混合导入"| n2
n5 e6@-->|"混合导入"| n3
n5 e7@-->|"混合导入"| n1
n3 e8@-->|"混合导入"| n6
n1 e9@-->|"混合导入"| n6
n1 e10@-->|"混合导入"| n3
n0 e11@-->|"类型导入"| n6
n0 e12@-->|"混合导入"| n4
n0 e13@-->|"混合导入"| n2
n0 e14@-->|"类型导入"| n5
n0 e15@-->|"混合导入"| n3
n0 e16@-->|"混合导入"| n1
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
class n0 store
class n1 store
class n2 store
class n3 store
class n4 store
class n5 store
class n6 store
class n7 store
class n8 store
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-dependencies-15--dep-15-0"></a>dep-15-0 | 混合导入 | `src/service/knowledge/RecipeProductionGateway.ts:36 → src/service/production/ProductionPersistenceContracts.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-15--dep-15-1"></a>dep-15-1 | 类型导入 | `src/service/production/DurableSemanticDispositionReviewAuthority.ts:8 → src/service/production/ProductionPersistenceContracts.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-15--dep-15-2"></a>dep-15-2 | 混合导入 | `src/service/production/DurableSemanticDispositionReviewAuthority.ts:9 → src/service/production/SemanticDispositionReviewExecution.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-15--dep-15-3"></a>dep-15-3 | 混合导入 | `src/service/production/DurableSemanticDispositionReviewAuthority.ts:43 → src/service/production/StrictAnalysisContracts.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-15--dep-15-4"></a>dep-15-4 | 值导入 | `src/service/production/ProductionPersistenceContracts.ts:20 → src/service/production/PrivateCorpusRevisionResolver.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-15--dep-15-5"></a>dep-15-5 | 混合导入 | `src/service/production/SemanticDispositionReviewExecution.ts:8 → src/service/production/ProductionPersistenceContracts.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-15--dep-15-6"></a>dep-15-6 | 混合导入 | `src/service/production/SemanticDispositionReviewExecution.ts:17 → src/service/production/StrictAnalysisContracts.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-15--dep-15-7"></a>dep-15-7 | 混合导入 | `src/service/production/SemanticDispositionReviewExecution.ts:30 → src/service/production/StrictFactExecution.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-15--dep-15-8"></a>dep-15-8 | 混合导入 | `src/service/production/StrictAnalysisContracts.ts:7 → src/service/plan/intent/coldStartProductionPlan.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-15--dep-15-9"></a>dep-15-9 | 混合导入 | `src/service/production/StrictFactExecution.ts:23 → src/service/plan/intent/coldStartProductionPlan.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-15--dep-15-10"></a>dep-15-10 | 混合导入 | `src/service/production/StrictFactExecution.ts:40 → src/service/production/StrictAnalysisContracts.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-15--dep-15-11"></a>dep-15-11 | 类型导入 | `src/service/production/StrictProductionAuthority.ts:2 → src/service/plan/intent/coldStartProductionPlan.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-15--dep-15-12"></a>dep-15-12 | 混合导入 | `src/service/production/StrictProductionAuthority.ts:3 → src/service/production/DurableSemanticDispositionReviewAuthority.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-15--dep-15-13"></a>dep-15-13 | 混合导入 | `src/service/production/StrictProductionAuthority.ts:13 → src/service/production/ProductionPersistenceContracts.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-15--dep-15-14"></a>dep-15-14 | 类型导入 | `src/service/production/StrictProductionAuthority.ts:27 → src/service/production/SemanticDispositionReviewExecution.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-15--dep-15-15"></a>dep-15-15 | 混合导入 | `src/service/production/StrictProductionAuthority.ts:32 → src/service/production/StrictAnalysisContracts.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-15--dep-15-16"></a>dep-15-16 | 混合导入 | `src/service/production/StrictProductionAuthority.ts:62 → src/service/production/StrictFactExecution.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |

## 失败后的状态与恢复责任

先检查已落盘状态，再决定恢复。自动动作只描述代码已执行的分支；显式恢复不能据提示文字推断为自动调用。

<a id="f-stf-evidence-load" class="stable-anchor"></a>
<a id="stf-evidence-load--evidencestore-loadoperationid为空同次重复或证据idsessionsemanticroleharvest集合与请求不一致" class="stable-anchor"></a>

### stf-evidence-load · evidenceStore loadOperationId为空/同次重复，或证据ID/session/semanticRole/harvest集合与请求不一致

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 已发生的证据读取可有外部副作用；当前执行未得到可签的完整evidenceAuthorities |
| Core自动做什么 | V5 gateway在host执行/签名前拒绝相应load/evidence-set错误 |
| 谁显式恢复 | evidence store owner纠正加载与binding后以可核验输入重新执行；不要重写错receipt的hash伪装修复 |
| 必须停止的条件 | 证据根和完整执行receipt集合不相符时不调用成功评审链 |
| 源码定位 | `src/service/production/DurableSemanticDispositionReviewAuthority.ts#createAgentSemanticDispositionReviewDurableGatewayV5` |

```ts
fail('SEMANTIC_DISPOSITION_REVIEW_EVIDENCE_LOAD_MISMATCH');
```

关联：[V5 durable gateway：实际取证与签名](README.md#m-M15-04) · [换一个进程怎样复核评审？](README.md#graph-strict-durable-review) · 包入口 [@alembic/core/host-agent-workflows](../../data/public-api.json)

返回业务旅程：[评审通过后，还要做什么才能发布？ · 读取真实证据并执行独立语义评审](../../journeys/j04.md#J04-S01)

断言关系：**none**。已有tamper case重验已生成receipt；本轮未找到直接注入load ID/session错位并断言gateway失败的case，不把验签测试冒作读取producer测试。

<a id="f-stf-host-output-independence" class="stable-anchor"></a>
<a id="stf-host-output-independence--host非success包含tool调用输出非合法精确decision-json或reviewer与producer的runinvocationoutput身份重合" class="stable-anchor"></a>

### stf-host-output-independence · host非success、包含tool调用、输出非合法精确decision JSON，或reviewer与Producer的run/invocation/output身份重合

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | host已被invoke；不产生被接受execution，不签durable attestation |
| Core自动做什么 | buildSemanticDispositionReviewExecutionV4拒绝；不修补模型JSON，不把同Producer结果改名评审 |
| 谁显式恢复 | 宿主owner使用已装载独立reviewer与正确固定prompt重新执行；保留原失败执行证据 |
| 必须停止的条件 | 结果内容和独立性不满足时不得生成pass disposition |
| 源码定位 | `src/service/production/SemanticDispositionReviewExecution.ts#buildSemanticDispositionReviewExecutionV4` |

```ts
fail('KNOWLEDGE_DISPOSITION_REVIEW_NOT_INDEPENDENT');
```

关联：[V4 host execution：真实adapter调用与独立性](README.md#m-M15-03) · [换一个进程怎样复核评审？](README.md#graph-strict-durable-review)

返回业务旅程：[评审通过后，还要做什么才能发布？ · 读取真实证据并执行独立语义评审](../../journeys/j04.md#J04-S01)

断言关系：**none**。本轮逐行核对V4真实host结果门；原primitive自审测试不等于V4 adapter的全部错误分支。

<a id="f-stf-host-execution-reused" class="stable-anchor"></a>
<a id="stf-host-execution-reused--同一gateway返回已经接受过的execution-hashevaluatorruninvocation坐标或output-hash" class="stable-anchor"></a>

### stf-host-execution-reused · 同一gateway返回已经接受过的execution hash、evaluatorRun/invocation坐标或output hash

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 原执行仍在进程内Set；第二次证据load/host invoke可能已经发生 |
| Core自动做什么 | await invoke并构造execution后拒绝重复；不会签第二个成功attestation |
| 谁显式恢复 | 宿主按已有执行记录处理重放，确需新评审必须新独立真实调用；不能用伪造invocation消重 |
| 必须停止的条件 | 重复返回值不能作为新的review权威 |
| 源码定位 | `src/service/production/SemanticDispositionReviewExecution.ts#executeAgentSemanticDispositionReviewV4` |

```ts
fail('SEMANTIC_DISPOSITION_REVIEW_HOST_EXECUTION_REUSED');
```

关联：[V4 host execution：真实adapter调用与独立性](README.md#m-M15-03) · [换一个进程怎样复核评审？](README.md#graph-strict-durable-review)

返回业务旅程：[评审通过后，还要做什么才能发布？ · 读取真实证据并执行独立语义评审](../../journeys/j04.md#J04-S01)

断言关系：**indirect**。`test/SharedHarvestSemanticEvidenceAuthority.test.ts` · `binds one physical evidence root across the complete canonical harvest-group set`

同gateway再次收到相同host execution坐标/output时拒绝复用。（failure）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(gateway.execute(semanticRequest)).rejects.toThrow(
      'SEMANTIC_DISPOSITION_REVIEW_HOST_EXECUTION_REUSED'
    )
```

<a id="f-stf-durable-tamper" class="stable-anchor"></a>
<a id="stf-durable-tamper--serialized-attestation的grouprootrequestload-receipthash或signature被改或expected-trust-policy不符" class="stable-anchor"></a>

### stf-durable-tamper · serialized attestation的group、root、request、load receipt、hash或signature被改；或expected trust policy不符

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 原serialized材料可保留供审查；validator无写副作用 |
| Core自动做什么 | 重建loadReceipt、核对完整执行集合、验Ed25519与policy，不符即拒绝 |
| 谁显式恢复 | 调用方从原可信store重取未损坏attestation及预批准policy；若真实输入改变需重做评审 |
| 必须停止的条件 | 签名/请求绑定未通过时不得产消费review |
| 源码定位 | `src/service/production/DurableSemanticDispositionReviewAuthority.ts#assertSemanticDispositionReviewDurableAttestationV5` |

```ts
!verifyAttestationSignatureV3(
```

关联：[V5 durable verifier：新进程可复验](README.md#m-M15-05) · [换一个进程怎样复核评审？](README.md#graph-strict-durable-review) · 包入口 [@alembic/core/production](../../data/public-api.json)

返回业务旅程：[评审通过后，还要做什么才能发布？ · 消费端验证同一预期请求并形成处置review](../../journeys/j04.md#J04-S02)

断言关系：**direct**。`test/SharedHarvestSemanticEvidenceAuthority.test.ts` · `fails closed on cross-harvest group, root, request, load, and attestation tampering`

对group删除/重排/重复、绑定错位、证据根/读取receipt及签名篡改逐项拒绝。（failure）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(() =>
        assertSemanticDispositionReviewDurableAttestationV5({
          attestation: candidate as unknown as typeof attestation,
          expectedTrustPolicy: gateway.trustPolicy,
        })
      ).toThrow()
```

<a id="f-stf-current-request-mismatch" class="stable-anchor"></a>
<a id="stf-current-request-mismatch--签名本身有效但消费端expectedsemanticrequest与attestation内请求不完全相同" class="stable-anchor"></a>

### stf-current-request-mismatch · 签名本身有效，但消费端expectedSemanticRequest与attestation内请求不完全相同

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 没有消费review；输入attestation仍只对应其原请求 |
| Core自动做什么 | 同时比较requestHash和canonical完整请求，抛MAIN_CONSUMER_MISMATCH |
| 谁显式恢复 | 消费owner使用正确对应请求或重新执行当前请求的独立review，不把旧签名迁移到新context |
| 必须停止的条件 | 未与当前预期请求相等就停止处置授权 |
| 源码定位 | `src/service/production/DurableSemanticDispositionReviewAuthority.ts#consumeMainSemanticDispositionReviewDurableAttestationV5` |

```ts
fail('SEMANTIC_DISPOSITION_REVIEW_MAIN_CONSUMER_MISMATCH');
```

关联：[Main消费合同：绑定当前预期请求](README.md#m-M15-06) · [换一个进程怎样复核评审？](README.md#graph-strict-durable-review) · 包入口 [@alembic/core/production](../../data/public-api.json)

返回业务旅程：[评审通过后，还要做什么才能发布？ · 消费端验证同一预期请求并形成处置review](../../journeys/j04.md#J04-S02)

断言关系：**none**。已审fresh-process case只覆盖正确绑定；没有本轮核对的错expected request负例。

<a id="f-stf-wal-not-sealed" class="stable-anchor"></a>
<a id="stf-wal-not-sealed--旧读事务使full-wal-checkpoint-busy或log页未全部checkpointed" class="stable-anchor"></a>

### stf-wal-not-sealed · 旧读事务使FULL WAL checkpoint busy或log页未全部checkpointed

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | writer已提交的数据可仍在WAL，主DB不包含全部提交；FULL可能已部分推进。没有checkpoint receipt，不表示事务回滚。 |
| Core自动做什么 | 检查busy/log/checkpointed，输出run/revision与页数诊断，抛PRIVATE_CORPUS_REVISION_WAL_CHECKPOINT_INCOMPLETE；不返回receipt。 |
| 谁显式恢复 | 持有reader的owner释放读事务后显式重试checkpoint；不是自动回滚已提交数据 |
| 必须停止的条件 | WAL未全入主DB前不可签发封存hash |
| 源码定位 | `src/service/production/ProductionPersistenceContracts.ts#createPrivateCorpusRevisionCheckpointV1` |

#### 恢复检查顺序

前提：同一revision/handle/runtime/expected context可核验，保留原错误；仅操作本运行负责的数据库。

1. 读取精确错误码与stderr的runId/revisionId/busy/logPages/checkpointedPages。 — FULL可能返回busy而不抛SQLite错误；Core据状态拒绝签发，已提交数据仍可在WAL。（观察来源：`src/service/production/ProductionPersistenceContracts.ts#createPrivateCorpusRevisionCheckpointV1`；字段：busy、logPages、checkpointedPages、nextAction）
2. 由持有reader的owner确认读事务及可见数据，另查writer提交状态。 — 旧reader只见旧快照不代表writer未提交；Core不会替owner释放事务。（观察来源：`src/service/production/ProductionPersistenceContracts.ts#createPrivateCorpusRevisionCheckpointV1`；字段：reader.inTransaction、writerRows、readerRows）
3. 显式重试后核对integrity/FK，并将receipt.databaseHash与当次主文件字节比较。 — 随后调用validator校验context；不能用历史validator通过替代现场磁盘读回。（观察来源：`src/service/production/ProductionPersistenceContracts.ts#createPrivateCorpusRevisionCheckpointV1`；字段：databaseHash、checkpointHash、initReceiptHash、sqliteIntegrity、foreignKeyViolationCount）

显式动作：持有reader的owner正常结束自己的读事务后，调用者显式再次createPrivateCorpusRevisionCheckpointV1；成功后另调validator并独立核对当次主文件hash。

重试身份：复用同run/revision/fixpoint/config/runtimeReceiptHash context；同handle注册的新SQLite连接可用，未注册或其他revision的runtime拒绝。context变更不能复用旧回执身份。

完成断言：无阻挡样本中writer/reader均可见2行；回执hash与主文件一致，独立validator通过。probe的checkpointAfterRetry是另一次PASSIVE读数，不伪称内部FULL返回。

停止条件：reader仍阻挡、context错配、integrity/FK失败或hash无法对照时停止；不得删除-wal/-shm、换DB文件或造receipt。

```ts
if (!checkpoint || checkpoint.busy !== 0 || checkpoint.log !== checkpoint.checkpointed) {
```

关联：[private revision：耐久命名空间与checkpoint](README.md#m-M15-07) · [Private revision checkpoint：读事务、主文件与回执边界](README.md#m-M15-17) · [怎样判断可以交付的集合完整？](README.md#graph-strict-final-serving) · [中断后先分清要恢复什么](README.md#graph-strict-recovery) · [数据库已提交，为何仍不能签发摘要？](README.md#graph-strict-wal-checkpoint) · 包入口 [@alembic/core/production](../../data/public-api.json)、[@alembic/core/workspace](../../data/public-api.json)

返回业务旅程：[评审通过后，还要做什么才能发布？ · 形成Serving快照合同，公开route仍显式切换](../../journeys/j04.md#J04-S08)

相关运行证据

- [V09-W1 · 旧读事务阻挡主文件追赶，释放reader后checkpoint回执hash匹配当次主文件。](../../evidence/README.md#case-V09-W1) — 恢复验证；所列断言已核验
- [V09-W3 · writer已提交2行而旧reader只见1行；释放后同context重试，回执hash等于真实主文件。](../../evidence/README.md#case-V09-W3) — 恢复验证；所列断言已核验

断言关系：**direct**。`test/ProductionPersistenceContracts.test.ts` · `refuses a checkpoint receipt while a reader prevents committed WAL pages from reaching the database file`

旧读事务阻挡主文件追赶，释放reader后checkpoint回执hash匹配当次主文件。（recovered）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(receipt.databaseHash).toBe(hashBytes(fs.readFileSync(handle.resolver.databasePath)));
```

<a id="f-stf-r01-value-integrity-gap" class="stable-anchor"></a>
<a id="stf-r01-value-integrity-gap--结构复制序列化后的factrecordvalue改变但保留factidvaluehash等身份r01" class="stable-anchor"></a>

### stf-r01-value-integrity-gap · 结构复制/序列化后的FactRecord.value改变但保留factId/valueHash等身份（R01）

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 当前公开重验仍可能通过，authorityHash不变；不是已被系统拒绝的安全失败 |
| Core自动做什么 | 当前validateFactRecordGraphV1只验证ID图/前提/无环，不重建每个valueHash |
| 谁显式恢复 | Core owner需另行修复内容重派生与回放负例；当前消费者不能把该统一receipt当充分内容完整性证明，本轮不改产品 |
| 必须停止的条件 | 未修复前不得将自洽摘要等同实际value未变；也未据此证明完整外层发布利用链 |
| 源码定位 | `src/service/production/StrictAnalysisContracts.ts#validateFactRecordGraphV1` |

```ts
const byFactId = new Map<string, FactRecordV1>();
```

关联：[统一authority：证据集合守恒重验](README.md#m-M15-08) · [计划里的问题都回答了吗？](README.md#graph-strict-facts) · [没有找到反例，还是没有查完？](README.md#graph-strict-induction-falsification-formation) · 包入口 [@alembic/core/host-agent-workflows](../../data/public-api.json)、[@alembic/core/production](../../data/public-api.json)

返回业务旅程：[怎样确认分析没有漏掉关键代码？ · 显式装配冻结subject、witness和backend](../../journeys/j03.md#J03-S03) · [怎样确认分析没有漏掉关键代码？ · 逐义务执行完整冻结文件分母](../../journeys/j03.md#J03-S04) · [怎样确认分析没有漏掉关键代码？ · 执行材料齐备后才判定反证结果](../../journeys/j03.md#J03-S08)

断言关系：**none**。前轮独立probe确认R01；本轮未运行新probe，不用正常authority fixture宣称已覆盖/已修复。

<a id="f-stf-population-unknown" class="stable-anchor"></a>


### stf-population-unknown · 声明 complete 但实际执行不足、含 error/omitted，或仍有 truncation/continuation

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 规范 population 保留分母与五类处置、omitted IDs；completion=unknown，未写任何持久对象。 |
| Core自动做什么 | 依据 receiptAuthorityComplete 和剩余字段计算 unknown；不补跑，不将 error 静默排除。 |
| 谁显式恢复 | 调用者检查 obligation/receipt/output/denominator集合及失败观察；完成缺失执行后形成有父hash的新 population revision，重新构造下游材料。 |
| 必须停止的条件 | 不能复用旧 complete 标记或删除 error/omitted 减小分母；未知状态不能当作最终完整证据。 |
| 源码定位 | `src/service/production/StrictAnalysisContracts.ts#canonicalizeObservationPopulationV1` |

```ts
? ('complete' as const)
      : ('unknown' as const);
```

关联：[ObservationPopulation：每条观察与执行分母守恒](README.md#m-M15-09) · [只有成功样本够吗？](README.md#graph-strict-population-cluster-formation) · 包入口 [@alembic/core/host-agent-workflows](../../data/public-api.json)、[@alembic/core/production](../../data/public-api.json)

返回业务旅程：[怎样确认分析没有漏掉关键代码？ · 把观察与所有处置归入population](../../journeys/j03.md#J03-S05)

断言关系：**direct**。`test/StrictSemanticEvidenceAuthority.test.ts` · `fails caller-declared completion closed and conserves every disposition with execution lineage`

完整声明仍需真实 receipt 集合及错误观察约束；有 error 的五类 disposition 守恒为 unknown。（positive-and-negative）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(canonicalizeObservationPopulationV1(input)).toMatchObject({
      completion: 'unknown',
```

<a id="f-stf-cluster-member-evidence" class="stable-anchor"></a>


### stf-cluster-member-evidence · 机制簇声明的成员 facts 与 mechanismEvidenceFactIds 不相等

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 原 population 和调用者提案保持原样；没有成功 clusterSet。 |
| Core自动做什么 | canonicalizeKnowledgeCluster 抛 CLUSTER_MEMBER_EVIDENCE_INCOMPLETE。 |
| 谁显式恢复 | 调用者修正实际成员/机制提案与全部证据，再重建 clusterSet；分簇/合簇不得擅改未评审补集。 |
| 必须停止的条件 | 不能以 mechanismKey 相同或文本相似替代完整 member facts；未知 observation 也必须停止。 |
| 源码定位 | `src/service/production/StrictAnalysisContracts.ts#canonicalizeKnowledgeCluster` |

```ts
fail('CLUSTER_MEMBER_EVIDENCE_INCOMPLETE');
```

关联：[KnowledgeClusterSet：成员证据与逐观察处置](README.md#m-M15-10) · [只有成功样本够吗？](README.md#graph-strict-population-cluster-formation)

返回业务旅程：[怎样确认分析没有漏掉关键代码？ · 提交机制分簇并保存每条观察的去向](../../journeys/j03.md#J03-S06)

断言关系：**indirect**。`test/StrictAnalysisProductionContracts.test.ts` · `canonicalizes one-to-many cluster membership while giving every observation one disposition`

同一观察可属于多个机制簇；合并时必须覆盖全部成员 fact，缺失成员证据拒绝。（positive-and-negative）。这里只定位断言；实际运行范围见独立运行证据。

```ts
).toThrow('CLUSTER_MEMBER_EVIDENCE_INCOMPLETE');
```

<a id="f-stf-induction-mode" class="stable-anchor"></a>


### stf-induction-mode · recurring 只有一条观察，或 bounded-singleton 不是恰一条

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 输入观察与假设不变；没有成功 induction receipt。 |
| Core自动做什么 | validateInductionObservationMode 拒绝不足或错误分母。 |
| 谁显式恢复 | 调用者按已获得证据选择有界单例，或取得真正不同观察后重建 population/cluster/induction 谱系。 |
| 必须停止的条件 | 不能复制同一 observation ID 来凑重复次数；normalizeStrings 会去重。 |
| 源码定位 | `src/service/production/StrictAnalysisContracts.ts#validateInductionObservationMode` |

```ts
fail('INDUCTION_RECURRING_DENOMINATOR_INSUFFICIENT');
```

关联：[InductionReceipt：重复模式、有界单例与零假设复核](README.md#m-M15-11) · [没有找到反例，还是没有查完？](README.md#graph-strict-induction-falsification-formation)

返回业务旅程：[怎样确认分析没有漏掉关键代码？ · 按真实证据形成归纳回执](../../journeys/j03.md#J03-S07)

断言关系：**indirect**。`test/StrictAnalysisProductionContracts.test.ts` · `supports singleton and recurring induction while rejecting string-certified zero`

仅一个 observation 不能声称 recurring；需明确 bounded-singleton 或补齐真实重复观察。（positive-and-negative）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(() =>
      createInductionReceiptV1({
        populationHash: 'sha256:population',
        clusterHash: 'sha256:cluster-one',
        clusterId: 'cluster-one',
        observationIds: ['o1'],
        mode: 'recurring',
        currentAnalysisFixpointHash: `sha256:${'b'.repeat(64)}`,
        hypotheses: [{ hypothesisId: 'h1', statement: 'not recurring', premiseFactIds: ['f1'] }],
      })
    ).toThrow('INDUCTION_RECURRING_DENOMINATOR_INSUFFICIENT');
```

<a id="f-stf-induction-zero-unreviewed" class="stable-anchor"></a>


### stf-induction-zero-unreviewed · 空 hypotheses 没有精确绑定当前 population/cluster/observations/fixpoint 的独立 pass review

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 没有新 induction receipt；原事实、population、cluster 与提案仍是调用者材料。 |
| Core自动做什么 | validateZeroInductionDisposition 抛 INDUCTION_ZERO_REASON_REQUIRED；receiptId 字符串不被当作独立授权。 |
| 谁显式恢复 | 调用者提交精确零假设提案给独立评审，使用匹配的 review 构造；任一输入变化都重新绑定。 |
| 必须停止的条件 | 不能拿别的 cluster/subject 的 review 或只给字符串 ID；有非空假设时不能同时夹带零假设理由。 |
| 源码定位 | `src/service/production/StrictAnalysisContracts.ts#validateZeroInductionDisposition` |

```ts
fail('INDUCTION_ZERO_REASON_REQUIRED');
```

关联：[InductionReceipt：重复模式、有界单例与零假设复核](README.md#m-M15-11) · [没有找到反例，还是没有查完？](README.md#graph-strict-induction-falsification-formation)

返回业务旅程：[怎样确认分析没有漏掉关键代码？ · 按真实证据形成归纳回执](../../journeys/j03.md#J03-S07)

断言关系：**indirect**。`test/StrictAnalysisProductionContracts.test.ts` · `supports singleton and recurring induction while rejecting string-certified zero`

空 hypotheses 不能仅以 zeroHypothesisReviewReceiptId 字符串获得授权。（positive-and-negative）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(() =>
      createInductionReceiptV1({
        populationHash: 'sha256:population',
        clusterHash: 'sha256:cluster-zero',
        clusterId: 'cluster-zero',
        observationIds: ['o2', 'o3'],
        mode: 'recurring',
        currentAnalysisFixpointHash: `sha256:${'b'.repeat(64)}`,
        hypotheses: [],
        zeroHypothesisReason: 'refuted',
        zeroHypothesisReviewReceiptId: 'review:zero',
      })
    ).toThrow('INDUCTION_ZERO_REASON_REQUIRED');
```

<a id="f-stf-falsification-unknown" class="stable-anchor"></a>


### stf-falsification-unknown · 已登记 counterquery 未全部执行，或执行 failed/unknown/零分母/未完全检查/截断

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | FalsificationReceipt 返回 unknown；已有 executions 与 review 仍在回执中，不发生持久化。 |
| Core自动做什么 | decideFalsificationVerdict 优先判 incomplete，既有反例或没有反例都不能跳过未完成义务。 |
| 谁显式恢复 | 调用者完成相同冻结范围中的全部登记 counterquery；更新精确提案和独立 review 后重新构造。 |
| 必须停止的条件 | 禁止把空 executions 解释为无反例，或删掉已登记项以得到 survived。 |
| 源码定位 | `src/service/production/StrictAnalysisContracts.ts#decideFalsificationVerdict` |

```ts
if (incomplete) {
    return 'unknown';
  }
```

关联：[FalsificationReceipt：已登记反证、真实执行与三种判定](README.md#m-M15-12) · [没有找到反例，还是没有查完？](README.md#graph-strict-induction-falsification-formation)

返回业务旅程：[怎样确认分析没有漏掉关键代码？ · 执行材料齐备后才判定反证结果](../../journeys/j03.md#J03-S08)

断言关系：**indirect**。`test/StrictSemanticEvidenceAuthority.test.ts` · `never lets an enrolled but empty counterquery execution survive falsification`

已登记 counterquery 却没有 executions 时结果 unknown，补上完整执行且无反例才 survived。（positive-and-negative）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(emptyExecution.verdict).toBe('unknown');
```

<a id="f-stf-falsification-receipt-tamper" class="stable-anchor"></a>


### stf-falsification-receipt-tamper · counterquery execution 的 outputHash 等内容与 receipt 身份不一致

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 没有新反证回执；原执行对象仍属调用者输入。 |
| Core自动做什么 | assertFactQueryExecutionReceiptV1 拒绝，随后不会产 survived/refuted。 |
| 谁显式恢复 | 调用者从真实 execution 存储重读原 receipt；输入确有变化时重跑对应义务并重做匹配 review。 |
| 必须停止的条件 | 不能仅重算某个外围 hash 来掩盖已变化的执行结果；R01 fact.value 缺口仍另外保留。 |
| 源码定位 | `src/service/production/StrictAnalysisContracts.ts#normalizeFalsificationExecutions` |

```ts
assertFactQueryExecutionReceiptV1(execution.executionReceipt);
```

关联：[FalsificationReceipt：已登记反证、真实执行与三种判定](README.md#m-M15-12) · [没有找到反例，还是没有查完？](README.md#graph-strict-induction-falsification-formation)

返回业务旅程：[怎样确认分析没有漏掉关键代码？ · 执行材料齐备后才判定反证结果](../../journeys/j03.md#J03-S08)

断言关系：**indirect**。`test/StrictSemanticEvidenceAuthority.test.ts` · `never lets an enrolled but empty counterquery execution survive falsification`

篡改 execution receipt 的 outputHash 时在构造反证回执前拒绝。（positive-and-negative）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(() =>
      createFalsificationReceiptV1({
        hypothesisId: 'hypothesis:counterquery',
        enrolledCounterqueryIds: [receipt.obligationId],
        executions: [
          {
            counterqueryId: receipt.obligationId,
            obligationId: receipt.obligationId,
            executionReceipt: { ...receipt, outputHash: `sha256:${'0'.repeat(64)}` },
            counterexampleFactIds: [],
          },
        ],
        counterqueryApplicability: {
          status: 'required',
          reasonCode: 'negative-search-required',
          reviewerReceiptId: null,
        },
        currentAnalysisFixpointHash: FIXPOINT,
        dispositionReview: terminalReview,
      })
    ).toThrow('FACT_QUERY_EXECUTION_RECEIPT_INVALID');
```

<a id="f-stf-admission-corpus-incomplete" class="stable-anchor"></a>


### stf-admission-corpus-incomplete · accepted corpus inspection 不完整、truncated 或有 continuation

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 候选/投影/G1 仍可保留；Admission 未成功且没有调用写入口。 |
| Core自动做什么 | 完整 corpus 门拒绝 STRICT_ADMISSION_CORPUS_INCOMPLETE。 |
| 谁显式恢复 | 调用者修复真实 corpus inspection 并重新读取完整同 revision 集合，再执行准入。 |
| 必须停止的条件 | 不能把局部搜索、旧 revision 或分页第一批当作完整 accepted corpus。 |
| 源码定位 | `src/service/knowledge/RecipeProductionGateway.ts#executeStrictCandidateAdmission` |

```ts
const corpusInspection = await loadStrictAcceptedCorpus(
```

关联：[G1 与全库 Admission：先验投影，准入不写入](README.md#m-M15-13) · [两轮评审之间为什么还要查重？](README.md#graph-strict-admission-persistence)

返回业务旅程：[评审通过后，还要做什么才能发布？ · 候选通过G1后对完整accepted corpus做准入](../../journeys/j04.md#J04-S03)

断言关系：**indirect**。`test/StrictPreparedRecipeGateway.test.ts` · `rejects an incomplete or truncated accepted-corpus inspection`

complete=false/truncated=true的corpus在准入阶段拒绝。（failure）。这里只定位断言；实际运行范围见独立运行证据。

```ts
).rejects.toThrow('STRICT_ADMISSION_CORPUS_INCOMPLETE');
```

<a id="f-stf-prepared-authority-mismatch" class="stable-anchor"></a>


### stf-prepared-authority-mismatch · G1 → Admission → G2 链或 reviewed fingerprint 与 prepared 不匹配

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | prepared 输入与既有存储未由此调用改变；授权前拒绝。 |
| Core自动做什么 | assertStrictPersistenceAuthorityV1 在 journal/inspection/create 之前停止。 |
| 谁显式恢复 | 调用者追查哪个候选内容或 revision 已变，重新完成同一输入链；保持现有未匹配数据供检查。 |
| 必须停止的条件 | 不能跳过 G2、换 prepared ID 或绕过 journal 授权继续写。 |
| 源码定位 | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` |

#### 恢复检查顺序

前提：原输入、prepared、reviewed projection及G1/Admission/G2仍可追溯；先判定失败在授权前、inspect、create还是读回之后。

1. 保留原item、preparedRecipeId、preparedHash、run/fixpoint/revision和全部G1/Admission/G2。 — ID相同仍可能preparedHash不同；payload或authority变化须停止旧材料重放。（观察来源：`src/service/production/ProductionPersistenceContracts.ts#prepareRecipePersistenceV1`；字段：runId、analysisFixpointHash、privateCorpusRevision、admissionId、authoredFingerprint、preparedHash）
2. 确认authorize端口存在且允许原token；记录inspect是否返回existing。 — token字符串不证明真实journal耐久。Core先授权后inspect，缺记录与冲突记录分开。（观察来源：`src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway`；字段：journalToken、existing）
3. 逐项对照inspection与prepared/context的10字段。 — 只比较端口返回值；该步骤不是现场文件/DB hash重算。（观察来源：`src/service/knowledge/RecipeProductionGateway.ts#assertPreparedRecipeInspection`；字段：id、privateCorpusRevision、preparedHash、admissionId、g1ReceiptHash、admissionReceiptHash、g2ReceiptHash、authoredFingerprint、dbHash、fileHash）

显式动作：追查payload或authority链哪个版本已变化；对正确输入重新完成真实评审链，不能单改hash或跳过G2。

重试身份：恢复重调复用同item/prepared/context及有效原授权；不随机新ID、不改预期hash掩盖差异。

完成断言：精确已有inspection应返回recovered且本次不create；create后抛错的合同样本在第二次调用后总create=1。created须再次inspect匹配。保留fixture类型，不扩大为真实存储或journal恢复。

停止条件：写前拒绝是正确拒绝，不是已恢复；不得访问未获授权的create端口。

```ts
assertStrictPersistenceAuthorityV1({
      prepared,
```

关联：[Prepared 持久化：确定 ID、journal 授权与精确读回](README.md#m-M15-15) · [两轮评审之间为什么还要查重？](README.md#graph-strict-admission-persistence) · [怎样判断可以交付的集合完整？](README.md#graph-strict-final-serving) · [重复提交会不会多写一条？](README.md#graph-strict-prepared-replay) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/knowledge](../../data/public-api.json)

返回业务旅程：[评审通过后，还要做什么才能发布？ · 独立G2与同一fingerprint链绑定](../../journeys/j04.md#J04-S04) · [评审通过后，还要做什么才能发布？ · 准备确定身份并写入或精确恢复](../../journeys/j04.md#J04-S05) · [评审通过后，还要做什么才能发布？ · 把真实读回结果绑定持久化与引用](../../journeys/j04.md#J04-S06)

相关运行证据

- [V08-P6 · G1→Admission→G2身份错配在端口访问之前拒绝。](../../evidence/README.md#case-V08-P6) — 拒绝验证；所列断言已核验

断言关系：**direct**。`test/StrictPreparedRecipeGateway.test.ts` · `rejects a mismatched G1 → Admission → G2 chain before recovery inspection or write`

G1→Admission→G2身份错配在端口访问之前拒绝。（rejected）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(authorizePreparedRecipe).not.toHaveBeenCalled();
```

<a id="f-stf-coverage-nonterminal" class="stable-anchor"></a>


### stf-coverage-nonterminal · candidate coverage 中存在 failed/unknown cell

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 原候选与持久化资料保持不变；没有 CandidateCoverageReceipt。 |
| Core自动做什么 | validateCandidateCoverageCell 抛 CANDIDATE_COVERAGE_NONTERMINAL。 |
| 谁显式恢复 | 调用者完成该 cell 的真实候选或经复核 investigated-empty 终态，保持原 required universe 再构造。 |
| 必须停止的条件 | 不能遗漏 unknown cell、填虚假 ready recipe 或因其他 cell 通过就宣告全覆盖。 |
| 源码定位 | `src/service/production/ProductionPersistenceContracts.ts#validateCandidateCoverageCell` |

```ts
throw new Error('CANDIDATE_COVERAGE_NONTERMINAL');
```

关联：[Coverage 到 Serving：逐段绑定，公开切换由调用者完成](README.md#m-M15-16) · [怎样判断可以交付的集合完整？](README.md#graph-strict-final-serving)

返回业务旅程：[评审通过后，还要做什么才能发布？ · 完整候选覆盖与最终ready集合分别闭合](../../journeys/j04.md#J04-S07)

断言关系：**indirect**。`test/ProductionPersistenceContracts.test.ts` · `separates candidate coverage from final serving binding and rejects unknown cells`

存在 unknown cell 时拒绝候选覆盖；成功 final binding 另行绑定同一 candidate receipt。（positive-and-negative）。这里只定位断言；实际运行范围见独立运行证据。

```ts
).toThrow('CANDIDATE_COVERAGE_NONTERMINAL');
```

<a id="f-stf-route-byte-conflict" class="stable-anchor"></a>


### stf-route-byte-conflict · 当前公开 route 字节与 prepared canonicalBytes 不同，即使语义hash相同

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 现有公开 route 和 prepared 材料均保持不变；分类器不写文件。 |
| Core自动做什么 | classifyPublicKnowledgeRouteRecoveryV1 返回 conflict。 |
| 谁显式恢复 | 调用者读取当前 route 与对应提交身份，确认原发布是否已由其他版本推进；按该流程做显式冲突决策。 |
| 必须停止的条件 | conflict 不能自动重发/覆盖；只有 exact bytes 才能归类 recover-rename-succeeded。 |
| 源码定位 | `src/service/production/ProductionPersistenceContracts.ts#classifyPublicKnowledgeRouteRecoveryV1` |

```ts
return 'conflict';
```

关联：[Coverage 到 Serving：逐段绑定，公开切换由调用者完成](README.md#m-M15-16) · [怎样判断可以交付的集合完整？](README.md#graph-strict-final-serving) · [中断后先分清要恢复什么](README.md#graph-strict-recovery) · 包入口 [@alembic/core/knowledge](../../data/public-api.json)、[@alembic/core/production](../../data/public-api.json)

返回业务旅程：[评审通过后，还要做什么才能发布？ · 形成Serving快照合同，公开route仍显式切换](../../journeys/j04.md#J04-S08)

断言关系：**direct**。`test/ProductionPersistenceContracts.test.ts` · `uses byte-exact public-route crash recovery; semantic equality is not enough`

同语义但 committedAt 不同的 route 字节被分类为 conflict，分类器没有执行切换。（positive-and-negative）。这里只定位断言；实际运行范围见独立运行证据。

```ts
).toBe('conflict');
```

<a id="f-stf-prepared-after-write" class="stable-anchor"></a>


### stf-prepared-after-write · 真实写入端口已保存行后抛错，Gateway尚未完成读回/消费结果

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 注入create端口可能已保存其负责的数据后抛错，Gateway未返回；现成V08用内存stored模拟该边界，不证明真实落盘。 |
| Core自动做什么 | 异常向调用者传播；此入口没有自动换ID或重跑。 |
| 谁显式恢复 | 调用者排故后使用同item/prepared/context再次进入；精确inspection则recovered、不再create；Core没有自动重试或消费journal。 |
| 必须停止的条件 | 旧记录的revision/hash/fingerprint不匹配则停止；不能仅凭ID存在就接受，不能新建UUID绕过。 |
| 源码定位 | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` |

#### 恢复检查顺序

前提：原输入、prepared、reviewed projection及G1/Admission/G2仍可追溯；先判定失败在授权前、inspect、create还是读回之后。

1. 保留原item、preparedRecipeId、preparedHash、run/fixpoint/revision和全部G1/Admission/G2。 — ID相同仍可能preparedHash不同；payload或authority变化须停止旧材料重放。（观察来源：`src/service/production/ProductionPersistenceContracts.ts#prepareRecipePersistenceV1`；字段：runId、analysisFixpointHash、privateCorpusRevision、admissionId、authoredFingerprint、preparedHash）
2. 确认authorize端口存在且允许原token；记录inspect是否返回existing。 — token字符串不证明真实journal耐久。Core先授权后inspect，缺记录与冲突记录分开。（观察来源：`src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway`；字段：journalToken、existing）
3. 逐项对照inspection与prepared/context的10字段。 — 只比较端口返回值；该步骤不是现场文件/DB hash重算。（观察来源：`src/service/knowledge/RecipeProductionGateway.ts#assertPreparedRecipeInspection`；字段：id、privateCorpusRevision、preparedHash、admissionId、g1ReceiptHash、admissionReceiptHash、g2ReceiptHash、authoredFingerprint、dbHash、fileHash）

显式动作：排除端口故障后显式persistPreparedReviewedCandidate(item, prepared, context)，先允许Core检查existing，不能直接绕过inspection重复create。

重试身份：恢复重调复用同item/prepared/context及有效原授权；不随机新ID、不改预期hash掩盖差异。

完成断言：精确已有inspection应返回recovered且本次不create；create后抛错的合同样本在第二次调用后总create=1。created须再次inspect匹配。保留fixture类型，不扩大为真实存储或journal恢复。

停止条件：身份变更、authorize拒绝、inspection不匹配或持续missing时停止；不签外层发布完成。

```ts
const existing = await this.#inspectPreparedRecipe(prepared);
```

关联：[Prepared 持久化：确定 ID、journal 授权与精确读回](README.md#m-M15-15) · [两轮评审之间为什么还要查重？](README.md#graph-strict-admission-persistence) · [重复提交会不会多写一条？](README.md#graph-strict-prepared-replay) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/knowledge](../../data/public-api.json)

返回业务旅程：[评审通过后，还要做什么才能发布？ · 准备确定身份并写入或精确恢复](../../journeys/j04.md#J04-S05)

相关运行证据

- [V08-P2 · 精确已有inspection返回recovered，本次不调用create。](../../evidence/README.md#case-V08-P2) — 恢复验证；所列断言已核验
- [V08-P3 · create夹具先保存内存inspection再抛错；同身份重调recovered，总create仅一次。](../../evidence/README.md#case-V08-P3) — 恢复验证；所列断言已核验

断言关系：**direct**。`test/StrictPreparedRecipeGateway.test.ts` · `replays a persist-before-journal-consumed crash without a second Recipe`

create夹具先保存内存inspection再抛错；同身份重调recovered，总create仅一次。（recovered）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(create).toHaveBeenCalledTimes(1);
```

<a id="f-stf-prepared-authorization" class="stable-anchor"></a>


### stf-prepared-authorization · authorizePreparedRecipe对当前journal token/prepared返回false

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 尚未inspect/create；输入仍由调用者保留。 |
| Core自动做什么 | await授权结果后抛STRICT_PREPARED_PERSISTENCE_UNAUTHORIZED。 |
| 谁显式恢复 | 由授权owner检查原token与真实journal依据；有效授权前不进入写入。 |
| 必须停止的条件 | 不能伪造token、改ID或绕过授权。 |
| 源码定位 | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` |

#### 恢复检查顺序

前提：原输入、prepared、reviewed projection及G1/Admission/G2仍可追溯；先判定失败在授权前、inspect、create还是读回之后。

1. 保留原item、preparedRecipeId、preparedHash、run/fixpoint/revision和全部G1/Admission/G2。 — ID相同仍可能preparedHash不同；payload或authority变化须停止旧材料重放。（观察来源：`src/service/production/ProductionPersistenceContracts.ts#prepareRecipePersistenceV1`；字段：runId、analysisFixpointHash、privateCorpusRevision、admissionId、authoredFingerprint、preparedHash）
2. 确认authorize端口存在且允许原token；记录inspect是否返回existing。 — token字符串不证明真实journal耐久。Core先授权后inspect，缺记录与冲突记录分开。（观察来源：`src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway`；字段：journalToken、existing）
3. 逐项对照inspection与prepared/context的10字段。 — 只比较端口返回值；该步骤不是现场文件/DB hash重算。（观察来源：`src/service/knowledge/RecipeProductionGateway.ts#assertPreparedRecipeInspection`；字段：id、privateCorpusRevision、preparedHash、admissionId、g1ReceiptHash、admissionReceiptHash、g2ReceiptHash、authoredFingerprint、dbHash、fileHash）

显式动作：授权owner修正真实授权依据后再用匹配材料显式进入。

重试身份：恢复重调复用同item/prepared/context及有效原授权；不随机新ID、不改预期hash掩盖差异。

完成断言：精确已有inspection应返回recovered且本次不create；create后抛错的合同样本在第二次调用后总create=1。created须再次inspect匹配。保留fixture类型，不扩大为真实存储或journal恢复。

停止条件：授权持续拒绝或journal来源不明时停止。

```ts
throw new Error('STRICT_PREPARED_PERSISTENCE_UNAUTHORIZED');
```

关联：[Prepared 持久化：确定 ID、journal 授权与精确读回](README.md#m-M15-15) · [重复提交会不会多写一条？](README.md#graph-strict-prepared-replay) · 包入口 [@alembic/core/knowledge](../../data/public-api.json)

返回业务旅程：[评审通过后，还要做什么才能发布？ · 准备确定身份并写入或精确恢复](../../journeys/j04.md#J04-S05)

相关运行证据

- [V08-P4 · 授权false或旧revision inspection均拒绝。](../../evidence/README.md#case-V08-P4) — 拒绝验证；所列断言已核验

断言关系：**direct**。`test/StrictPreparedRecipeGateway.test.ts` · `fails closed for unauthorized or mismatched revision readback`

授权false或旧revision inspection均拒绝。（rejected）。这里只定位断言；实际运行范围见独立运行证据。

```ts
.rejects.toThrow('STRICT_PREPARED_PERSISTENCE_UNAUTHORIZED');
```

<a id="f-stf-prepared-inspection-conflict" class="stable-anchor"></a>


### stf-prepared-inspection-conflict · existing/读回inspection与prepared/context任一身份字段不符

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 现存inspection与存储由端口拥有，Core不覆盖冲突记录。 |
| Core自动做什么 | assertPreparedRecipeInspection抛STRICT_PREPARED_PERSISTENCE_DIVERGENCE。 |
| 谁显式恢复 | 读回原数据与10项身份来源，由owner决定正确版本；保留冲突材料。 |
| 必须停止的条件 | 不能把相同ID当作精确恢复，也不能重写expected hashes消除冲突。 |
| 源码定位 | `src/service/knowledge/RecipeProductionGateway.ts#assertPreparedRecipeInspection` |

#### 恢复检查顺序

前提：原输入、prepared、reviewed projection及G1/Admission/G2仍可追溯；先判定失败在授权前、inspect、create还是读回之后。

1. 保留原item、preparedRecipeId、preparedHash、run/fixpoint/revision和全部G1/Admission/G2。 — ID相同仍可能preparedHash不同；payload或authority变化须停止旧材料重放。（观察来源：`src/service/production/ProductionPersistenceContracts.ts#prepareRecipePersistenceV1`；字段：runId、analysisFixpointHash、privateCorpusRevision、admissionId、authoredFingerprint、preparedHash）
2. 确认authorize端口存在且允许原token；记录inspect是否返回existing。 — token字符串不证明真实journal耐久。Core先授权后inspect，缺记录与冲突记录分开。（观察来源：`src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway`；字段：journalToken、existing）
3. 逐项对照inspection与prepared/context的10字段。 — 只比较端口返回值；该步骤不是现场文件/DB hash重算。（观察来源：`src/service/knowledge/RecipeProductionGateway.ts#assertPreparedRecipeInspection`；字段：id、privateCorpusRevision、preparedHash、admissionId、g1ReceiptHash、admissionReceiptHash、g2ReceiptHash、authoredFingerprint、dbHash、fileHash）

显式动作：先复核inspection如何产生，确认哪个身份不同；没有一致材料就停止写入。

重试身份：恢复重调复用同item/prepared/context及有效原授权；不随机新ID、不改预期hash掩盖差异。

完成断言：精确已有inspection应返回recovered且本次不create；create后抛错的合同样本在第二次调用后总create=1。created须再次inspect匹配。保留fixture类型，不扩大为真实存储或journal恢复。

停止条件：旧revision、preparedHash或receipt链不符时停止。

```ts
throw new Error('STRICT_PREPARED_PERSISTENCE_DIVERGENCE');
```

关联：[Prepared 持久化：确定 ID、journal 授权与精确读回](README.md#m-M15-15) · [重复提交会不会多写一条？](README.md#graph-strict-prepared-replay) · 包入口 [@alembic/core/knowledge](../../data/public-api.json)

返回业务旅程：[评审通过后，还要做什么才能发布？ · 准备确定身份并写入或精确恢复](../../journeys/j04.md#J04-S05)

相关运行证据

- [V08-P4 · 授权false或旧revision inspection均拒绝。](../../evidence/README.md#case-V08-P4) — 拒绝验证；所列断言已核验

断言关系：**indirect**。`test/StrictPreparedRecipeGateway.test.ts` · `fails closed for unauthorized or mismatched revision readback`

通过Gateway返回旧revision inspection，assertPreparedRecipeInspection拒绝；此helper由Gateway间接调用。（rejected）。这里只定位断言；实际运行范围见独立运行证据。

```ts
.rejects.toThrow('STRICT_PREPARED_PERSISTENCE_DIVERGENCE');
```

<a id="f-stf-prepared-item-mismatch" class="stable-anchor"></a>


### stf-prepared-item-mismatch · G1评审后的item字段或隐藏fallback payload改变

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 未访问authorize/inspect/create，原持久对象未由该调用改变。 |
| Core自动做什么 | assertPreparedRecipeAuthoringProjection在端口之前拒绝。 |
| 谁显式恢复 | 恢复正确被评审payload；真实内容改变应重做完整评审绑定。 |
| 必须停止的条件 | 不能用旧authority批准新内容。 |
| 源码定位 | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` |

#### 恢复检查顺序

前提：原输入、prepared、reviewed projection及G1/Admission/G2仍可追溯；先判定失败在授权前、inspect、create还是读回之后。

1. 保留原item、preparedRecipeId、preparedHash、run/fixpoint/revision和全部G1/Admission/G2。 — ID相同仍可能preparedHash不同；payload或authority变化须停止旧材料重放。（观察来源：`src/service/production/ProductionPersistenceContracts.ts#prepareRecipePersistenceV1`；字段：runId、analysisFixpointHash、privateCorpusRevision、admissionId、authoredFingerprint、preparedHash）
2. 确认authorize端口存在且允许原token；记录inspect是否返回existing。 — token字符串不证明真实journal耐久。Core先授权后inspect，缺记录与冲突记录分开。（观察来源：`src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway`；字段：journalToken、existing）
3. 逐项对照inspection与prepared/context的10字段。 — 只比较端口返回值；该步骤不是现场文件/DB hash重算。（观察来源：`src/service/knowledge/RecipeProductionGateway.ts#assertPreparedRecipeInspection`；字段：id、privateCorpusRevision、preparedHash、admissionId、g1ReceiptHash、admissionReceiptHash、g2ReceiptHash、authoredFingerprint、dbHash、fileHash）

显式动作：对照原reviewedProjection和item；变化合法也必须重新绑定评审链。

重试身份：恢复重调复用同item/prepared/context及有效原授权；不随机新ID、不改预期hash掩盖差异。

完成断言：精确已有inspection应返回recovered且本次不create；create后抛错的合同样本在第二次调用后总create=1。created须再次inspect匹配。保留fixture类型，不扩大为真实存储或journal恢复。

停止条件：payload无法解释或隐藏fallback字段存在时停止。

```ts
const strictPayload = assertPreparedRecipeAuthoringProjection(
```

关联：[Prepared 持久化：确定 ID、journal 授权与精确读回](README.md#m-M15-15) · [重复提交会不会多写一条？](README.md#graph-strict-prepared-replay) · 包入口 [@alembic/core/knowledge](../../data/public-api.json)

返回业务旅程：[评审通过后，还要做什么才能发布？ · 准备确定身份并写入或精确恢复](../../journeys/j04.md#J04-S05)

相关运行证据

- [V08-P5 · 评审后的payload变化在授权/inspection/create之前拒绝。](../../evidence/README.md#case-V08-P5) — 拒绝验证；所列断言已核验

断言关系：**direct**。`test/StrictPreparedRecipeGateway.test.ts` · `rejects an item changed after G1 review before journal authorization or write`

评审后的payload变化在授权/inspection/create之前拒绝。（rejected）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(inspectPreparedRecipe).not.toHaveBeenCalled();
```

<a id="f-stf-checkpoint-context" class="stable-anchor"></a>


### stf-checkpoint-context · handle/runtime或expected run/revision/fixpoint/config/runtime不匹配

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 旧handle、回执和数据库仍保留；当前调用未获准把它们当新context使用。 |
| Core自动做什么 | 身份校验在checkpoint或历史receipt重验时拒绝。 |
| 谁显式恢复 | 重取属于当前revision且在handle登记的runtime及正确context；同handle正常新开连接不要求创建新revision。 |
| 必须停止的条件 | 不能复制旧回执到新context或只替换字段。 |
| 源码定位 | `src/service/production/ProductionPersistenceContracts.ts#createPrivateCorpusRevisionCheckpointV1` |

#### 恢复检查顺序

前提：同一revision/handle/runtime/expected context可核验，保留原错误；仅操作本运行负责的数据库。

1. 读取精确错误码与stderr的runId/revisionId/busy/logPages/checkpointedPages。 — FULL可能返回busy而不抛SQLite错误；Core据状态拒绝签发，已提交数据仍可在WAL。（观察来源：`src/service/production/ProductionPersistenceContracts.ts#createPrivateCorpusRevisionCheckpointV1`；字段：busy、logPages、checkpointedPages、nextAction）
2. 由持有reader的owner确认读事务及可见数据，另查writer提交状态。 — 旧reader只见旧快照不代表writer未提交；Core不会替owner释放事务。（观察来源：`src/service/production/ProductionPersistenceContracts.ts#createPrivateCorpusRevisionCheckpointV1`；字段：reader.inTransaction、writerRows、readerRows）
3. 显式重试后核对integrity/FK，并将receipt.databaseHash与当次主文件字节比较。 — 随后调用validator校验context；不能用历史validator通过替代现场磁盘读回。（观察来源：`src/service/production/ProductionPersistenceContracts.ts#createPrivateCorpusRevisionCheckpointV1`；字段：databaseHash、checkpointHash、initReceiptHash、sqliteIntegrity、foreignKeyViolationCount）

显式动作：排查哪个runtime/revision/context被混用，使用真正对应当前上下文的handle与材料再显式检查。

重试身份：复用同run/revision/fixpoint/config/runtimeReceiptHash context；同handle注册的新SQLite连接可用，未注册或其他revision的runtime拒绝。context变更不能复用旧回执身份。

完成断言：错配被拒绝且不签当前回执；正确context路径另由W1/W3证明。

停止条件：reader仍阻挡、context错配、integrity/FK失败或hash无法对照时停止；不得删除-wal/-shm、换DB文件或造receipt。

```ts
handle.assertRuntime(runtime);
```

关联：[Private revision checkpoint：读事务、主文件与回执边界](README.md#m-M15-17) · [数据库已提交，为何仍不能签发摘要？](README.md#graph-strict-wal-checkpoint) · 包入口 [@alembic/core/workspace](../../data/public-api.json)

返回业务旅程：[评审通过后，还要做什么才能发布？ · 形成Serving快照合同，公开route仍显式切换](../../journeys/j04.md#J04-S08)

相关运行证据

- [V09-W2 · 错配runtime/revision/context不能混用handle或checkpoint；同handle注册的新连接不等于错配。](../../evidence/README.md#case-V09-W2) — 拒绝验证；所列断言已核验

断言关系：**direct**。`test/ProductionPersistenceContracts.test.ts` · `rejects an old revision receipt and checkpoint under a new current context`

不同runtime/revision/context不能复用旧handle或checkpoint回执。（rejected）。这里只定位断言；实际运行范围见独立运行证据。

```ts
.toThrow('PRIVATE_CORPUS_REVISION_RUNTIME_MISMATCH');
```


<!-- atlas:generated:end -->
