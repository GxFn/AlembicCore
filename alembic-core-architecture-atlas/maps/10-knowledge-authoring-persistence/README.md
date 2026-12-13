---
topicId: "10"
title: 知识写入与同步
question: 约定已经写进文件，为什么搜不到？
compare:
  - id: case-10-1
    title: 创建时，最后成功的是哪一步？
    choices:
      - when: 写文件失败
        result: 数据库尚未提交
        why: 文件端口拒绝写入时抛出 FileWriteError。先排查文件权限与路径，再决定是否重试。
        edge: knowledge-recovery/KR-01
      - when: 文件成功，数据库失败
        result: 正文保留，索引有分歧
        why: DivergenceError 带有条目 ID 和恢复入口。核对文件后显式同步，避免再次创建一份候选。
        edge: knowledge-recovery/KR-02
      - when: 数据库回读成功
        result: 确认的是这条记录
        why: 回读 ID 与待写条目一致，才能继续处理关联和事件。是否已经发布、向量是否可查仍需分别核对。
        edge: knowledge-create/KW-04
  - id: case-10-2
    title: 删除返回错误，应该再删一次吗？
    choices:
      - when: 文件拒绝删除
        result: 数据库步骤尚未开始
        why: 先解决文件权限或归属问题，再核对该 ID。
        edge: knowledge-delete-recovery/kd-6
      - when: 文件已删，主行还在
        result: 可以按原 ID 显式重试
        why: 先确认数据库主行仍在。使用同一身份继续清理，避免把删除当成创建分歧去修复。
        edge: knowledge-delete-recovery/kd-10
      - when: 主行已无，监听器报错
        result: 检查后续消费者
        why: 主行不存在时重试删除会找不到条目。核对审计和事件消费，避免重复产生副作用。
        edge: knowledge-delete-recovery/kd-11
sourcePaths:
  - src/domain/dimension/BaseDimensions.ts
  - src/domain/dimension/DimensionCatalogPayload.ts
  - src/domain/dimension/DimensionCopy.ts
  - src/domain/dimension/DimensionRegistry.ts
  - src/domain/dimension/DimensionSop.ts
  - src/domain/dimension/RecipeDimension.ts
  - src/domain/dimension/UnifiedDimension.ts
  - src/domain/dimension/index.ts
  - src/domain/knowledge/FieldSpec.ts
  - src/domain/knowledge/KnowledgeEntry.ts
  - src/domain/knowledge/KnowledgeRepository.ts
  - src/domain/knowledge/Lifecycle.ts
  - src/domain/knowledge/RecipeRetrievalProfile.ts
  - src/domain/knowledge/StyleGuide.ts
  - src/domain/knowledge/UnifiedValidator.ts
  - src/domain/knowledge/evidence-ledger/EvidenceLedgerContract.ts
  - src/domain/knowledge/evidence-ledger/index.ts
  - src/domain/knowledge/index.ts
  - src/domain/knowledge/recipe-authoring-spec/contentContract.ts
  - src/domain/knowledge/recipe-authoring-spec/depthContract.ts
  - src/domain/knowledge/recipe-authoring-spec/depthReview.ts
  - src/domain/knowledge/recipe-authoring-spec/dimensionCompletion.ts
  - src/domain/knowledge/recipe-authoring-spec/examples/index.ts
  - src/domain/knowledge/recipe-authoring-spec/failureModes.ts
  - src/domain/knowledge/recipe-authoring-spec/fields.ts
  - src/domain/knowledge/recipe-authoring-spec/gateRules.ts
  - src/domain/knowledge/recipe-authoring-spec/guidanceGenerator.ts
  - src/domain/knowledge/recipe-authoring-spec/index.ts
  - src/domain/knowledge/recipe-authoring-spec/pipelineEventPayloads.ts
  - src/domain/knowledge/recipe-authoring-spec/pipelineEvents.ts
  - src/domain/knowledge/recipe-authoring-spec/styleWaiver.ts
  - src/domain/knowledge/values/Constraints.ts
  - src/domain/knowledge/values/Content.ts
  - src/domain/knowledge/values/Quality.ts
  - src/domain/knowledge/values/Reasoning.ts
  - src/domain/knowledge/values/Relations.ts
  - src/domain/knowledge/values/Stats.ts
  - src/domain/knowledge/values/index.ts
  - src/domain/snippet/Snippet.ts
  - src/knowledge.ts
  - src/repository/knowledge/KnowledgeFileStore.ts
  - src/repository/sourceref/RecipeSourceRefRepository.ts
  - src/repository/sourceref/index.ts
  - src/service/knowledge/ConfidenceRouter.ts
  - src/service/knowledge/FsGraphRefVerifier.ts
  - src/service/knowledge/FsSourceRefResolver.ts
  - src/service/knowledge/KnowledgeFileWriter.ts
  - src/service/knowledge/KnowledgeGraphService.ts
  - src/service/knowledge/KnowledgeService.ts
  - src/service/knowledge/KnowledgeServiceDependencies.ts
  - src/service/knowledge/KnowledgeSyncService.ts
  - src/service/knowledge/KnowledgeUpdateSchema.ts
  - src/service/knowledge/RecipeExtractor.ts
  - src/service/knowledge/RecipeFreshnessService.ts
  - src/service/knowledge/RecipePathRewriter.ts
  - src/service/knowledge/RecipeProductionGateway.ts
  - src/service/knowledge/RecipeRetrieval.ts
  - src/service/knowledge/SourceRefReconciler.ts
  - src/service/knowledge/commitKnowledgeWrite.ts
  - src/service/knowledge/driftClassifier.ts
  - src/service/knowledge/index.ts
  - src/service/knowledge/persistKnowledgeUpdate.ts
  - src/service/knowledge/projectKnowledgeQualityFields.ts
  - src/service/knowledge/validation/candidate/CandidateAggregator.ts
  - src/service/knowledge/validation/candidate/CandidateValidationFacade.ts
  - src/service/knowledge/validation/candidate/SimilarityService.ts
  - src/service/knowledge/validation/candidate/index.ts
  - src/service/knowledge/validation/quality/FeedbackCollector.ts
  - src/service/knowledge/validation/quality/QualityScorer.ts
  - src/service/knowledge/validation/quality/index.ts
  - src/service/knowledge/validation/recipe/RecipeCandidateValidator.ts
  - src/service/knowledge/validation/recipe/RecipeParser.ts
  - src/service/knowledge/validation/recipe/index.ts
  - src/shared/sourceRefPath.ts
  - test/support/knowledge-runtime.ts
  - src/infrastructure/vector/HnswVectorAdapter.ts
testPaths:
  - alembic-core-architecture-atlas/probes/decision-paths.test.ts
  - alembic-core-architecture-atlas/probes/persistence-recovery.test.ts
  - test/FailureSemanticsCO3.test.ts
  - test/KnowledgeEntry.test.ts
  - test/KnowledgeFileWriter.test.ts
  - test/KnowledgeProductizationLifecycle.test.ts
  - test/KnowledgeServicePersistence.test.ts
  - test/Lifecycle.test.ts
  - test/support/knowledge-runtime.ts
  - test/unit/RecipeProductionGateway.test.ts
consumerRefs:
  - repository: Alembic
    path: lib/injection/modules/KnowledgeModule.ts
    excerpt: "fileWriter: ct.get('knowledgeFileWriter'),"
    meaning: 宿主构造KnowledgeService并注入真实file-first端口；eventBus与Hook也在此装配
risks:
  - R02：FsSourceRefResolver的lexical containment不能阻止symlink读到根外；本页不据此推断全部来源均安全。
  - 读回wrong-id虽会触发DivergenceError，但既有参数化恢复case没有逐项覆盖该分支。
  - 关系、审计、事件、向量与主写入具有先后/异步边界，不是全链原子事务。
  - V07-S3受控短暂读取失败可使仍存在的文件进入orphan并暂时deprecated；风险观察未修改产品。
diagrams:
  - id: knowledge-lifecycle
    format: state
    title: "候选怎样成为正式知识"
    viewType: S0
    description: "待审核的条目可以直接发布，也可以先暂存。暂存条目已经能被部分功能使用。箭头表示允许的方向，具体操作还要满足内容和检索条件。"
    nodes:
      - id: pending
        role: state
        label: 待审核 pending
      - id: staging
        role: state
        label: 暂存 staging
      - id: active
        role: state
        label: 已发布 active
      - id: evolving
        role: state
        label: 演化中 evolving
      - id: decaying
        role: state
        label: 衰退观察 decaying
      - id: deprecated
        role: state
        label: 已弃用 deprecated
    edges:
      - id: life-pending-staging
        from: pending
        to: staging
        label: 待审核转暂存
        kind: transition
        source:
          path: src/domain/knowledge/Lifecycle.ts
          symbol: VALID_TRANSITIONS
          excerpt: "[Lifecycle.PENDING]: [Lifecycle.STAGING, Lifecycle.ACTIVE, Lifecycle.DEPRECATED],"
        test:
          relation: none
          reason: test/Lifecycle.test.ts 的 validTransitions 数组列有 pending → staging。标题在循环中动态生成，未绑定静态 case。
      - id: life-pending-active
        from: pending
        to: active
        label: 待审核转已发布
        kind: transition
        source:
          path: src/domain/knowledge/Lifecycle.ts
          symbol: VALID_TRANSITIONS
          excerpt: "[Lifecycle.PENDING]: [Lifecycle.STAGING, Lifecycle.ACTIVE, Lifecycle.DEPRECATED],"
        test:
          relation: indirect
          path: test/KnowledgeEntry.test.ts
          caseTitle: "publish: pending → active"
          anchorSymbol: publish
          assertionExcerpt: expect(e.lifecycle).toBe('active');
          assertedBehavior: 实体方法调用 _transition，经 isValidTransition 检查后进入 active
          scenarioKind: positive
      - id: life-pending-deprecated
        from: pending
        to: deprecated
        label: 待审核转已弃用
        kind: transition
        source:
          path: src/domain/knowledge/Lifecycle.ts
          symbol: VALID_TRANSITIONS
          excerpt: "[Lifecycle.PENDING]: [Lifecycle.STAGING, Lifecycle.ACTIVE, Lifecycle.DEPRECATED],"
        test:
          relation: none
          reason: test/Lifecycle.test.ts 的 validTransitions 数组列有 pending → deprecated。标题在循环中动态生成，未绑定静态 case。
      - id: life-staging-active
        from: staging
        to: active
        label: 暂存转已发布
        kind: transition
        source:
          path: src/domain/knowledge/Lifecycle.ts
          symbol: VALID_TRANSITIONS
          excerpt: "[Lifecycle.STAGING]: [Lifecycle.ACTIVE, Lifecycle.PENDING],"
        test:
          relation: none
          reason: test/Lifecycle.test.ts 的 validTransitions 数组列有 staging → active。标题在循环中动态生成，未绑定静态 case。
      - id: life-staging-pending
        from: staging
        to: pending
        label: 暂存转待审核
        kind: transition
        source:
          path: src/domain/knowledge/Lifecycle.ts
          symbol: VALID_TRANSITIONS
          excerpt: "[Lifecycle.STAGING]: [Lifecycle.ACTIVE, Lifecycle.PENDING],"
        test:
          relation: none
          reason: test/Lifecycle.test.ts 的 validTransitions 数组列有 staging → pending。标题在循环中动态生成，未绑定静态 case。
      - id: life-active-evolving
        from: active
        to: evolving
        label: 已发布转演化中
        kind: transition
        source:
          path: src/domain/knowledge/Lifecycle.ts
          symbol: VALID_TRANSITIONS
          excerpt: "[Lifecycle.ACTIVE]: [Lifecycle.EVOLVING, Lifecycle.DECAYING, Lifecycle.DEPRECATED],"
        test:
          relation: none
          reason: test/Lifecycle.test.ts 的 validTransitions 数组列有 active → evolving。标题在循环中动态生成，未绑定静态 case。
      - id: life-active-decaying
        from: active
        to: decaying
        label: 已发布转衰退观察
        kind: transition
        source:
          path: src/domain/knowledge/Lifecycle.ts
          symbol: VALID_TRANSITIONS
          excerpt: "[Lifecycle.ACTIVE]: [Lifecycle.EVOLVING, Lifecycle.DECAYING, Lifecycle.DEPRECATED],"
        test:
          relation: none
          reason: test/Lifecycle.test.ts 的 validTransitions 数组列有 active → decaying。标题在循环中动态生成，未绑定静态 case。
      - id: life-active-deprecated
        from: active
        to: deprecated
        label: 已发布转已弃用
        kind: transition
        source:
          path: src/domain/knowledge/Lifecycle.ts
          symbol: VALID_TRANSITIONS
          excerpt: "[Lifecycle.ACTIVE]: [Lifecycle.EVOLVING, Lifecycle.DECAYING, Lifecycle.DEPRECATED],"
        test:
          relation: indirect
          path: test/KnowledgeEntry.test.ts
          caseTitle: "deprecate: active → deprecated"
          anchorSymbol: deprecate
          assertionExcerpt: expect(e.lifecycle).toBe('deprecated');
          assertedBehavior: 实体方法调用 _transition，经 isValidTransition 检查后进入 deprecated
          scenarioKind: positive
      - id: life-evolving-staging
        from: evolving
        to: staging
        label: 演化中转暂存
        kind: transition
        source:
          path: src/domain/knowledge/Lifecycle.ts
          symbol: VALID_TRANSITIONS
          excerpt: "[Lifecycle.EVOLVING]: [Lifecycle.STAGING, Lifecycle.ACTIVE, Lifecycle.DECAYING],"
        test:
          relation: none
          reason: test/Lifecycle.test.ts 的 validTransitions 数组列有 evolving → staging。标题在循环中动态生成，未绑定静态 case。
      - id: life-evolving-active
        from: evolving
        to: active
        label: 演化中转已发布
        kind: transition
        source:
          path: src/domain/knowledge/Lifecycle.ts
          symbol: VALID_TRANSITIONS
          excerpt: "[Lifecycle.EVOLVING]: [Lifecycle.STAGING, Lifecycle.ACTIVE, Lifecycle.DECAYING],"
        test:
          relation: none
          reason: test/Lifecycle.test.ts 的 validTransitions 数组列有 evolving → active。标题在循环中动态生成，未绑定静态 case。
      - id: life-evolving-decaying
        from: evolving
        to: decaying
        label: 演化中转衰退观察
        kind: transition
        source:
          path: src/domain/knowledge/Lifecycle.ts
          symbol: VALID_TRANSITIONS
          excerpt: "[Lifecycle.EVOLVING]: [Lifecycle.STAGING, Lifecycle.ACTIVE, Lifecycle.DECAYING],"
        test:
          relation: none
          reason: test/Lifecycle.test.ts 的 validTransitions 数组列有 evolving → decaying。标题在循环中动态生成，未绑定静态 case。
      - id: life-decaying-active
        from: decaying
        to: active
        label: 衰退观察转已发布
        kind: transition
        source:
          path: src/domain/knowledge/Lifecycle.ts
          symbol: VALID_TRANSITIONS
          excerpt: "[Lifecycle.DECAYING]: [Lifecycle.ACTIVE, Lifecycle.DEPRECATED],"
        test:
          relation: none
          reason: test/Lifecycle.test.ts 的 validTransitions 数组列有 decaying → active。标题在循环中动态生成，未绑定静态 case。
      - id: life-decaying-deprecated
        from: decaying
        to: deprecated
        label: 衰退观察转已弃用
        kind: transition
        source:
          path: src/domain/knowledge/Lifecycle.ts
          symbol: VALID_TRANSITIONS
          excerpt: "[Lifecycle.DECAYING]: [Lifecycle.ACTIVE, Lifecycle.DEPRECATED],"
        test:
          relation: none
          reason: test/Lifecycle.test.ts 的 validTransitions 数组列有 decaying → deprecated。标题在循环中动态生成，未绑定静态 case。
      - id: life-deprecated-pending
        from: deprecated
        to: pending
        label: 已弃用转待审核
        kind: transition
        source:
          path: src/domain/knowledge/Lifecycle.ts
          symbol: VALID_TRANSITIONS
          excerpt: "[Lifecycle.DEPRECATED]: [Lifecycle.PENDING],"
        test:
          relation: indirect
          path: test/KnowledgeEntry.test.ts
          caseTitle: "reactivate: deprecated → pending"
          anchorSymbol: reactivate
          assertionExcerpt: expect(e.lifecycle).toBe('pending');
          assertedBehavior: 实体方法调用 _transition，经 isValidTransition 检查后进入 pending
          scenarioKind: positive
  - id: knowledge-create
    title: "为什么先写文件再建索引"
    viewType: F1
    description: "正文保存后再写数据库，随后核对读回的条目 ID。只有主写入已确认，才继续更新关系、记录审计和通知其他服务。"
    nodes:
      - id: service
        label: |-
          服务准备实体
          KnowledgeService.create
        role: service
        path: src/service/knowledge/KnowledgeService.ts
        symbol: KnowledgeService
      - id: commit
        label: |-
          提交顺序
          commitKnowledgeWrite
        role: coordinator
        path: src/service/knowledge/commitKnowledgeWrite.ts
        symbol: commitKnowledgeWrite
      - id: file
        label: |-
          Markdown文件端口
          KnowledgeFileStore.persist
        role: port
        path: src/repository/knowledge/KnowledgeFileStore.ts
        symbol: KnowledgeFileStore
      - id: db
        label: |-
          数据库闭包
          repository.create
        role: persistence
      - id: after
        label: 关系、审计与事件
        role: effect
      - id: legacy
        label: 兼容DB-only结果
        role: state
    edges:
      - id: KW-01
        from: service
        to: commit
        label: 传entry、fileStore、commit闭包
        kind: call
        source:
          path: src/service/knowledge/KnowledgeService.ts
          symbol: KnowledgeService
          excerpt: "commit: () => this.repository.create(entry),"
        test:
          relation: indirect
          path: test/KnowledgeServicePersistence.test.ts
          caseTitle: commits durable truth that survives synchronization
          anchorSymbol: run
          assertedBehavior: 通过case内run(command)调用公开KnowledgeService：通过公开服务和真实Markdown/SQLite fixture写入，显式同步后仍保留期待字段
          assertionExcerpt: expect(await env.repo.findById(id)).toMatchObject(expected[command]);
          scenarioKind: positive
      - id: KW-02
        from: commit
        to: file
        label: 先执行同步文件操作
        kind: call
        source:
          path: src/service/knowledge/commitKnowledgeWrite.ts
          symbol: commitKnowledgeWrite
          excerpt: const fileResult = fileStore[fileOperation](entry);
        test:
          relation: indirect
          path: test/KnowledgeServicePersistence.test.ts
          caseTitle: commits durable truth that survives synchronization
          anchorSymbol: run
          assertedBehavior: 通过case内run(command)调用公开KnowledgeService：通过公开服务和真实Markdown/SQLite fixture写入，显式同步后仍保留期待字段
          assertionExcerpt: expect(await env.repo.findById(id)).toMatchObject(expected[command]);
          scenarioKind: positive
      - id: KW-03
        from: commit
        to: db
        label: 文件成功后await commit
        kind: call
        source:
          path: src/service/knowledge/commitKnowledgeWrite.ts
          symbol: commitKnowledgeWrite
          excerpt: const saved = await commit();
        test:
          relation: indirect
          path: test/KnowledgeServicePersistence.test.ts
          caseTitle: commits durable truth that survives synchronization
          anchorSymbol: run
          assertedBehavior: 通过case内run(command)调用公开KnowledgeService：通过公开服务和真实Markdown/SQLite fixture写入，显式同步后仍保留期待字段
          assertionExcerpt: expect(await env.repo.findById(id)).toMatchObject(expected[command]);
          scenarioKind: positive
      - id: KW-04
        from: db
        to: commit
        label: 读回身份必须匹配
        kind: data
        source:
          path: src/service/knowledge/commitKnowledgeWrite.ts
          symbol: commitKnowledgeWrite
          excerpt: if (saved?.id !== entry.id) {
        test:
          relation: indirect
          path: test/KnowledgeServicePersistence.test.ts
          caseTitle: reports %s as divergence and sync can restore the durable file
          anchorSymbol: run
          assertedBehavior: 通过case内run(command)调用公开KnowledgeService：abort/missing-readback/ignored-write三种DB故障导致分歧；删除故障trigger后显式env.sync恢复
          assertionExcerpt: "details: { entryIds: [id], fileOpsCompleted: 1, reconcileVia: 'KnowledgeSyncService.sync' },"
          scenarioKind: recovery
      - id: KW-05
        from: service
        to: after
        label: 持久化之后投射relations
        kind: call
        source:
          path: src/service/knowledge/KnowledgeService.ts
          symbol: KnowledgeService
          excerpt: await this._syncRelationsToGraph(saved.id, saved.relations);
        test:
          relation: none
          reason: 本边展示实际调用顺序；没有为关系、审计、事件的全部交错指定一个覆盖case。
      - id: KW-06
        from: commit
        to: legacy
        label: 未注入文件端口则保留旧返回
        kind: boundary
        source:
          path: src/service/knowledge/commitKnowledgeWrite.ts
          symbol: commitKnowledgeWrite
          excerpt: return commit();
        test:
          relation: indirect
          path: test/KnowledgeServicePersistence.test.ts
          caseTitle: preserves %s null/error and audit ordering
          anchorSymbol: run
          assertedBehavior: 通过case内run(command)调用公开KnowledgeService：legacy DB-only保留null/Error及审计顺序
          assertionExcerpt: "expect(audit).toHaveBeenCalledTimes(command === 'create' ? 0 : 1);"
          scenarioKind: compatibility
  - id: knowledge-recovery
    title: "在哪一步失败，决定怎样恢复"
    viewType: R0
    description: "文件被拒绝时还没提交数据库。文件已保存、索引却失败时，应保留文件，按分歧错误给出的身份核对并显式同步。"
    nodes:
      - id: commit
        label: 提交协调
        role: coordinator
        path: src/service/knowledge/commitKnowledgeWrite.ts
        symbol: commitKnowledgeWrite
      - id: fileError
        label: |-
          FileWriteError
          DB未开始
        role: failure
      - id: divergence
        label: |-
          DivergenceError
          文件保留
        role: failure
      - id: operator
        label: |-
          宿主选择恢复
          排除原故障
        role: boundary
      - id: sync
        label: KnowledgeSyncService.syncAll
        role: service
        path: src/service/knowledge/KnowledgeSyncService.ts
        symbol: KnowledgeSyncService
      - id: markdown
        label: 解析Markdown真相
        role: persistence
      - id: db
        label: upsert数据库索引
        role: persistence
    edges:
      - id: KR-01
        from: commit
        to: fileError
        label: 文件拒绝或抛错
        kind: state
        source:
          path: src/service/knowledge/commitKnowledgeWrite.ts
          symbol: commitKnowledgeWrite
          excerpt: "throw new FileWriteError(fileFailureMessage, { cause: error });"
        test:
          relation: indirect
          path: test/KnowledgeServicePersistence.test.ts
          caseTitle: aborts before DB mutation when the file store rejects the write
          anchorSymbol: run
          assertedBehavior: 通过case内run(command)调用公开KnowledgeService：文件端口拒绝时抛FileWriteError，数据库内容与事件集不变
          assertionExcerpt: expect((await env.repo.findById(id))?.toJSON() ?? null).toEqual(before);
          scenarioKind: negative
      - id: KR-02
        from: commit
        to: divergence
        label: DB失败或身份读回不符
        kind: state
        source:
          path: src/service/knowledge/commitKnowledgeWrite.ts
          symbol: commitKnowledgeWrite
          excerpt: "throw new DivergenceError(dbFailureMessage, details, { cause: error });"
        test:
          relation: indirect
          path: test/KnowledgeServicePersistence.test.ts
          caseTitle: reports %s as divergence and sync can restore the durable file
          anchorSymbol: run
          assertedBehavior: 通过case内run(command)调用公开KnowledgeService：abort/missing-readback/ignored-write三种DB故障导致分歧；删除故障trigger后显式env.sync恢复
          assertionExcerpt: "details: { entryIds: [id], fileOpsCompleted: 1, reconcileVia: 'KnowledgeSyncService.sync' },"
          scenarioKind: recovery
      - id: KR-03
        from: divergence
        to: operator
        label: reconcileVia提供建议，不是自动调用
        kind: recovery
        source:
          path: src/service/knowledge/commitKnowledgeWrite.ts
          symbol: commitKnowledgeWrite
          excerpt: reconcileVia = 'KnowledgeSyncService.sync',
        test:
          relation: indirect
          path: test/KnowledgeServicePersistence.test.ts
          caseTitle: reports %s as divergence and sync can restore the durable file
          anchorSymbol: run
          assertedBehavior: 通过case内run(command)调用公开KnowledgeService：abort/missing-readback/ignored-write三种DB故障导致分歧；删除故障trigger后显式env.sync恢复
          assertionExcerpt: "details: { entryIds: [id], fileOpsCompleted: 1, reconcileVia: 'KnowledgeSyncService.sync' },"
          scenarioKind: recovery
      - id: KR-04
        from: operator
        to: sync
        label: 测试fixture显示显式sync调用绑定
        kind: binding
        source:
          path: test/support/knowledge-runtime.ts
          symbol: createKnowledgeRuntime
          excerpt: "sync: () => new KnowledgeSyncService(root).syncAll(runtime.sqlite),"
        test:
          relation: indirect
          path: test/KnowledgeServicePersistence.test.ts
          caseTitle: reports %s as divergence and sync can restore the durable file
          anchorSymbol: run
          assertedBehavior: 通过case内run(command)调用公开KnowledgeService：abort/missing-readback/ignored-write三种DB故障导致分歧；删除故障trigger后显式env.sync恢复
          assertionExcerpt: "details: { entryIds: [id], fileOpsCompleted: 1, reconcileVia: 'KnowledgeSyncService.sync' },"
          scenarioKind: recovery
      - id: KR-05
        from: sync
        to: markdown
        label: syncAll显式调用sync扫描读取
        kind: call
        source:
          path: src/service/knowledge/KnowledgeSyncService.ts
          symbol: KnowledgeSyncService
          excerpt: const syncReport = this.sync(db, opts);
        test:
          relation: indirect
          path: test/KnowledgeServicePersistence.test.ts
          caseTitle: commits durable truth that survives synchronization
          anchorSymbol: run
          assertedBehavior: 通过case内run(command)调用公开KnowledgeService：通过公开服务和真实Markdown/SQLite fixture写入，显式同步后仍保留期待字段
          assertionExcerpt: expect(await env.repo.findById(id)).toMatchObject(expected[command]);
          scenarioKind: positive
      - id: KR-06
        from: markdown
        to: db
        label: 解析和hash检查后upsert
        kind: data
        source:
          path: src/service/knowledge/KnowledgeSyncService.ts
          symbol: KnowledgeSyncService
          excerpt: upsertStmt?.run(...Object.values(row));
        test:
          relation: indirect
          path: test/KnowledgeServicePersistence.test.ts
          caseTitle: commits durable truth that survives synchronization
          anchorSymbol: run
          assertedBehavior: 通过case内run(command)调用公开KnowledgeService：通过公开服务和真实Markdown/SQLite fixture写入，显式同步后仍保留期待字段
          assertionExcerpt: expect(await env.repo.findById(id)).toMatchObject(expected[command]);
          scenarioKind: positive
  - id: r3-authoring-and-sync-effects
    title: "校验、创建和后续维护各确认什么"
    description: "批量提交会逐项检查，前一项成功不会因为后一项被拒绝而消失。创建后还有质量评估，显式同步后还可能需要向量维护。"
    viewType: A1
    nodes:
      - id: gw
        label: "批量提交"
        role: service
      - id: validator
        label: "内容和重复检查"
        role: service
      - id: rejected
        label: "拒绝该条"
        role: failure
      - id: create
        label: "逐条创建"
        role: service
      - id: quality
        label: "质量评分"
        role: effect
      - id: sync
        label: "显式同步"
        role: boundary
      - id: db
        label: "更新数据库索引"
        role: persistence
      - id: vector
        label: "向量维护"
        role: effect
    edges:
      - id: K3-E1
        from: gw
        to: validator
        label: "先校验"
        kind: call
        source:
          path: src/service/knowledge/RecipeProductionGateway.ts
          symbol: RecipeProductionGateway
          excerpt: const validation = validator.validate(item as Record<string, unknown>, {
        test:
          relation: indirect
          path: test/unit/RecipeProductionGateway.test.ts
          caseTitle: 应拒绝缺少必填字段的候选
          anchorSymbol: gateway
          assertedBehavior: gateway真实validate路径，mock知识服务未创建；仅控制流证据
          assertionExcerpt: expect(result.rejected[0].reason).toBe('validation_failed');
          scenarioKind: negative
      - id: K3-E2
        from: "validator"
        to: rejected
        label: "校验失败"
        kind: state
        source:
          path: src/service/knowledge/RecipeProductionGateway.ts
          symbol: RecipeProductionGateway
          excerpt: "reason: 'validation_failed',"
        test:
          relation: indirect
          path: test/unit/RecipeProductionGateway.test.ts
          caseTitle: 应拒绝缺少必填字段的候选
          anchorSymbol: gateway
          assertedBehavior: gateway真实validate路径，mock知识服务未创建；仅控制流证据
          assertionExcerpt: expect(result.rejected[0].reason).toBe('validation_failed');
          scenarioKind: negative
      - id: K3-E3
        from: "validator"
        to: create
        label: "校验通过"
        kind: call
        source:
          path: src/service/knowledge/RecipeProductionGateway.ts
          symbol: RecipeProductionGateway
          excerpt: const saved = await this.#knowledgeService.create(data, { userId });
        test:
          relation: indirect
          path: test/unit/RecipeProductionGateway.test.ts
          caseTitle: 应通过验证并创建有效 Recipe
          anchorSymbol: gateway
          assertedBehavior: 入口实际校验后调用mock知识服务并尝试评分；非真实磁盘持久化证据
          assertionExcerpt: expect(deps.knowledgeService.updateQuality).toHaveBeenCalledOnce();
          scenarioKind: positive
      - id: K3-E4
        from: "create"
        to: quality
        label: "写入后评分"
        kind: call
        source:
          path: src/service/knowledge/RecipeProductionGateway.ts
          symbol: RecipeProductionGateway
          excerpt: await this.#knowledgeService.updateQuality(saved.id, { userId });
        test:
          relation: indirect
          path: test/unit/RecipeProductionGateway.test.ts
          caseTitle: Quality scoring 失败不应阻塞创建
          anchorSymbol: gateway
          assertedBehavior: mock updateQuality抛错，已创建实体仍保留created结果
          assertionExcerpt: expect(result.created).toHaveLength(1);
          scenarioKind: fallback
      - id: K3-E5
        from: sync
        to: db
        label: "扫描文件"
        kind: call
        source:
          path: src/service/knowledge/KnowledgeSyncService.ts
          symbol: KnowledgeSyncService
          excerpt: const syncReport = this.sync(db, opts);
        test:
          relation: indirect
          path: test/KnowledgeProductizationLifecycle.test.ts
          caseTitle: deprecates an orphan for an empty corpus and awaits authoritative vector maintenance
          anchorSymbol: sync
          assertedBehavior: 真实Markdown/DB孤儿处理+受控维护Promise，syncAll等待后置维护；不证明维护失败原子性
          assertionExcerpt: expect(settled).toBe(false);
          scenarioKind: positive
      - id: K3-E6
        from: "db"
        to: vector
        label: "索引更新后"
        kind: call
        source:
          path: src/service/knowledge/KnowledgeSyncService.ts
          symbol: KnowledgeSyncService
          excerpt: report.vectorMaintenanceReport = await this.#vectorMaintenance.reconcileAuthoritativeCorpus();
        test:
          relation: indirect
          path: test/KnowledgeProductizationLifecycle.test.ts
          caseTitle: deprecates an orphan for an empty corpus and awaits authoritative vector maintenance
          anchorSymbol: sync
          assertedBehavior: 真实Markdown/DB孤儿处理+受控维护Promise，syncAll等待后置维护；不证明维护失败原子性
          assertionExcerpt: expect(settled).toBe(false);
          scenarioKind: positive
  - id: knowledge-delete-recovery
    title: "删除失败后先确认主记录是否存在"
    viewType: R0
    description: "文件删除后要清理反向引用和数据库记录。若失败发生在后续通知阶段，重试删除已经无法修复通知。"
    nodes:
      - id: d1
        label: 现存id / delete
        role: operation
      - id: d2
        label: 同步owner检查与remove
        role: operation
      - id: d3
        label: await逐个referrer更新
        role: operation
      - id: d4
        label: await目标/FK事务
        role: operation
      - id: d5
        label: 兼容清理 / non-blocking audit
        role: operation
      - id: d6
        label: 同步emit / 返回
        role: operation
      - id: df
        label: FileWriteError
        role: operation
      - id: dd
        label: DivergenceError
        role: operation
      - id: dp
        label: 后置错误 / 已删除
        role: operation
      - id: dr
        label: 调用者读回并选择动作
        role: boundary
    edges:
      - id: kd-1
        from: d1
        to: d2
        label: file-first协调器选择remove
        kind: call
        source:
          path: src/service/knowledge/KnowledgeService.ts
          symbol: KnowledgeService
          excerpt: "fileOperation: 'remove',"
        test:
          relation: direct
          path: test/KnowledgeServicePersistence.test.ts
          caseTitle: preserves DB truth on %s failure
          anchorSymbol: service
          assertedBehavior: unlink拒绝后文件和主行仍在，未发删除事件。
          assertionExcerpt: expect(fs.existsSync(file)).toBe(true);
          scenarioKind: rejected
      - id: kd-2
        from: d2
        to: d3
        label: 文件完成后await反向引用更新
        kind: call
        source:
          path: src/service/knowledge/KnowledgeService.ts
          symbol: KnowledgeService
          excerpt: await this.#removeReverseRelationsDurably(id);
        test:
          relation: direct
          path: test/KnowledgeServicePersistence.test.ts
          caseTitle: keeps reverse-reference cleanup durable after deleting its target
          anchorSymbol: service
          assertedBehavior: 删除目标后反向引用清理在显式sync之后仍保持。
          assertionExcerpt: expect(await related()).toEqual([]);
          scenarioKind: normal
      - id: kd-3
        from: d3
        to: d4
        label: referrer后提交目标事务
        kind: call
        source:
          path: src/service/knowledge/KnowledgeService.ts
          symbol: KnowledgeService
          excerpt: const deleted = await this.repository.delete(id);
        test:
          relation: direct
          path: test/KnowledgeServicePersistence.test.ts
          caseTitle: deletes dependent proposal, warning and lifecycle rows in the repository transaction
          anchorSymbol: service
          assertedBehavior: 目标/FK事务拒绝时保留从表；排故后service.delete清理主行与所列从表。
          assertionExcerpt: "expect(db.prepare(`SELECT count(*) AS n FROM ${table}`).get()).toEqual({ n: 0 });"
          scenarioKind: recovered
      - id: kd-4
        from: d4
        to: d5
        label: 目标事务后兼容清理与audit
        kind: call
        source:
          path: src/service/knowledge/KnowledgeService.ts
          symbol: KnowledgeService
          excerpt: await this._audit('delete_knowledge', id, context.userId, {
        test:
          relation: direct
          path: alembic-core-architecture-atlas/probes/persistence-recovery.test.ts
          caseTitle: deletion listener failure does not restore committed truth
          anchorSymbol: service
          assertedBehavior: 审计拒绝不阻断；同步事件报错发生在删除后，再delete得到NotFound。
          assertionExcerpt: expect({ auditAttempts, listenerAttempts }).toEqual(
          scenarioKind: observed-boundary
      - id: kd-5
        from: d5
        to: d6
        label: 同步emit不等于消费者已耐久
        kind: call
        source:
          path: src/service/knowledge/KnowledgeService.ts
          symbol: KnowledgeService
          excerpt: "this._eventBus.emit('knowledge:deleted', { entryId: id });"
        test:
          relation: direct
          path: alembic-core-architecture-atlas/probes/persistence-recovery.test.ts
          caseTitle: deletion listener failure does not restore committed truth
          anchorSymbol: service
          assertedBehavior: 审计拒绝不阻断；同步事件报错发生在删除后，再delete得到NotFound。
          assertionExcerpt: expect({ auditAttempts, listenerAttempts }).toEqual(
          scenarioKind: observed-boundary
      - id: kd-6
        from: d2
        to: df
        label: 文件拒绝阻断DB
        kind: state
        source:
          path: src/service/knowledge/commitKnowledgeWrite.ts
          symbol: commitKnowledgeWrite
          excerpt: "throw new FileWriteError(fileFailureMessage, { cause: error });"
        test:
          relation: direct
          path: test/KnowledgeServicePersistence.test.ts
          caseTitle: preserves DB truth on %s failure
          anchorSymbol: service
          assertedBehavior: unlink拒绝后文件和主行仍在，未发删除事件。
          assertionExcerpt: expect(fs.existsSync(file)).toBe(true);
          scenarioKind: rejected
      - id: kd-7
        from: d4
        to: dd
        label: 文件/DB分歧外抛
        kind: state
        source:
          path: src/service/knowledge/commitKnowledgeWrite.ts
          symbol: commitKnowledgeWrite
          excerpt: "throw new DivergenceError(dbFailureMessage, details, { cause: error });"
        test:
          relation: direct
          path: test/KnowledgeServicePersistence.test.ts
          caseTitle: reports a DB %s after file removal and supports retry
          anchorSymbol: service
          assertedBehavior: ABORT后目标文件已无、主行仍在；同ID再次delete完成清理。
          assertionExcerpt: expect(await env.repo.findById(id)).toBeNull();
          scenarioKind: recovered
      - id: kd-8
        from: d6
        to: dp
        label: listener拒绝不补回真相
        kind: state
        source:
          path: src/service/knowledge/KnowledgeService.ts
          symbol: KnowledgeService
          excerpt: this.logger.error('Error deleting knowledge entry', {
        test:
          relation: direct
          path: alembic-core-architecture-atlas/probes/persistence-recovery.test.ts
          caseTitle: deletion listener failure does not restore committed truth
          anchorSymbol: service
          assertedBehavior: 审计拒绝不阻断；同步事件报错发生在删除后，再delete得到NotFound。
          assertionExcerpt: expect({ auditAttempts, listenerAttempts }).toEqual(
          scenarioKind: observed-boundary
      - id: kd-9
        from: dd
        to: dr
        label: 调用方按reconcileVia检查
        kind: recovery
        source:
          path: src/service/knowledge/KnowledgeService.ts
          symbol: KnowledgeService
          excerpt: "reconcileVia: 'KnowledgeService.delete',"
        test:
          relation: direct
          path: alembic-core-architecture-atlas/probes/persistence-recovery.test.ts
          caseTitle: deletion DB failure leaves a retryable identity
          anchorSymbol: service
          assertedBehavior: 同一fixture记录文件先删、DB拒绝、同ID重试后主行消失与事件一次。
          assertionExcerpt: expect(recovered).toEqual(
          scenarioKind: recovered
      - id: kd-10
        from: dr
        to: d1
        label: 仍有主行才显式同ID重试
        kind: recovery
        source:
          path: src/service/knowledge/KnowledgeService.ts
          symbol: KnowledgeService
          excerpt: const entry = await this._findOrThrow(id);
        test:
          relation: direct
          path: alembic-core-architecture-atlas/probes/persistence-recovery.test.ts
          caseTitle: deletion DB failure leaves a retryable identity
          anchorSymbol: service
          assertedBehavior: 同一fixture记录文件先删、DB拒绝、同ID重试后主行消失与事件一次。
          assertionExcerpt: expect(recovered).toEqual(
          scenarioKind: recovered
      - id: kd-11
        from: dp
        to: dr
        label: 主行已无则检查消费方
        kind: boundary
        source:
          path: src/service/knowledge/KnowledgeService.ts
          symbol: KnowledgeService
          excerpt: throw new NotFoundError('Knowledge entry not found', 'knowledge', id);
        test:
          relation: direct
          path: alembic-core-architecture-atlas/probes/persistence-recovery.test.ts
          caseTitle: deletion listener failure does not restore committed truth
          anchorSymbol: service
          assertedBehavior: 审计拒绝不阻断；同步事件报错发生在删除后，再delete得到NotFound。
          assertionExcerpt: expect({ auditAttempts, listenerAttempts }).toEqual(
          scenarioKind: observed-boundary
  - id: knowledge-sync-post-maintenance
    title: "同步返回后还要看哪份报告"
    viewType: R0
    description: "数据库同步先发生。后续维护返回只代表调用结束，实际索引状态还要读维护报告和存储。同一次扫描中的读取异常也要单独检查。"
    nodes:
      - id: s1
        label: 显式syncAll
        role: operation
      - id: s2
        label: sync逐文件 / 登记id / upsert
        role: operation
      - id: s3
        label: orphan检查 / 可deprecate
        role: operation
      - id: s4
        label: await注入维护端口
        role: operation
      - id: s5
        label: completed + unknown report
        role: operation
      - id: s6
        label: reject / DB效果仍在
        role: operation
      - id: s7
        label: 调用方读回DB与store
        role: boundary
      - id: s8
        label: 非PersistenceError skip
        role: operation
      - id: s9
        label: dryRun或未配置跳过维护
        role: operation
    edges:
      - id: ks-1
        from: s1
        to: s2
        label: 同步先执行
        kind: call
        source:
          path: src/service/knowledge/KnowledgeSyncService.ts
          symbol: KnowledgeSyncService
          excerpt: const syncReport = this.sync(db, opts);
        test:
          relation: direct
          path: alembic-core-architecture-atlas/probes/persistence-recovery.test.ts
          caseTitle: sync maintenance rejection preserves DB changes and recovers the real vector store
          anchorSymbol: sync
          assertedBehavior: 维护端口拒绝时DB已deprecated且region仍在；显式重试后真实HNSW新adapter重开无遗留向量。
          assertionExcerpt: expect(recovered.reopenedIds).toEqual([]);
          scenarioKind: recovered
      - id: ks-2
        from: s2
        to: s3
        label: 循环结束后检查未登记id
        kind: call
        source:
          path: src/service/knowledge/KnowledgeSyncService.ts
          symbol: KnowledgeSyncService
          excerpt: report.orphaned = this._detectOrphans(repo, syncedIds, dryRun);
        test:
          relation: direct
          path: alembic-core-architecture-atlas/probes/persistence-recovery.test.ts
          caseTitle: sync read failure and real file absence produce distinguishable orphan observations
          anchorSymbol: sync
          assertedBehavior: 受控短暂读取失败可把仍存在的文件判作orphan；排故重扫恢复文件中的lifecycle。
          assertionExcerpt: expect(recovered).toMatchObject(
          scenarioKind: risk-observed
      - id: ks-3
        from: s2
        to: s8
        label: 普通异常记录并skip
        kind: state
        source:
          path: src/service/knowledge/KnowledgeSyncService.ts
          symbol: KnowledgeSyncService
          excerpt: report.skipped++;
        test:
          relation: direct
          path: alembic-core-architecture-atlas/probes/persistence-recovery.test.ts
          caseTitle: sync read failure and real file absence produce distinguishable orphan observations
          anchorSymbol: sync
          assertedBehavior: 受控短暂读取失败可把仍存在的文件判作orphan；排故重扫恢复文件中的lifecycle。
          assertionExcerpt: expect(recovered).toMatchObject(
          scenarioKind: risk-observed
      - id: ks-4
        from: s8
        to: s3
        label: 未登记id仍可能被选中
        kind: state
        source:
          path: src/service/knowledge/KnowledgeSyncService.ts
          symbol: KnowledgeSyncService
          excerpt: report.orphaned = this._detectOrphans(repo, syncedIds, dryRun);
        test:
          relation: direct
          path: alembic-core-architecture-atlas/probes/persistence-recovery.test.ts
          caseTitle: sync read failure and real file absence produce distinguishable orphan observations
          anchorSymbol: sync
          assertedBehavior: 受控短暂读取失败可把仍存在的文件判作orphan；排故重扫恢复文件中的lifecycle。
          assertionExcerpt: expect(recovered).toMatchObject(
          scenarioKind: risk-observed
      - id: ks-5
        from: s3
        to: s4
        label: 直接DB变化后才await维护
        kind: call
        source:
          path: src/service/knowledge/KnowledgeSyncService.ts
          symbol: KnowledgeSyncService
          excerpt: report.vectorMaintenanceReport = await this.#vectorMaintenance.reconcileAuthoritativeCorpus();
        test:
          relation: direct
          path: test/KnowledgeProductizationLifecycle.test.ts
          caseTitle: deprecates an orphan for an empty corpus and awaits authoritative vector maintenance
          anchorSymbol: sync
          assertedBehavior: 空文件语料仍做孤儿检查；syncAll等待维护Promise后返回。
          assertionExcerpt: expect(settled).toBe(false);
          scenarioKind: normal
      - id: ks-6
        from: s4
        to: s5
        label: resolve只标调用完成
        kind: state
        source:
          path: src/service/knowledge/KnowledgeSyncService.ts
          symbol: KnowledgeSyncService
          excerpt: report.vectorMaintenanceStatus = 'completed';
        test:
          relation: direct
          path: alembic-core-architecture-atlas/probes/persistence-recovery.test.ts
          caseTitle: sync completed can carry a failed maintenance business report
          anchorSymbol: sync
          assertedBehavior: completed只说明端口resolve；嵌套业务报告仍可failed。
          assertionExcerpt: expect(report.vectorMaintenanceStatus).toBe('completed');
          scenarioKind: observed-boundary
      - id: ks-7
        from: s4
        to: s6
        label: reject传播 / 不撤销sync
        kind: state
        source:
          path: src/service/knowledge/KnowledgeSyncService.ts
          symbol: KnowledgeSyncService
          excerpt: report.vectorMaintenanceReport = await this.#vectorMaintenance.reconcileAuthoritativeCorpus();
        test:
          relation: direct
          path: alembic-core-architecture-atlas/probes/persistence-recovery.test.ts
          caseTitle: sync maintenance rejection preserves DB changes and recovers the real vector store
          anchorSymbol: sync
          assertedBehavior: 维护端口拒绝时DB已deprecated且region仍在；显式重试后真实HNSW新adapter重开无遗留向量。
          assertionExcerpt: expect(recovered.reopenedIds).toEqual([]);
          scenarioKind: recovered
      - id: ks-8
        from: s6
        to: s7
        label: 调用方保留残留与诊断
        kind: boundary
        source:
          path: src/service/knowledge/KnowledgeSyncService.ts
          symbol: KnowledgeSyncService
          excerpt: const syncReport = this.sync(db, opts);
        test:
          relation: direct
          path: alembic-core-architecture-atlas/probes/persistence-recovery.test.ts
          caseTitle: sync maintenance rejection preserves DB changes and recovers the real vector store
          anchorSymbol: sync
          assertedBehavior: 维护端口拒绝时DB已deprecated且region仍在；显式重试后真实HNSW新adapter重开无遗留向量。
          assertionExcerpt: expect(recovered.reopenedIds).toEqual([]);
          scenarioKind: recovered
      - id: ks-9
        from: s7
        to: s1
        label: 排故后显式重调
        kind: recovery
        source:
          path: src/service/knowledge/KnowledgeSyncService.ts
          symbol: KnowledgeSyncService
          excerpt: const syncReport = this.sync(db, opts);
        test:
          relation: direct
          path: alembic-core-architecture-atlas/probes/persistence-recovery.test.ts
          caseTitle: sync maintenance rejection preserves DB changes and recovers the real vector store
          anchorSymbol: sync
          assertedBehavior: 维护端口拒绝时DB已deprecated且region仍在；显式重试后真实HNSW新adapter重开无遗留向量。
          assertionExcerpt: expect(recovered.reopenedIds).toEqual([]);
          scenarioKind: recovered
      - id: ks-10
        from: s1
        to: s9
        label: dryRun / 未配置有独立状态
        kind: state
        source:
          path: src/service/knowledge/KnowledgeSyncService.ts
          symbol: KnowledgeSyncService
          excerpt: "vectorMaintenanceStatus: opts.dryRun ? 'skipped-dry-run' : 'not-configured',"
        test:
          relation: direct
          path: alembic-core-architecture-atlas/probes/persistence-recovery.test.ts
          caseTitle: sync read failure and real file absence produce distinguishable orphan observations
          anchorSymbol: sync
          assertedBehavior: 受控短暂读取失败可把仍存在的文件判作orphan；排故重扫恢复文件中的lifecycle。
          assertionExcerpt: expect(recovered).toMatchObject(
          scenarioKind: risk-observed
  - id: markdown-identity
    title: 文件同名，能直接覆盖吗？
    description: 标题和条目编号不同仍可能生成相同文件名。写入器在替换目标前核对文件归属。这里只展开创建和修改，删除的恢复规则另见上图。
    viewType: F1
    nodes:
      - id: markdown-identity-n0
        label: 确定存储位置
        role: entry
      - id: markdown-identity-n1
        label: 生成文件名
        role: service
      - id: markdown-identity-n2
        label: 检查目标归属
        role: service
      - id: markdown-identity-n3
        label: 拒绝覆盖
        role: failure
      - id: markdown-identity-n4
        label: 文件写入错误
        role: failure
      - id: markdown-identity-n5
        label: 持久化新文件
        role: store
      - id: markdown-identity-n6
        label: 清理旧路径
        role: service
      - id: markdown-identity-n7
        label: 提交数据库
        role: store
    edges:
      - id: FILE-01
        from: markdown-identity-n0
        to: markdown-identity-n1
        label: 候选与正式目录分开
        kind: data
        source:
          path: src/service/knowledge/KnowledgeFileWriter.ts
          symbol: KnowledgeFileWriter
          excerpt: "const baseDir = entry.isCandidate() ? this.candidatesDir : this.recipesDir;"
        test:
          relation: none
          reason: 图中只说明目录选择。
      - id: FILE-02
        from: markdown-identity-n1
        to: markdown-identity-n2
        label: 优先用规范化的触发词
        kind: data
        source:
          path: src/service/knowledge/KnowledgeFileWriter.ts
          symbol: _slugFilename
          excerpt: return `${clean}.md`;
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: rejects a second owner of the same markdown slug
          anchorSymbol: contender
          assertionExcerpt: "expect(observed).toEqual({ refused: true, unchanged: true, sourceRestored: true });"
          assertedBehavior: 同目录两条知识的触发词生成同一文件名时，第二个身份不能覆盖原文件。
          scenarioKind: rejected
      - id: FILE-03
        from: markdown-identity-n2
        to: markdown-identity-n3
        label: 存在且无法确认同一身份
        kind: boundary
        source:
          path: src/service/knowledge/KnowledgeFileWriter.ts
          symbol: KnowledgeFileWriter
          excerpt: if (fs.existsSync(filePath) && !this.#isOwnedFile(filePath, entry.id, 'persist')) {
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: rejects a second owner of the same markdown slug
          anchorSymbol: contender
          assertionExcerpt: "expect(observed).toEqual({ refused: true, unchanged: true, sourceRestored: true });"
          assertedBehavior: 同目录两条知识的触发词生成同一文件名时，第二个身份不能覆盖原文件。
          scenarioKind: rejected
      - id: FILE-04
        from: markdown-identity-n3
        to: markdown-identity-n4
        label: 写入器返回空值
        kind: recovery
        source:
          path: src/service/knowledge/commitKnowledgeWrite.ts
          symbol: commitKnowledgeWrite
          excerpt: throw new Error('Knowledge file store returned null');
        test:
          relation: none
          reason: 碰撞实验止于文件端口，协调器错误另由既有服务用例覆盖。
      - id: FILE-05
        from: markdown-identity-n2
        to: markdown-identity-n5
        label: 新路径或同一条目
        kind: call
        source:
          path: src/service/knowledge/KnowledgeFileWriter.ts
          symbol: KnowledgeFileWriter
          excerpt: this._writeDurable(filePath, markdown);
        test:
          relation: none
          reason: 正常持久化分支，碰撞实验只用于拒写。
      - id: FILE-06
        from: markdown-identity-n5
        to: markdown-identity-n6
        label: 新文件已写入
        kind: call
        source:
          path: src/service/knowledge/KnowledgeFileWriter.ts
          symbol: KnowledgeFileWriter
          excerpt: this._cleanupOldFile(entry, filePath, previousSourceFile);
        test:
          relation: none
          reason: 旧路径清理发生在新文件替换之后。
      - id: FILE-07
        from: markdown-identity-n6
        to: markdown-identity-n7
        label: 文件端口成功返回
        kind: call
        source:
          path: src/service/knowledge/commitKnowledgeWrite.ts
          symbol: commitKnowledgeWrite
          excerpt: const saved = await commit();
        test:
          relation: none
          reason: 数据库动作属于上层协调器。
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
    create:
      path: src/service/knowledge/KnowledgeService.ts
      symbol: KnowledgeService
      start: 214
      end: 223
      match: commitKnowledgeWrite
    startFile:
      path: src/service/knowledge/commitKnowledgeWrite.ts
      symbol: commitKnowledgeWrite
      start: 42
      end: 48
      match: fileResult === null
    submit:
      path: src/service/knowledge/commitKnowledgeWrite.ts
      symbol: commitKnowledgeWrite
      start: 68
      end: 77
      match: saved?.id
    abort:
      path: src/service/knowledge/commitKnowledgeWrite.ts
      symbol: commitKnowledgeWrite
      start: 78
      end: 91
      match: DivergenceError
    noCommit:
      path: src/service/knowledge/commitKnowledgeWrite.ts
      symbol: commitKnowledgeWrite
      start: 58
      end: 65
      match: FileWriteError
    parse:
      path: src/service/knowledge/KnowledgeSyncService.ts
      symbol: KnowledgeSyncService
      start: 183
      end: 196
      match: parsed.id
    upsert:
      path: src/service/knowledge/KnowledgeSyncService.ts
      symbol: KnowledgeSyncService
      start: 214
      end: 227
      match: upsertStmt
    maintenance:
      path: src/service/knowledge/KnowledgeSyncService.ts
      symbol: KnowledgeSyncService
      start: 104
      end: 120
      match: vectorMaintenanceReport
    successAssertion:
      path: test/KnowledgeServicePersistence.test.ts
      symbol: commits durable truth that survives synchronization
      start: 131
      end: 137
      match: await env.sync()
      relation: indirect
  groups:
    - id: write
      label: 写入恢复
      question: 文件已经写好，数据库里为什么还没有？
      subject: 新建 K-05，初始没有文件或主行。启用真实文件端口，假定条目保持 pending。只讨论单条创建，不合并批处理事务。
      axes:
        - 文件返回
        - 数据库动作
        - 出错后
      fields:
        - - file
          - Markdown
          - sourceFile
          - 尚无文件
        - - db
          - 主记录
          - knowledge_entries.id
          - 尚无主行
        - - event
          - 创建事件
          - knowledge:changed · create
          - 未发出
        - - vector
          - 向量维护
          - vectorMaintenanceStatus
          - 未验证
        - - visible
          - 检索结果
          - 按 ID 查询
          - 未验证
      contract: "@alembic/core/knowledge · KnowledgeService.create 把文件端口、条目和异步提交回调交给 commitKnowledgeWrite。成功校验的是同一 ID。文件已成功后的错误用
        DivergenceError 报告，不自动撤销文件或执行 sync。"
      steps:
        KW-01:
          edge: KW-01
          actor: KnowledgeService
          action: 准备条目
          rule: 已接入文件端口，才走文件优先路径。
          result: 数据库创建作为回调传入，尚未执行。
          changes: {}
          source: create
        KW-02:
          edge: KW-02
          actor: commitKnowledgeWrite
          action: 保存文件
          rule: 本例文件端口返回写入结果。
          result: 文件已保留，fileOpsCompleted 记为 1。
          changes:
            file: 已写入 · K-05
          source: startFile
        denied:
          edge: KW-02
          actor: 文件端口
          action: 拒绝文件
          rule: 模拟端口直接返回 null，没有实际写入。
          result: 协调器停止，数据库回调没有运行。
          changes:
            file: 未写入
            db: 未执行 · 无主行
          source: startFile
        KR-01:
          edge: KR-01
          actor: 写入协调器
          action: 报告文件失败
          rule: 文件端口已经拒绝。
          result: 抛出 FileWriteError，不继续提交。
          changes: {}
          source: noCommit
        KW-03:
          edge: KW-03
          actor: 知识仓储
          action: 创建主行
          rule: 本次 INSERT 完成，回调返回写后记录。
          result: 同一条目已有数据库记录。
          changes:
            db: 已提交 · pending
          source: submit
        KW-04:
          edge: KW-04
          actor: 写入协调器
          action: 确认 ID
          rule: 返回的 saved.id 与提交 ID 相同。
          result: 协调器返回对象。后续关系投影、事件和公开状态在本段之外。
          changes:
            db: 同 ID · pending
            event: 后续未验证
          source: submit
        failed:
          edge: KW-03
          actor: 知识仓储
          action: 插入被拒
          rule: 仅选择测试中的 BEFORE INSERT RAISE(ABORT) 分支，不外推到其他读回异常。
          result: 该 INSERT 被中止。按本例前提，同一 ID 仍无主行。
          changes:
            db: 插入中止 · 无主行
          source: submit
        KR-02:
          edge: KR-02
          actor: 写入协调器
          action: 返回分歧
          rule: 文件已成功，提交回调抛错。
          result: 保留文件，返回 entryIds 与修复建议。没有隐式回滚、事件或自动重试。
          changes: {}
          source: abort
        release:
          edge: KR-04
          actor: 调用方
          action: 解除故障
          rule: 确认源目录和文件 ID 无误，测试先移除拒绝写入的触发器。
          result: 只有调用方显式发起同步才进入修复。
          changes: {}
          source: syncTest
        KR-05:
          edge: KR-05
          actor: KnowledgeSyncService
          action: 扫描文件
          rule: 正文可解析且携带 ID，继续检查摘要。
          result: 本次扫描找到 K-05。只完成解析还不等于写库。
          changes: {}
          source: parse
        KR-06:
          edge: KR-06
          actor: 同步适配器
          action: 恢复主行
          rule: 非 dryRun，按 ID 进行 upsert，随后按原 ID 重新读取。
          result: 本例读回 pending。同步绕过创建事件，不能补发原调用的返回值。
          changes:
            db: 同 ID · pending
            event: 未发出
          source: upsert
        dry:
          edge: ks-10
          actor: KnowledgeSyncService
          action: 只扫描
          rule: dryRun 为真时跳过 upsert。
          result: 即使 synced 计数增加，本次也没有写主行。
          changes:
            vector: skipped-dry-run
          source: upsert
      cases:
        - id: split
          title: 库写入中断
          inputs:
            - 成功
            - INSERT 被拒
            - 停在错误
          path:
            - KW-01
            - KW-02
            - failed
            - KR-02
          final: 保留文件，数据库仍缺这条记录。
          returned: DivergenceError
          remains: 本例能推断主行缺失，因为目标起初不存在且在 INSERT 前中止。若只知道读回 ID 不符，必须重新查询。
          route: split
          against: repair
          boundary: 测试覆盖分歧错误、fileOpsCompleted = 1 和无事件。错误发生后立刻读取数据库的值没有单独断言。
        - id: repair
          title: 排故后同步
          inputs:
            - 成功
            - INSERT 被拒
            - 解除故障后显式同步
          path:
            - KW-01
            - KW-02
            - failed
            - KR-02
            - release
            - KR-05
            - KR-06
          final: 同一份文件补回主行，原创建事件没有重放。
          returned: sync → pending
          remains: 原创建仍以错误结束。还要看向量维护报告、来源和搜索，不能从数据库有行推断全部可见。
          route: repair
          against: split
          recover: release
        - id: saved
          title: 正常创建
          inputs:
            - 成功
            - 正常提交
            - 无需恢复
          path:
            - KW-01
            - KW-02
            - KW-03
            - KW-04
          final: 文件与主行对得上，审核和检索另查。
          returned: 返回同 ID 的记录
          remains: 本路径止于协调器成功返回。同步后的持久性用例未证明公开发布。
          route: saved
          against: split
          assertion: successAssertion
        - id: blocked
          title: 文件拒写
          inputs:
            - 返回 null
            - 未执行
            - 停在错误
          path:
            - KW-01
            - denied
            - KR-01
          final: 未提交主行，没有本次可用的新文件。
          returned: FileWriteError
          remains: 文件端口尚未产生新文件，重扫不会替代创建。排故后核对原 ID 才能决定是否重新提交。
          route: blocked
          against: split
        - id: dry
          title: 只演练同步
          inputs:
            - 成功
            - INSERT 被拒
            - 解除故障后 dryRun
          path:
            - KW-01
            - KW-02
            - failed
            - KR-02
            - release
            - KR-05
            - dry
          final: 文件仍在，演练没有改变主行。
          returned: dryRun · 未写入
          remains: 改用真实同步前，先确认 ID、文件可读性和写入条件。没有把扫描次数当成恢复量。
          against: repair
          recover: release
          boundary: 仅源码推导。真实同步的断言不能证明这次 dryRun 发生了写入。
readingLab:
  title: "超时约定写到了哪里？"
  record: "以启用文件存储的普通创建为例。Markdown 保存正文，SQLite 保存可查询的记录，搜索和规则使用另有条件。"
  contract: "宿主从 @alembic/core/knowledge 取得 KnowledgeService 并提交条目，Core 调用文件端口与数据库回调。成功返回条目，分歧返回 ID 和修复建议。审核与对外发布由调用方另行确认。"
  rows: [["Markdown","无新文件","文件端口与条目ID"],["数据库","无新记录","knowledge_entries"],["查询入口","尚无新条目","按ID读回，再查索引"]]
  citations:
    syncTest:
      path: "test/KnowledgeServicePersistence.test.ts"
      symbol: "reports %s as divergence and sync can restore the durable file"
      start: 164
      end: 171
      match: "await env.sync()"
      relation: "indirect"
  routes:
    - id: "saved"
      title: "两处写入成功"
      answer: "先确认条目 ID 一致。写入成功后还要核对状态和检索策略。"
      path: [["KW-01","发起创建"],["KW-02","保存文件"],["KW-03","提交数据库"],["KW-04","核对返回身份"]]
      values: ["已写正文","读回相同 ID","等待独立核对"]
      stop: "数据库回调返回的条目 ID 与输入一致。"
      check: "从返回值取得 ID，检查文件路径与状态，再到检索页看当前记录。"
      boundary: "同步持久性用例核对记录可恢复。没有同时验证线上检索或发布。"
      assertion: "KR-06"
      compare: "KW-04"
    - id: "split"
      title: "文件成功，库失败"
      answer: "Markdown 已写。数据库结果需要按同一 ID 核对。"
      path: [["KW-02","保存文件"],["KW-03","尝试提交"],["KR-02","报告分歧"]]
      values: ["已写正文","未确认或缺行","可能读到旧值"]
      stop: "文件操作已完成，数据库提交失败或读回身份不符。"
      check: "确认写入失败原因已解除，再由调用方显式执行同步。reconcileVia 只提供建议。"
      boundary: "故障注入用例执行了显式同步并重读。失败本身不会自动创建第二次写入。"
      assertion: "syncTest"
      compare: "KR-02"
    - id: "blocked"
      title: "文件拒写"
      answer: "本次数据库回调没有执行，先处理文件端口故障。"
      path: [["KW-01","发起创建"],["KW-02","请求写文件"],["KR-01","拒绝提交"]]
      values: ["未确认落盘","本次未提交","仍无新记录"]
      stop: "文件端口拒绝，协调器抛出 FileWriteError。"
      check: "核对目录归属与权限并查找同 ID 文件。检查旧数据库记录后再重试。"
      boundary: "测试核对数据库和事件列表未改变。不能由此证明任意文件端口都没有部分副作用。"
      assertion: "KR-01"
      compare: "KR-01"
    - id: "repair"
      title: "显式同步恢复"
      answer: "排除数据库故障后，调用方重扫文件，再按 ID 查库。"
      path: [["KR-03","读取修复提示"],["KR-04","主动发起同步"],["KR-05","扫描文件"],["KR-06","解析后入库"]]
      values: ["已存在的正文","重建记录后读回","向量维护另查报告"]
      stop: "这个分支从上一次写入留下的文件开始。同步读取文件并更新数据库。"
      check: "重读条目并检查同步报告。syncAll 的维护端口完成也要继续检查嵌套报告。"
      boundary: "测试用触发器模拟数据库失败，解除故障后才显式同步。向量维护另见 V07-S2。"
      assertion: "syncTest"
      before: ["文件已写","与文件分歧","可能仍旧"]
dependencyGuide:
  title: 知识写入和文件同步在哪里分开？
  lead: 从 KnowledgeService 追到单条写入协调器，再看 KnowledgeSyncService 使用的文件写入器。两条路径都引用文件存储合同。
  authority: 注入文件端口时，commitKnowledgeWrite 先操作文件，再等待数据库回调并比对条目 ID。没有端口的旧接入直接提交数据库。同步另行扫描文件，经解析和摘要检查后更新索引。
  failure: 文件写入被拒时不会提交数据库。文件已写、数据库失败或读回 ID 不符会抛 DivergenceError。reconcileVia 只是修复建议。显式同步成功后，仍要分开看向量维护报告。
  proof: [knowledge-create/KW-04, knowledge-recovery/KR-02, knowledge-recovery/KR-03, knowledge-recovery/KR-06, knowledge-sync-post-maintenance/ks-6]
  files:
    src/service/knowledge/KnowledgeService.ts: [entry, 发起条目变更, entry]
    src/service/knowledge/commitKnowledgeWrite.ts: [service, 协调文件与数据库, main]
    src/service/knowledge/KnowledgeFileWriter.ts: [service, 写入知识文件, main]
    src/service/knowledge/KnowledgeSyncService.ts: [entry, 扫描与同步, main]
    src/repository/knowledge/KnowledgeFileStore.ts: [contract, 定义文件端口, main]
    src/knowledge.ts: [entry, 公开知识能力, more]
    src/domain/knowledge/evidence-ledger/index.ts: [domain, 导出证据账本, more]
    src/domain/knowledge/FieldSpec.ts: [domain, 规定字段约束, more]
    src/domain/knowledge/index.ts: [domain, 导出知识模型, more]
dependencySelection:
  - src/service/knowledge/KnowledgeService.ts
  - src/service/knowledge/commitKnowledgeWrite.ts
  - src/service/knowledge/KnowledgeFileWriter.ts
  - src/service/knowledge/KnowledgeSyncService.ts
  - src/repository/knowledge/KnowledgeFileStore.ts
  - src/service/knowledge/RecipeProductionGateway.ts
  - src/knowledge.ts
  - src/domain/knowledge/evidence-ledger/index.ts
  - src/domain/knowledge/FieldSpec.ts
  - src/domain/knowledge/index.ts
sourceFingerprint: c6e590df483ed1223bac18b728314f32802cf5642db37f3cb4f203b3528bf4a5
contextFingerprint: 3900f0d44a8d3be8161e02f388956be996aa4a8fa58fbbd4c5c2a710fa72764f
moduleDetails:
  - name: 结构、内容、唯一性分层校验
    entry:
      path: src/domain/knowledge/UnifiedValidator.ts
      symbol: UnifiedValidator
      excerpt: this.#checkFields(candidate, systemInjected, errors, warnings);
    input: 候选wire、系统注入字段及是否跳过唯一性
    output: 独立structural快照和最终pass/errors/warnings
    calls: "#checkFields；#checkContentQuality；#checkUniqueness"
    sideEffects: 记录submission由调用者显式进行；validate本身不写知识库
    limits: 结构诊断在唯一性追加错误前复制；不得用最终错误文字反推结构是否有效。
    id: M10-01
    aliases:
      - 结构内容唯一性分层校验
    graphRefs:
      - r3-authoring-and-sync-effects
    failureRefs: []
    apiRefs:
      - ./knowledge
  - name: 普通candidate批次生产
    entry:
      path: src/service/knowledge/RecipeProductionGateway.ts
      symbol: RecipeProductionGateway
      excerpt: const validator = new UnifiedValidator({
    input: source/items/options
    output: created/rejected/blocked/merged/duplicates及pendingSemanticReview
    calls: UnifiedValidator.validate；Similarity/ConsolidationAdvisor；KnowledgeService.create；KnowledgeService.updateQuality
    sideEffects: 逐项创建；批内关系回填与评分是后续动作
    limits: 整批非原子；普通create与严格prepared准入不同；一个rejected不证明之前创建的条目撤销。
    id: M10-02
    aliases:
      - 普通candidate批次生产
    graphRefs:
      - r3-authoring-and-sync-effects
      - knowledge-create
    failureRefs:
      - K3-VALIDATION
      - K3-ADVISOR
      - K3-CREATE
      - K3-QUALITY
    apiRefs:
      - .
      - ./knowledge
  - name: 服务提交Hook与路由
    entry:
      path: src/service/knowledge/KnowledgeService.ts
      symbol: KnowledgeService
      excerpt: const hookResult = await this._skillHooks.run('onKnowledgeSubmit', entry, {
    input: 已校验wire与ServiceContext
    output: 准备好的pending/staging/deprecated实体或ValidationError
    calls: findByTitle；KnowledgeEntry.fromJSON；onKnowledgeSubmit；ConfidenceRouter.route
    sideEffects: 真实file-first后另投射关系/审计/事件
    limits: Hook block在持久化前拒绝；创建后的Hook和自动关系是best effort，不能捆成跨资源事务。
    id: M10-03
    aliases:
      - 服务提交hook与路由
    graphRefs:
      - knowledge-create
      - r3-authoring-and-sync-effects
      - markdown-identity
    failureRefs:
      - F10-FILE-COLLISION
    apiRefs:
      - .
      - ./knowledge
  - name: Markdown同步及后置向量维护
    entry:
      path: src/service/knowledge/KnowledgeSyncService.ts
      symbol: KnowledgeSyncService
      excerpt: const syncReport = this.sync(db, opts);
    input: DB句柄、dryRun/force/skipViolations、可选vectorMaintenance
    output: sync返回synced/created/updated/skipped/orphaned/violations；syncAll维护reject时不返回报告；resolve时原样携带unknown
      report，completed只表示端口完成调用。
    calls: syncAll先同步sync→收集Markdown→读取/解析→登记id→审计/构造行/upsert→孤儿检查，之后才await注入的reconcileAuthoritativeCorpus。sync本身不经KnowledgeService事件，向量维护须显式端口。
    sideEffects: 逐文件upsert；手改审计；孤儿deprecated；最后显式await向量维护
    limits: 没有跨文件/DB/向量事务。非PersistenceError异常可skip，id登记前后决定是否进入孤儿集合；orphaned不独立证明磁盘文件已删除。completed不保证nested
      report成功或向量健康，未配置为not-configured，dryRun不调用维护。
    id: M10-04
    aliases:
      - markdown同步及后置向量维护
    graphRefs:
      - knowledge-recovery
      - r3-authoring-and-sync-effects
      - vector-generation-visibility
      - knowledge-sync-post-maintenance
    failureRefs:
      - K3-SYNC-AUDIT
      - K3-SYNC-SKIP
      - K3-SYNC-VECTOR
      - K3-SYNC-RESULT
    apiRefs:
      - .
      - ./knowledge
  - name: Recipe就绪与发布委托
    entry:
      path: src/service/knowledge/RecipeProductionGateway.ts
      symbol: RecipeProductionGateway
      excerpt: return this.#knowledgeService.publish(recipeId, context);
    input: 已存在Recipe id、publish context
    output: readiness report或publish结果
    calls: evaluateRetrievalReadiness；KnowledgeService.publish
    sideEffects: 发布由知识服务统一状态/持久化链完成
    limits: 缺端口抛unavailable；普通create不是自动publish，active转移仍需readiness。
    id: M10-05
    aliases:
      - recipe就绪与发布委托
    graphRefs:
      - r3-staging-two-phase-effects
    failureRefs: []
    apiRefs:
      - .
      - ./knowledge
  - id: M10-06
    name: 知识删除：文件、目标事务与后置效果分段
    entry:
      path: src/service/knowledge/KnowledgeService.ts
      symbol: KnowledgeService
      excerpt: "reconcileVia: 'KnowledgeService.delete',"
    input: 现存知识id、ServiceContext、明确注入的fileStore/仓储及可选审计与事件端口。
    output: 主链完成返回{success:true,id}；FileWriteError、DivergenceError或后置listener错误分别对应不同已发生状态。起初主行不存在时NotFound。
    calls: delete先登记activeDeletes并移除该id待处理关系任务→_findOrThrow→commitKnowledgeWrite(remove)→逐个referrer持久更新→目标/FK仓储事务→兼容清理→_audit→同步emit。
    sideEffects: 目标Markdown先移除；referrer逐个file-first更新不属于目标删除事务。目标/FK事务后仍有兼容清理、non-blocking审计及同步事件；finally只解除activeDeletes计数。
    limits: fileStore缺失为DB-only兼容路径。remove=false可继续索引清理；成功返回不证明异步边清理、审计或向量已耐久。同ID重试只针对仍有主行的分歧，主行已无不能靠再次delete重放listener。
    aliases: []
    graphRefs:
      - knowledge-delete-recovery
    failureRefs:
      - K3-DELETE-FILE
      - K3-DELETE-DB
      - K3-DELETE-POST
    apiRefs:
      - ./knowledge
failureModes:
  - id: K3-VALIDATION
    trigger: 字段/内容/唯一性不通过
    remainingState: 当前候选未进入知识服务；同批其他候选可继续
    automaticAction: 加入rejected并保留validation errors
    explicitRecovery: 宿主修正wire与来源后重新提交该项
    stopCondition: validation.pass=false停止该项，不停止整个批次
    source:
      path: src/service/knowledge/RecipeProductionGateway.ts
      symbol: RecipeProductionGateway
      excerpt: "reason: 'validation_failed',"
    test:
      relation: indirect
      path: test/unit/RecipeProductionGateway.test.ts
      caseTitle: 应拒绝缺少必填字段的候选
      anchorSymbol: gateway
      assertedBehavior: gateway真实validate路径，mock知识服务未创建；仅控制流证据
      assertionExcerpt: expect(result.rejected[0].reason).toBe('validation_failed');
      scenarioKind: negative
    aliases:
      - k3-validation--字段内容唯一性不通过
    moduleRefs:
      - M10-02
    graphRefs:
      - r3-authoring-and-sync-effects
    apiRefs:
      - .
      - ./knowledge
  - id: K3-ADVISOR
    trigger: ConsolidationAdvisor抛异常
    remainingState: 相似度阶段后的候选仍在内存，未因advisor异常被写入
    automaticAction: 记录warn并把submittableItems恢复为afterSimilarityItems，继续普通create
    explicitRecovery: 若需要融合语义，宿主修复advisor后显式再评审，不能假定已融合
    stopCondition: 本分支不阻断创建；strict入口另有门禁
    source:
      path: src/service/knowledge/RecipeProductionGateway.ts
      symbol: RecipeProductionGateway
      excerpt: submittableItems = afterSimilarityItems;
    test:
      relation: indirect
      path: test/unit/RecipeProductionGateway.test.ts
      caseTitle: ConsolidationAdvisor 异常应降级为直接提交
      anchorSymbol: gateway
      assertedBehavior: 注入抛错advisor，gateway仍调用mock create成功
      assertionExcerpt: expect(result.created).toHaveLength(1);
      scenarioKind: fallback
    aliases:
      - k3-advisor--consolidationadvisor抛异常
    moduleRefs:
      - M10-02
    graphRefs:
      - r3-authoring-and-sync-effects
    apiRefs:
      - .
      - ./knowledge
  - id: K3-CREATE
    trigger: 单项KnowledgeService.create抛错
    remainingState: 该项可能在底层写入/衍生阶段失败；此前成功项仍存在
    automaticAction: 将该项记为create_failed并继续处理其余项
    explicitRecovery: 先按底层错误查文件/DB/审计状态，再决定sync或重提；不得盲目重复创建
    stopCondition: 异常停止当前项；DivergenceError提示不是自动sync
    source:
      path: src/service/knowledge/RecipeProductionGateway.ts
      symbol: RecipeProductionGateway
      excerpt: "reason: 'create_failed',"
    test:
      relation: indirect
      path: test/unit/RecipeProductionGateway.test.ts
      caseTitle: KnowledgeService.create 失败应记入 rejected
      anchorSymbol: gateway
      assertedBehavior: mock create抛错，gateway将其分类到rejected
      assertionExcerpt: expect(result.rejected[0].reason).toBe('create_failed');
      scenarioKind: negative
    aliases:
      - k3-create--单项knowledgeservicecreate抛错
    moduleRefs:
      - M10-02
    graphRefs:
      - r3-authoring-and-sync-effects
      - knowledge-create
    apiRefs:
      - .
      - ./knowledge
  - id: K3-QUALITY
    trigger: 创建后updateQuality失败
    remainingState: created实体已加入返回集，正文创建不撤回
    automaticAction: 吞评分异常，保留创建成功
    explicitRecovery: 宿主可显式调用updateQuality重新计算，需验证持久化结果
    stopCondition: 评分失败不阻断普通创建；不可把created等同评分成功
    source:
      path: src/service/knowledge/RecipeProductionGateway.ts
      symbol: RecipeProductionGateway
      excerpt: await this.#knowledgeService.updateQuality(saved.id, { userId });
    test:
      relation: indirect
      path: test/unit/RecipeProductionGateway.test.ts
      caseTitle: Quality scoring 失败不应阻塞创建
      anchorSymbol: gateway
      assertedBehavior: mock updateQuality抛错，已创建实体仍保留created结果
      assertionExcerpt: expect(result.created).toHaveLength(1);
      scenarioKind: fallback
    aliases:
      - k3-quality--创建后updatequality失败
    moduleRefs:
      - M10-02
    graphRefs:
      - knowledge-create
      - r3-authoring-and-sync-effects
    apiRefs:
      - .
      - ./knowledge
  - id: K3-SYNC-AUDIT
    trigger: 手改violation的审计insert失败
    remainingState: 本文件后续upsert未执行，之前文件可能已经同步
    automaticAction: 抛PersistenceError，经sync catch继续上抛
    explicitRecovery: 修复审计存储后显式重新sync并核对已有DB变化
    stopCondition: PersistenceError立即中断本次sync；无整体回滚
    source:
      path: src/service/knowledge/KnowledgeSyncService.ts
      symbol: KnowledgeSyncService
      excerpt: "'Audit insert failed — manual-edit violation record was not persisted',"
    test:
      relation: indirect
      path: test/FailureSemanticsCO3.test.ts
      caseTitle: audit insert run failure throws PersistenceError instead of warn-and-continue
      anchorSymbol: svc
      assertedBehavior: 直接调用真实_logViolation并注入失败stmt，错误操作分类保留
      assertionExcerpt: expect((caught as PersistenceError).details.operation).toBe('audit-insert-run');
      scenarioKind: negative
    aliases:
      - k3-sync-audit--手改violation的审计insert失败
    moduleRefs:
      - M10-04
    graphRefs:
      - knowledge-recovery
      - r3-authoring-and-sync-effects
    apiRefs:
      - .
      - ./knowledge
  - id: K3-SYNC-SKIP
    trigger: 逐文件读取、解析或未分类处理异常，且不是PersistenceError
    remainingState: 本轮已有DB写入保留；失败发生在登记id之前时，仍存在的文件可能进入orphan并被deprecated；登记后失败不由本轮缺id分支再判孤儿。
    automaticAction: 记录error、skipped++，继续其他文件与孤儿检测
    explicitRecovery: 宿主检查失败路径是否仍存在/可读，再重试sync并核对lifecycle；不能把skipped看作无副作用
    stopCondition: 仅该文件步骤跳过；孤儿检测没有按同一文件再次确认存在的保证
    source:
      path: src/service/knowledge/KnowledgeSyncService.ts
      symbol: KnowledgeSyncService
      excerpt: report.skipped++;
    test:
      relation: direct
      path: alembic-core-architecture-atlas/probes/persistence-recovery.test.ts
      caseTitle: sync read failure and real file absence produce distinguishable orphan observations
      anchorSymbol: sync
      assertedBehavior: 受控短暂读取失败可把仍存在的文件判作orphan；排故重扫恢复文件中的lifecycle。
      assertionExcerpt: expect(recovered).toMatchObject(
      scenarioKind: risk-observed
    aliases:
      - k3-sync-skip--逐文件读取解析等非persistenceerror
    moduleRefs:
      - M10-04
    graphRefs:
      - knowledge-recovery
      - r3-authoring-and-sync-effects
      - knowledge-sync-post-maintenance
    apiRefs:
      - .
      - ./knowledge
    runbook:
      preconditions: 保留同一root/DB/id、原文件字节和本轮skipped/orphaned报告；先确认失败发生于读取/登记id之前还是之后。
      checks:
        - observe: 读实际sourceFile是否仍在、id与hash是否一致，核对skipped及orphaned。
          meaning: 受控一次读取失败能产生orphan，即便文件仍在；报告名称不独立证明磁盘删除。
          source:
            path: src/service/knowledge/KnowledgeSyncService.ts
            symbol: KnowledgeSyncService
            excerpt: report.orphaned = this._detectOrphans(repo, syncedIds, dryRun);
          fields:
            - sourceFile
            - id
            - skipped
            - orphaned
        - observe: 重读DB lifecycle并比较文件中lifecycle。
          meaning: 正式扫描可能已deprecated，dryRun只报告；内容与向量需另核。
          source:
            path: src/service/knowledge/KnowledgeSyncService.ts
            symbol: KnowledgeSyncService
            excerpt: syncedIds.add(parsed.id as string);
          fields:
            - lifecycle
            - syncedIds
        - observe: 检查PersistenceError还是普通skip日志。
          meaning: 前者直接终止；后者记录错误后继续，不自动重试读取。
          source:
            path: src/service/knowledge/KnowledgeSyncService.ts
            symbol: KnowledgeSyncService
            excerpt: if (err instanceof PersistenceError) {
          fields:
            - error
            - skipped
      action: 排除读取故障并确认文件真相后显式重扫；有维护端口时分别检查其报告与store。先dryRun不能替代正式写后的读回。
      identity: 复用原id与原文件；不能用重新create掩盖暂时读失败。
      verify: 读取恢复后skipped=0，文件仍同hash，DB按文件恢复；真实缺文件control与读取失败分开。当前样本不证明向量修复。
      stop: 文件归属/hash不明、PersistenceError或真实写入仍失败时停止；不因orphaned直接删除仍在的文件。
  - id: K3-SYNC-VECTOR
    trigger: syncAll中权威向量维护reject
    remainingState: Markdown与DB同步已完成；向量可能部分变化
    automaticAction: await维护端口reject直接传播，syncAll没有专用错误重试/DB回滚；此前同步效果保留。
    explicitRecovery: 排除provider/store问题后显式reconcile或syncAll；读者保留DB/向量不一致诊断
    stopCondition: 无自动重试、无DB回滚，不能当作整个syncAll未执行
    source:
      path: src/service/knowledge/KnowledgeSyncService.ts
      symbol: KnowledgeSyncService
      excerpt: report.vectorMaintenanceReport = await this.#vectorMaintenance.reconcileAuthoritativeCorpus();
    test:
      relation: direct
      path: alembic-core-architecture-atlas/probes/persistence-recovery.test.ts
      caseTitle: sync maintenance rejection preserves DB changes and recovers the real vector store
      anchorSymbol: sync
      assertedBehavior: 维护端口拒绝时DB已deprecated且region仍在；显式重试后真实HNSW新adapter重开无遗留向量。
      assertionExcerpt: expect(recovered.reopenedIds).toEqual([]);
      scenarioKind: recovered
    aliases:
      - k3-sync-vector--syncall中权威向量维护reject
    moduleRefs:
      - M10-04
    graphRefs:
      - knowledge-recovery
      - r3-authoring-and-sync-effects
      - vector-generation-visibility
      - knowledge-sync-post-maintenance
    apiRefs:
      - .
      - ./knowledge
    runbook:
      preconditions: 确认syncAll已完成同步后，注入维护端口确实reject；保存原id、root、DB与端口错误。不要把resolve的failed报告误归为此分支。
      checks:
        - observe: 重读DB lifecycle/正文及源Markdown，确认直接同步的效果。
          meaning: 调用拒绝不代表DB没改；本样本文件已无且DB已deprecated。
          source:
            path: src/service/knowledge/KnowledgeSyncService.ts
            symbol: KnowledgeSyncService
            excerpt: const syncReport = this.sync(db, opts);
          fields:
            - id
            - lifecycle
            - sourceFile
        - observe: 保存端口错误及实际对账errors/inspection，读真实store残留ID。
          meaning: Core此层没有专用向量失败诊断；fixture将reconcileIndex.errors转reject，非宿主默认策略。
          source:
            path: src/service/knowledge/KnowledgeSyncService.ts
            symbol: KnowledgeSyncService
            excerpt: report.vectorMaintenanceReport = await this.#vectorMaintenance.reconcileAuthoritativeCorpus();
          fields:
            - errors
            - initialInspection
            - finalInspection
            - vectorIds
        - observe: 明确store.flush与新adapter读回是否都完成。
          meaning: 内存删除不等于快照耐久；本样本以真实HNSW新adapter确认两类向量均已无。
          source:
            path: src/infrastructure/vector/HnswVectorAdapter.ts
            symbol: HnswVectorAdapter
            excerpt: async flush() {
          fields:
            - listIds
            - getById
            - flush
      action: 修复实际store故障，再由调用方同root/DB/options显式syncAll或其明确维护协议；检查nested report后显式flush并读回。
      identity: 复用原知识id与权威语料；二次sync的orphaned可为空，因为DB前次已变更。
      verify: DB保持目标状态、维护errors为空、真实store不再暴露目标；本probe另用同进程新HNSW adapter重开确认。
      stop: errors/degraded/inspection仍不符合目标、来源冲突或flush失败时停止；不能把completed本身作为健康证明。
  - id: K3-DELETE-FILE
    trigger: 目标remove遇到unlink、读取或owner歧义拒绝
    remainingState: 协调器尚未开始DB回调；目标文件是否存在仍需读回。
    automaticAction: 记录entryId/operation/fileOperation并抛FileWriteError，不继续DB提交。
    explicitRecovery: 先核对owner/路径，再排除明确I/O故障，主行仍在时同ID delete。
    stopCondition: 归属不清时停止，不能直接unlink或清DB。
    source:
      path: src/service/knowledge/commitKnowledgeWrite.ts
      symbol: commitKnowledgeWrite
      excerpt: "throw new FileWriteError(fileFailureMessage, { cause: error });"
    test:
      relation: direct
      path: test/KnowledgeServicePersistence.test.ts
      caseTitle: preserves DB truth on %s failure
      anchorSymbol: service
      assertedBehavior: unlink拒绝后文件和主行仍在，未发删除事件。
      assertionExcerpt: expect(fs.existsSync(file)).toBe(true);
      scenarioKind: rejected
    moduleRefs:
      - M10-06
    graphRefs:
      - knowledge-delete-recovery
    apiRefs:
      - ./knowledge
    aliases: []
    runbook:
      preconditions: 只处理已确认归属的同一知识根/DB/id；保存原异常和当前状态，先确定失败阶段。
      checks: &a1
        - observe: 先保存FileWriteError的name/cause、原id/sourceFile及文件错误日志，再读文件归属和主行。
          meaning: FileWriteError没有DivergenceError.details；entryId/operation/fileOperation来自对应日志。
          source:
            path: src/service/knowledge/commitKnowledgeWrite.ts
            symbol: commitKnowledgeWrite
            excerpt: "logger.error('Knowledge mutation aborted before DB commit: file persistence failed', {"
          fields:
            - error.name
            - error.cause
            - entryId
            - operation
            - fileOperation
        - observe: 读回目标主行、目标FK从表和相关referrer的关系/Markdown。
          meaning: referrer可先变化；它们不与目标删除组成一个跨文件事务。
          source:
            path: src/service/knowledge/KnowledgeService.ts
            symbol: KnowledgeService
            excerpt: await this.#removeReverseRelationsDurably(id);
          fields:
            - id
            - sourceFile
            - relations.related
        - observe: 主行已无时检查audit warning与同步listener错误，另外核对消费方。
          meaning: 审计拒绝被warn；同步emit异常可让调用拒绝但不会补回已删除数据。
          source:
            path: src/service/knowledge/KnowledgeService.ts
            symbol: KnowledgeService
            excerpt: "this._eventBus.emit('knowledge:deleted', { entryId: id });"
          fields:
            - knowledge:deleted
            - entryId
            - Audit log failed (non-blocking)
      action: 修复可核验的文件I/O原因后显式重试同ID delete。
      identity: 复用原id和原目标。只有目标主行仍存在时才能按同ID重试delete；不得新建替代实体或用sync代替删除。
      verify: 目标文件和主行均不存在；所列FK从表已清理，referrer关系经读回/同步后仍无旧引用；事件发出和消费者完成分别记录。
      stop: owner/路径无法确认、错误原因仍在时停止。
  - id: K3-DELETE-DB
    trigger: 目标文件移除后，referrer更新或目标/FK提交失败
    remainingState: 文件已无；目标主行可能仍在；部分referrer可能已经改写。目标事务内失败的从表回滚不扩展到其他资源。
    automaticAction: 抛带knowledge.delete与reconcileVia=KnowledgeService.delete的DivergenceError，无自动sync或文件恢复。
    explicitRecovery: 排除DB根因并读回确认目标仍在，再同ID显式delete。
    stopCondition: 目标已无或身份冲突时停止统一重试，转入后置效果检查。
    source:
      path: src/service/knowledge/commitKnowledgeWrite.ts
      symbol: commitKnowledgeWrite
      excerpt: "throw new DivergenceError(dbFailureMessage, details, { cause: error });"
    test:
      relation: direct
      path: test/KnowledgeServicePersistence.test.ts
      caseTitle: reports a DB %s after file removal and supports retry
      anchorSymbol: service
      assertedBehavior: ABORT后目标文件已无、主行仍在；同ID再次delete完成清理。
      assertionExcerpt: expect(await env.repo.findById(id)).toBeNull();
      scenarioKind: recovered
    moduleRefs:
      - M10-06
      - M01-05
    graphRefs:
      - knowledge-delete-recovery
    apiRefs:
      - ./knowledge
    aliases: []
    runbook:
      preconditions: 只处理已确认归属的同一知识根/DB/id；保存原异常和当前状态，先确定失败阶段。
      checks: *a1
      action: 目标主行仍在时，排除锁/受控触发器/连接故障后显式KnowledgeService.delete(id, context)。
      identity: 复用原id和原目标。只有目标主行仍存在时才能按同ID重试delete；不得新建替代实体或用sync代替删除。
      verify: 目标文件和主行均不存在；所列FK从表已清理，referrer关系经读回/同步后仍无旧引用；事件发出和消费者完成分别记录。
      stop: 不以重新create、删除DB或sync替代删除；referrer失败原因未核实不能声称全体一致。
  - id: K3-DELETE-POST
    trigger: 目标删除完成后同步knowledge:deleted listener抛错
    remainingState: 文件和主行已删除，审计可能仅尝试；失败listener的效果未证明完成。
    automaticAction: delete外层记录错误并重抛；finally释放删除标记，不补回已删实体。
    explicitRecovery: 读回已提交状态，定位具体listener/消费方的恢复协议；本入口没有统一重放消费者能力。
    stopCondition: 再次delete通常NotFound，不能以新create或盲目重试恢复后置效果。
    source:
      path: src/service/knowledge/KnowledgeService.ts
      symbol: KnowledgeService
      excerpt: "this._eventBus.emit('knowledge:deleted', { entryId: id });"
    test:
      relation: direct
      path: alembic-core-architecture-atlas/probes/persistence-recovery.test.ts
      caseTitle: deletion listener failure does not restore committed truth
      anchorSymbol: service
      assertedBehavior: 审计拒绝不阻断；同步事件报错发生在删除后，再delete得到NotFound。
      assertionExcerpt: expect({ auditAttempts, listenerAttempts }).toEqual(
      scenarioKind: observed-boundary
    moduleRefs:
      - M10-06
    graphRefs:
      - knowledge-delete-recovery
    apiRefs:
      - ./knowledge
    aliases: []
    runbook:
      preconditions: 只处理已确认归属的同一知识根/DB/id；保存原异常和当前状态，先确定失败阶段。
      checks: *a1
      action: 先确认持久删除已经完成，再按实际消费方合同处置；当前样本只观察listener失败，不签消费者恢复。
      identity: 复用原id和原目标。只有目标主行仍存在时才能按同ID重试delete；不得新建替代实体或用sync代替删除。
      verify: 目标文件和主行均不存在；所列FK从表已清理，referrer关系经读回/同步后仍无旧引用；事件发出和消费者完成分别记录。
      stop: 主行已无时停止重复delete；未找到明确消费恢复入口则保留失败材料，交调用方判断。
  - id: K3-SYNC-RESULT
    trigger: 维护端口resolve，但其unknown业务报告为failed/degraded
    remainingState: syncAll已设置vectorMaintenanceStatus=completed；nested report未被Core解释。
    automaticAction: 原样返回维护report，不转译其业务status/errors为异常。
    explicitRecovery: 调用者读取真实报告并按端口协议处理；另外核对store。
    stopCondition: 不能把completed当向量健康、检索完整或公开可见。
    source:
      path: src/service/knowledge/KnowledgeSyncService.ts
      symbol: KnowledgeSyncService
      excerpt: report.vectorMaintenanceStatus = 'completed';
    test:
      relation: direct
      path: alembic-core-architecture-atlas/probes/persistence-recovery.test.ts
      caseTitle: sync completed can carry a failed maintenance business report
      anchorSymbol: sync
      assertedBehavior: completed只说明端口resolve；嵌套业务报告仍可failed。
      assertionExcerpt: expect(report.vectorMaintenanceStatus).toBe('completed');
      scenarioKind: observed-boundary
    moduleRefs:
      - M10-04
    graphRefs:
      - knowledge-sync-post-maintenance
    apiRefs:
      - ./knowledge
    aliases: []
    runbook:
      preconditions: 端口正常resolve，且报告内容可读。
      checks:
        - observe: 同时读取vectorMaintenanceStatus和vectorMaintenanceReport。
          meaning: completed与nested failed可以同时出现；本case只证明返回合同。
          source:
            path: src/service/knowledge/KnowledgeSyncService.ts
            symbol: KnowledgeSyncService
            excerpt: report.vectorMaintenanceStatus = 'completed';
          fields:
            - vectorMaintenanceStatus
            - vectorMaintenanceReport
      action: 按注入端口的实际report合同判断下一步；没有可核验store结果时保留未知。
      identity: 保留本次报告与源/DB身份，不将它改写为新的恢复回执。
      verify: 业务成功需独立report与store断言，本合同case没有该证明。
      stop: 报告failed/degraded或含未知诊断时停止宣称维护健康。
  - id: F10-FILE-COLLISION
    trigger: 另一条知识占用了相同目录下的目标文件名
    remainingState: 已存在文件的字节保持不变，第二个实体恢复原 sourceFile。
    automaticAction: 文件写入器校验文件归属，返回 null。经协调器提交时转为 FileWriteError，不继续提交数据库。
    explicitRecovery: 先读已有文件的 ID，再核对分类、候选或正式目录和规范化后的触发词。为不同条目选取不同路径。
    stopCondition: 文件名一样不能证明可以覆盖。无法核实归属时停止写入。
    source:
      path: src/service/knowledge/KnowledgeFileWriter.ts
      symbol: KnowledgeFileWriter
      excerpt: if (fs.existsSync(filePath) && !this.#isOwnedFile(filePath, entry.id, 'persist')) {
    test:
      relation: indirect
      path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
      caseTitle: rejects a second owner of the same markdown slug
      anchorSymbol: contender
      assertionExcerpt: "expect(observed).toEqual({ refused: true, unchanged: true, sourceRestored: true });"
      assertedBehavior: 同目录两条知识的触发词生成同一文件名时，第二个身份不能覆盖原文件。
      scenarioKind: rejected
    moduleRefs:
      - M10-03
    graphRefs:
      - markdown-identity
    apiRefs:
      - ./knowledge
    aliases: []
dependencyNotes:
  - from: src/service/knowledge/KnowledgeService.ts
    to: src/service/knowledge/commitKnowledgeWrite.ts
    binding: commitKnowledgeWrite
    title: 一次创建分两处确认
    text: 注入文件写入器时先保存正文，再调用数据库闭包并确认回读身份。文件已成功而数据库失败时报告分歧。
    edge: knowledge-create/KW-03
---

把“网络请求设置超时”提交后，团队至少关心三件事。正文有没有保存，条目到了什么状态，检索现在能否返回它。每一项都有自己的确认方式。

启用文件存储时，Markdown 保存正文，SQLite 为查询建立索引。提交成功后还可能需要审核和发布。使用向量搜索时，再核对当前可见的向量版本。

<!-- atlas:decision -->

## 哪里确认了保存，哪里确认了发布？

普通提交有多道互相独立的判断。`RecipeProductionGateway.create` 可以先做批内去重，再调用注入的相似查询。相似查询以 0.5 为召回阈值，最多取 5 条，网关默认用 0.7 判断是否重复。`batch-import` 可以显式跳过这一步。后续的融合建议使用另一套分数，见[普通比较池](../14-sustain-proposals/README.md#e-comparison-pool--POOL-01)。

### 三个具体边界

| 条件 | 实际分支 |
| --- | --- |
| 已配置置信路由且基础校验通过 | 默认自动暂存阈值为 0.85，可信来源为 0.70。明确取得的质量分低于 0.30 时仍待审核。达到 0.90 的暂存期为 24 小时，其他合格项为 72 小时 |
| 不同 ID 的条目使用同一触发词 | 写入器优先规范化触发词，最多截取 60 个字符。在同一目录撞名时，先核对文件归属。文件拒绝覆盖，原始字节保留。[碰撞实验](../../evidence/README.md#case-V10-D) |
| 从候选发布到 active | 普通知识须核对原生检索资料及来源。`boundary-constraint` 或 `guard` 分类不走这道就绪检查，仍受合法状态转换约束 |

### 一次同步会确认什么

同步先扫描候选和正式目录。文件有可解析的 ID 后就登记为已见，之后才检查内容摘要。若在登记之前读取失败，数据库中的对应记录仍可能落入孤儿处理。`syncAll` 在数据库变更之后等待向量维护，`completed` 表示维护调用已返回。最终是否健康要再核实报告与实际存储。[读取故障实验](../../evidence/README.md#case-V07-S3) · [维护报告实验](../../evidence/README.md#case-V07-S2)

<!-- atlas:detail -->

## 入口、输入与责任

公开入口是 `@alembic/core/knowledge`。`RecipeProductionGateway.create` 接收来源、items及策略选项，先做统一结构/唯一性校验，再做去重、相似度与融合；普通 `KnowledgeService.create` 也可直接被消费，不能画成所有创建必经Gateway。服务接收wire实体及userId，检查标题冲突、构造pending实体、运行提交Hook，再由ConfidenceRouter选择staging/pending/deprecated。严格生产的prepared写入与普通创建有不同准入凭据，详见专题15。

## 主持久化与衍生效果

`commitKnowledgeWrite`拥有提交顺序。注入fileStore时先调用同步文件端口，之后才执行异步repository闭包并检查读回id。`KnowledgeFileWriter`核对目标所有权，设置sourceFile，序列化完整Markdown，采用临时文件、文件fsync、rename、目录fsync；新路径耐久后才清理旧路径。Markdown是此模式的知识内容真相；SQLite仍有独立业务数据，不能把整库叫作缓存。外层KnowledgeModule真实注入repository、writer、Hook和eventBus。

服务在持久化之后投射relations、提交审计、触发创建Hook和knowledge:changed。自动关系发现与创建Hook含best-effort异步分支；它们不属于文件加数据库的跨资源原子事务。文件写入失败转成FileWriteError，DB闭包不执行。文件已成功而DB抛错或读回身份不符会保留文件并抛DivergenceError。没有fileStore时是显式legacy DB-only分支，保留旧null与后续错误/审计顺序。

## 分歧恢复与限制

DivergenceError中的operation/reconcileVia决定恢复分流。仅当create/update等persist路径保留原文件真相时，调用者排除DB故障后显式sync/syncAll；knowledge.delete分歧需确认主行仍在再同IDdelete，详见删除操作卡。sync/syncAll的扫描路径为：扫描candidates/recipes，解析wire与hash，经RawDbSyncAdapter upsert索引，报告手改与孤儿。syncAll另行await可选的权威向量维护；它不能依赖此处没有发出的服务事件。部分读取/解析错误可跳过并报告，审计持久化错误继续上抛。

既有真实SQLite/Markdown测试覆盖文件拒绝和三种DB故障恢复；读回错误id分支尚未见对应具体case，不冒充完整覆盖。来源解析的symlink边界问题R02仍在专题02记录。上述覆盖描述属于2026-10-22源码复核；0.3新增V06/V07的实际范围见独立证据记录，产品缺陷未修复。

## 视图与术语

本页手工图描述已核对的关系与关键分叉；F1 也承担所列调用范围的业务纵切（V0）阅读，不能推出未画出的宿主自动调度。F0 文件依赖精选由同页选择集和 TypeScript 导入图生成，不是运行时轨迹。S0/R0 只描述正文指定的 owner、状态和恢复前提。公开 API、全部文件及变更影响见阅读器的对应入口。

`source` 为代码来源，`direct` 为直接绑定调用及断言，`indirect` 为经 helper/fixture 或间接行为的断言，`none` 为明确未覆盖。正文中的“宿主”指真实外层装配，不属于 Core 内部运行时。

## 模块协作与恢复边界深化

候选验证、服务创建和同步是三个用例边界。统一校验器同时返回结构诊断与含唯一性的最终结果；Gateway按候选收集拒绝/创建，不提供整批事务。普通融合建议故障会退回直接提交，质量评分故障可保留created，因此返回集合需要逐项理解。服务提交前的Hook block与提交后的关系/审计/事件不是同一阶段。同步是对Markdown内容的索引重建，逐文件前进；审计失败上抛，其余文件错误可跳过，后续孤儿扫描仍运行。syncAll在这些DB变更之后才等待向量维护。恢复必须先区分“未进入写入”“文件/DB分歧”“主数据已变而衍生失败”，而不是收到异常就重建全部或再次create。该段形成于2026-10-22源码复核；mock gateway测试仅证明策略分支，后续V06/V07按各自运行范围单列。

[FigJam：知识写入与显式恢复](https://www.figma.com/board/NFOhWgtow19Hss7laEFzpC)是本页创建/更新路径的辅助总览，覆盖文件优先、DB分歧与调用者显式sync；不将其扩展到删除、批次补偿或后置衍生效果的事务保证。仓库图与源码锚点是维护依据。

## 0.3 删除与同步恢复操作

删除是独立操作，见[删除阅读路径](../../journeys/j05.md)。不能把create分歧的sync建议套用到已删除文件的DB cleanup。审计失败只warn，事件listener抛错则可能发生在主行已无之后；先读回当前真相。

syncAll先改DB，再等待注入维护。completed只表示端口resolve，未知业务report可能失败；reject则没有SyncAllReport而DB效果保留。V07分别给真实HNSW恢复、resolve-failed合同、短暂读取失败与真实缺文件对照。fixture把reconcileIndex.errors转reject的策略有单独说明，不声称当前宿主必然抛错。

<!-- atlas:generated:start -->

<a id="case-10-1"></a>

## 情境对照 · 创建时，最后成功的是哪一步？

| 条件 | 结果 | 如何理解 | 依据 |
| --- | --- | --- | --- |
| 写文件失败 | 数据库尚未提交 | 文件端口拒绝写入时抛出 FileWriteError。先排查文件权限与路径，再决定是否重试。 | [KR-01](#e-knowledge-recovery--KR-01) |
| 文件成功，数据库失败 | 正文保留，索引有分歧 | DivergenceError 带有条目 ID 和恢复入口。核对文件后显式同步，避免再次创建一份候选。 | [KR-02](#e-knowledge-recovery--KR-02) |
| 数据库回读成功 | 确认的是这条记录 | 回读 ID 与待写条目一致，才能继续处理关联和事件。是否已经发布、向量是否可查仍需分别核对。 | [KW-04](#e-knowledge-create--KW-04) |

<a id="case-10-2"></a>

## 情境对照 · 删除返回错误，应该再删一次吗？

| 条件 | 结果 | 如何理解 | 依据 |
| --- | --- | --- | --- |
| 文件拒绝删除 | 数据库步骤尚未开始 | 先解决文件权限或归属问题，再核对该 ID。 | [kd-6](#e-knowledge-delete-recovery--kd-6) |
| 文件已删，主行还在 | 可以按原 ID 显式重试 | 先确认数据库主行仍在。使用同一身份继续清理，避免把删除当成创建分歧去修复。 | [kd-10](#e-knowledge-delete-recovery--kd-10) |
| 主行已无，监听器报错 | 检查后续消费者 | 主行不存在时重试删除会找不到条目。核对审计和事件消费，避免重复产生副作用。 | [kd-11](#e-knowledge-delete-recovery--kd-11) |

## 业务推演 · 文件已经写好，数据库里为什么还没有？

新建 K-05，初始没有文件或主行。启用真实文件端口，假定条目保持 pending。只讨论单条创建，不合并批处理事务。

@alembic/core/knowledge · KnowledgeService.create 把文件端口、条目和异步提交回调交给 commitKnowledgeWrite。成功校验的是同一 ID。文件已成功后的错误用 DivergenceError 报告，不自动撤销文件或执行 sync。

| 情境 | 改变的输入 | 步骤与原图 | 结束时可确认 | 还需核对 |
| --- | --- | --- | --- | --- |
| 库写入中断 | 文件返回 · 成功，数据库动作 · INSERT 被拒，出错后 · 停在错误 | [准备条目](#e-knowledge-create--KW-01) → [保存文件](#e-knowledge-create--KW-02) → [插入被拒](#e-knowledge-create--KW-03) → [返回分歧](#e-knowledge-recovery--KR-02) | 保留文件，数据库仍缺这条记录。 DivergenceError | 本例能推断主行缺失，因为目标起初不存在且在 INSERT 前中止。若只知道读回 ID 不符，必须重新查询。 |
| 排故后同步 | 文件返回 · 成功，数据库动作 · INSERT 被拒，出错后 · 解除故障后显式同步 | [准备条目](#e-knowledge-create--KW-01) → [保存文件](#e-knowledge-create--KW-02) → [插入被拒](#e-knowledge-create--KW-03) → [返回分歧](#e-knowledge-recovery--KR-02) → [解除故障](#e-knowledge-recovery--KR-04) → [扫描文件](#e-knowledge-recovery--KR-05) → [恢复主行](#e-knowledge-recovery--KR-06) | 同一份文件补回主行，原创建事件没有重放。 sync → pending | 原创建仍以错误结束。还要看向量维护报告、来源和搜索，不能从数据库有行推断全部可见。 |
| 正常创建 | 文件返回 · 成功，数据库动作 · 正常提交，出错后 · 无需恢复 | [准备条目](#e-knowledge-create--KW-01) → [保存文件](#e-knowledge-create--KW-02) → [创建主行](#e-knowledge-create--KW-03) → [确认 ID](#e-knowledge-create--KW-04) | 文件与主行对得上，审核和检索另查。 返回同 ID 的记录 | 本路径止于协调器成功返回。同步后的持久性用例未证明公开发布。 |
| 文件拒写 | 文件返回 · 返回 null，数据库动作 · 未执行，出错后 · 停在错误 | [准备条目](#e-knowledge-create--KW-01) → [拒绝文件](#e-knowledge-create--KW-02) → [报告文件失败](#e-knowledge-recovery--KR-01) | 未提交主行，没有本次可用的新文件。 FileWriteError | 文件端口尚未产生新文件，重扫不会替代创建。排故后核对原 ID 才能决定是否重新提交。 |
| 只演练同步 | 文件返回 · 成功，数据库动作 · INSERT 被拒，出错后 · 解除故障后 dryRun | [准备条目](#e-knowledge-create--KW-01) → [保存文件](#e-knowledge-create--KW-02) → [插入被拒](#e-knowledge-create--KW-03) → [返回分歧](#e-knowledge-recovery--KR-02) → [解除故障](#e-knowledge-recovery--KR-04) → [扫描文件](#e-knowledge-recovery--KR-05) → [只扫描](#e-knowledge-sync-post-maintenance--ks-10) | 文件仍在，演练没有改变主行。 dryRun · 未写入 | 改用真实同步前，先确认 ID、文件可读性和写入条件。没有把扫描次数当成恢复量。 |

## 5 秒超时约定 · 超时约定写到了哪里？

以启用文件存储的普通创建为例。Markdown 保存正文，SQLite 保存可查询的记录，搜索和规则使用另有条件。

宿主从 @alembic/core/knowledge 取得 KnowledgeService 并提交条目，Core 调用文件端口与数据库回调。成功返回条目，分歧返回 ID 和修复建议。审核与对外发布由调用方另行确认。

### 两处写入成功

先确认条目 ID 一致。写入成功后还要核对状态和检索策略。

[发起创建](#e-knowledge-create--KW-01) → [保存文件](#e-knowledge-create--KW-02) → [提交数据库](#e-knowledge-create--KW-03) → [核对返回身份](#e-knowledge-create--KW-04)

| 核对对象 | 此前或输入 | 当前结果 | 回读位置 |
| --- | --- | --- | --- |
| Markdown | 无新文件 | 已写正文 | 文件端口与条目ID |
| 数据库 | 无新记录 | 读回相同 ID | knowledge_entries |
| 查询入口 | 尚无新条目 | 等待独立核对 | 按ID读回，再查索引 |

数据库回调返回的条目 ID 与输入一致。 从返回值取得 ID，检查文件路径与状态，再到检索页看当前记录。

同步持久性用例核对记录可恢复。没有同时验证线上检索或发布。

### 文件成功，库失败

Markdown 已写。数据库结果需要按同一 ID 核对。

[保存文件](#e-knowledge-create--KW-02) → [尝试提交](#e-knowledge-create--KW-03) → [报告分歧](#e-knowledge-recovery--KR-02)

| 核对对象 | 此前或输入 | 当前结果 | 回读位置 |
| --- | --- | --- | --- |
| Markdown | 无新文件 | 已写正文 | 文件端口与条目ID |
| 数据库 | 无新记录 | 未确认或缺行 | knowledge_entries |
| 查询入口 | 尚无新条目 | 可能读到旧值 | 按ID读回，再查索引 |

文件操作已完成，数据库提交失败或读回身份不符。 确认写入失败原因已解除，再由调用方显式执行同步。reconcileVia 只提供建议。

故障注入用例执行了显式同步并重读。失败本身不会自动创建第二次写入。

### 文件拒写

本次数据库回调没有执行，先处理文件端口故障。

[发起创建](#e-knowledge-create--KW-01) → [请求写文件](#e-knowledge-create--KW-02) → [拒绝提交](#e-knowledge-recovery--KR-01)

| 核对对象 | 此前或输入 | 当前结果 | 回读位置 |
| --- | --- | --- | --- |
| Markdown | 无新文件 | 未确认落盘 | 文件端口与条目ID |
| 数据库 | 无新记录 | 本次未提交 | knowledge_entries |
| 查询入口 | 尚无新条目 | 仍无新记录 | 按ID读回，再查索引 |

文件端口拒绝，协调器抛出 FileWriteError。 核对目录归属与权限并查找同 ID 文件。检查旧数据库记录后再重试。

测试核对数据库和事件列表未改变。不能由此证明任意文件端口都没有部分副作用。

### 显式同步恢复

排除数据库故障后，调用方重扫文件，再按 ID 查库。

[读取修复提示](#e-knowledge-recovery--KR-03) → [主动发起同步](#e-knowledge-recovery--KR-04) → [扫描文件](#e-knowledge-recovery--KR-05) → [解析后入库](#e-knowledge-recovery--KR-06)

| 核对对象 | 此前或输入 | 当前结果 | 回读位置 |
| --- | --- | --- | --- |
| Markdown | 文件已写 | 已存在的正文 | 文件端口与条目ID |
| 数据库 | 与文件分歧 | 重建记录后读回 | knowledge_entries |
| 查询入口 | 可能仍旧 | 向量维护另查报告 | 按ID读回，再查索引 |

这个分支从上一次写入留下的文件开始。同步读取文件并更新数据库。 重读条目并检查同步报告。syncAll 的维护端口完成也要继续检查嵌套报告。

测试用触发器模拟数据库失败，解除故障后才显式同步。向量维护另见 V07-S2。

## 功能单元与调用接缝

各单元按真实入口拆分职责；门面暴露、内部调用和宿主装配是不同关系。关联图提供相邻阅读上下文，故障产生位置以条目源码为准。

<a id="m-M10-01" class="stable-anchor"></a>
<a id="结构内容唯一性分层校验" class="stable-anchor"></a>

### 结构、内容、唯一性分层校验

入口：`src/domain/knowledge/UnifiedValidator.ts#UnifiedValidator`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | 候选wire、系统注入字段及是否跳过唯一性 |
| 输出 | 独立structural快照和最终pass/errors/warnings |
| 后续调用 / 绑定 | #checkFields；#checkContentQuality；#checkUniqueness |
| 状态与副作用 | 记录submission由调用者显式进行；validate本身不写知识库 |
| 能力边界 | 结构诊断在唯一性追加错误前复制；不得用最终错误文字反推结构是否有效。 |

关联：[校验、创建和后续维护各确认什么](README.md#graph-r3-authoring-and-sync-effects) · 包入口 [@alembic/core/knowledge](../../data/public-api.json)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 校验候选并选择普通创建入口](../../journeys/j01.md#J01-01)

<a id="m-M10-02" class="stable-anchor"></a>
<a id="普通candidate批次生产" class="stable-anchor"></a>

### 普通candidate批次生产

入口：`src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | source/items/options |
| 输出 | created/rejected/blocked/merged/duplicates及pendingSemanticReview |
| 后续调用 / 绑定 | UnifiedValidator.validate；Similarity/ConsolidationAdvisor；KnowledgeService.create；KnowledgeService.updateQuality |
| 状态与副作用 | 逐项创建；批内关系回填与评分是后续动作 |
| 能力边界 | 整批非原子；普通create与严格prepared准入不同；一个rejected不证明之前创建的条目撤销。 |

关联：[校验、创建和后续维护各确认什么](README.md#graph-r3-authoring-and-sync-effects) · [为什么先写文件再建索引](README.md#graph-knowledge-create) · [K3-VALIDATION · 字段/内容/唯一性不通过](README.md#f-K3-VALIDATION) · [K3-ADVISOR · ConsolidationAdvisor抛异常](README.md#f-K3-ADVISOR) · [K3-CREATE · 单项KnowledgeService.create抛错](README.md#f-K3-CREATE) · [K3-QUALITY · 创建后updateQuality失败](README.md#f-K3-QUALITY) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/knowledge](../../data/public-api.json)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 校验候选并选择普通创建入口](../../journeys/j01.md#J01-01) · [一条约定怎样从候选变成搜索结果？ · 区分主写入与衍生效果的完成](../../journeys/j01.md#J01-04)

<a id="m-M10-03" class="stable-anchor"></a>
<a id="服务提交hook与路由" class="stable-anchor"></a>

### 服务提交Hook与路由

入口：`src/service/knowledge/KnowledgeService.ts#KnowledgeService`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | 已校验wire与ServiceContext |
| 输出 | 准备好的pending/staging/deprecated实体或ValidationError |
| 后续调用 / 绑定 | findByTitle；KnowledgeEntry.fromJSON；onKnowledgeSubmit；ConfidenceRouter.route |
| 状态与副作用 | 真实file-first后另投射关系/审计/事件 |
| 能力边界 | Hook block在持久化前拒绝；创建后的Hook和自动关系是best effort，不能捆成跨资源事务。 |

关联：[为什么先写文件再建索引](README.md#graph-knowledge-create) · [校验、创建和后续维护各确认什么](README.md#graph-r3-authoring-and-sync-effects) · [文件同名，能直接覆盖吗？](README.md#graph-markdown-identity) · [F10-FILE-COLLISION · 另一条知识占用了相同目录下的目标文件名](README.md#f-F10-FILE-COLLISION) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/knowledge](../../data/public-api.json)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 实体准备、提交 Hook 与置信路由](../../journeys/j01.md#J01-02) · [一条约定怎样从候选变成搜索结果？ · 先持久化文件，再提交 DB 并核对实体 ID](../../journeys/j01.md#J01-03) · [一条约定怎样从候选变成搜索结果？ · 区分主写入与衍生效果的完成](../../journeys/j01.md#J01-04)

相关运行证据

- [V10-D · 同目录两条知识的触发词生成同一文件名时，第二个身份不能覆盖原文件。](../../evidence/README.md#case-V10-D) — 拒绝验证；所列断言已核验

<a id="m-M10-04" class="stable-anchor"></a>
<a id="markdown同步及后置向量维护" class="stable-anchor"></a>

### Markdown同步及后置向量维护

入口：`src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | DB句柄、dryRun/force/skipViolations、可选vectorMaintenance |
| 输出 | sync返回synced/created/updated/skipped/orphaned/violations；syncAll维护reject时不返回报告；resolve时原样携带unknown report，completed只表示端口完成调用。 |
| 后续调用 / 绑定 | syncAll先同步sync→收集Markdown→读取/解析→登记id→审计/构造行/upsert→孤儿检查，之后才await注入的reconcileAuthoritativeCorpus。sync本身不经KnowledgeService事件，向量维护须显式端口。 |
| 状态与副作用 | 逐文件upsert；手改审计；孤儿deprecated；最后显式await向量维护 |
| 能力边界 | 没有跨文件/DB/向量事务。非PersistenceError异常可skip，id登记前后决定是否进入孤儿集合；orphaned不独立证明磁盘文件已删除。completed不保证nested report成功或向量健康，未配置为not-configured，dryRun不调用维护。 |

关联：[在哪一步失败，决定怎样恢复](README.md#graph-knowledge-recovery) · [校验、创建和后续维护各确认什么](README.md#graph-r3-authoring-and-sync-effects) · [切换前检查什么](../12-vector-generations/README.md#graph-vector-generation-visibility) · [同步返回后还要看哪份报告](README.md#graph-knowledge-sync-post-maintenance) · [K3-SYNC-AUDIT · 手改violation的审计insert失败](README.md#f-K3-SYNC-AUDIT) · [K3-SYNC-SKIP · 逐文件读取、解析或未分类处理异常，且不是PersistenceError](README.md#f-K3-SYNC-SKIP) · [K3-SYNC-VECTOR · syncAll中权威向量维护reject](README.md#f-K3-SYNC-VECTOR) · [K3-SYNC-RESULT · 维护端口resolve，但其unknown业务报告为failed/degraded](README.md#f-K3-SYNC-RESULT) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/knowledge](../../data/public-api.json)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 需要修复或手改同步时，显式扫描 Markdown](../../journeys/j01.md#J01-05) · [一条约定怎样从候选变成搜索结果？ · 需要 dense 检索时单独确认向量路由可见](../../journeys/j01.md#J01-07)

相关运行证据

- [V07-S1 · 维护端口拒绝时DB已deprecated且region仍在；显式重试后真实HNSW新adapter重开无遗留向量。](../../evidence/README.md#case-V07-S1) — 恢复验证；所列断言已核验
- [V07-S2 · completed只说明端口resolve；嵌套业务报告仍可failed。](../../evidence/README.md#case-V07-S2) — 边界观察；所列断言已核验
- [V07-S3 · 受控短暂读取失败可把仍存在的文件判作orphan；排故重扫恢复文件中的lifecycle。](../../evidence/README.md#case-V07-S3) — 风险观察；所列断言已核验
- [V07-S4 · 空文件语料仍做孤儿检查；syncAll等待维护Promise后返回。](../../evidence/README.md#case-V07-S4) — 正常路径；所列断言已核验

<a id="m-M10-05" class="stable-anchor"></a>
<a id="recipe就绪与发布委托" class="stable-anchor"></a>

### Recipe就绪与发布委托

入口：`src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | 已存在Recipe id、publish context |
| 输出 | readiness report或publish结果 |
| 后续调用 / 绑定 | evaluateRetrievalReadiness；KnowledgeService.publish |
| 状态与副作用 | 发布由知识服务统一状态/持久化链完成 |
| 能力边界 | 缺端口抛unavailable；普通create不是自动publish，active转移仍需readiness。 |

关联：[暂存期结束后，发布还差哪一步？](../14-sustain-proposals/README.md#graph-r3-staging-two-phase-effects) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/knowledge](../../data/public-api.json)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 显式检查 readiness 并执行合法发布/晋级](../../journeys/j01.md#J01-06)

<a id="m-M10-06" class="stable-anchor"></a>


### 知识删除：文件、目标事务与后置效果分段

入口：`src/service/knowledge/KnowledgeService.ts#KnowledgeService`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | 现存知识id、ServiceContext、明确注入的fileStore/仓储及可选审计与事件端口。 |
| 输出 | 主链完成返回{success:true,id}；FileWriteError、DivergenceError或后置listener错误分别对应不同已发生状态。起初主行不存在时NotFound。 |
| 后续调用 / 绑定 | delete先登记activeDeletes并移除该id待处理关系任务→_findOrThrow→commitKnowledgeWrite(remove)→逐个referrer持久更新→目标/FK仓储事务→兼容清理→_audit→同步emit。 |
| 状态与副作用 | 目标Markdown先移除；referrer逐个file-first更新不属于目标删除事务。目标/FK事务后仍有兼容清理、non-blocking审计及同步事件；finally只解除activeDeletes计数。 |
| 能力边界 | fileStore缺失为DB-only兼容路径。remove=false可继续索引清理；成功返回不证明异步边清理、审计或向量已耐久。同ID重试只针对仍有主行的分歧，主行已无不能靠再次delete重放listener。 |

关联：[删除失败后先确认主记录是否存在](README.md#graph-knowledge-delete-recovery) · [K3-DELETE-FILE · 目标remove遇到unlink、读取或owner歧义拒绝](README.md#f-K3-DELETE-FILE) · [K3-DELETE-DB · 目标文件移除后，referrer更新或目标/FK提交失败](README.md#f-K3-DELETE-DB) · [K3-DELETE-POST · 目标删除完成后同步knowledge:deleted listener抛错](README.md#f-K3-DELETE-POST) · 包入口 [@alembic/core/knowledge](../../data/public-api.json)

返回业务旅程：[删除失败后，还能直接重试吗？ · 确认目标存在、文件归属和删除入口](../../journeys/j05.md#J05-01) · [删除失败后，还能直接重试吗？ · 文件先移除，再更新referrer与删除目标事务](../../journeys/j05.md#J05-02) · [删除失败后，还能直接重试吗？ · 独立观察兼容清理、审计和事件](../../journeys/j05.md#J05-03) · [删除失败后，还能直接重试吗？ · 读回状态后选择显式重试或停止](../../journeys/j05.md#J05-04)

相关运行证据

- [V06-D1 · unlink拒绝后文件和主行仍在，未发删除事件。](../../evidence/README.md#case-V06-D1) — 拒绝验证；所列断言已核验
- [V06-D2 · 文件ID归属歧义阻断删除，DB未改变。](../../evidence/README.md#case-V06-D2) — 拒绝验证；所列断言已核验
- [V06-D3 · 文件已不存在仍可清理现存DB主行。](../../evidence/README.md#case-V06-D3) — 正常路径；所列断言已核验
- [V06-D4 · 目标/FK事务拒绝时保留从表；排故后service.delete清理主行与所列从表。](../../evidence/README.md#case-V06-D4) — 恢复验证；所列断言已核验
- [V06-D5 · ABORT后目标文件已无、主行仍在；同ID再次delete完成清理。](../../evidence/README.md#case-V06-D5) — 恢复验证；所列断言已核验
- [V06-D6 · IGNORE不会成为假成功；分歧后同ID再次delete完成清理。](../../evidence/README.md#case-V06-D6) — 恢复验证；所列断言已核验
- [V06-D7 · 同一fixture记录文件先删、DB拒绝、同ID重试后主行消失与事件一次。](../../evidence/README.md#case-V06-D7) — 恢复验证；所列断言已核验
- [V06-D8 · 审计拒绝不阻断；同步事件报错发生在删除后，再delete得到NotFound。](../../evidence/README.md#case-V06-D8) — 边界观察；所列断言已核验
- [V06-D9 · 删除目标后反向引用清理在显式sync之后仍保持。](../../evidence/README.md#case-V06-D9) — 正常路径；所列断言已核验


## 生成的图与逐边依据

此区域由同页结构化图模型生成；请修改 frontmatter，再显式运行 `npm run inventory:write`，不要单独修改表格或 Mermaid。

<a id="graph-knowledge-lifecycle"></a>

### 候选怎样成为正式知识

图 ID：`knowledge-lifecycle` · S0 · 待审核的条目可以直接发布，也可以先暂存。暂存条目已经能被部分功能使用。箭头表示允许的方向，具体操作还要满足内容和检索条件。

```mermaid
stateDiagram-v2
accTitle: 候选怎样成为正式知识
accDescr: 待审核的条目可以直接发布，也可以先暂存。暂存条目已经能被部分功能使用。箭头表示允许的方向，具体操作还要满足内容和检索条件。
state "待审核 pending" as n0
state "暂存 staging" as n1
state "已发布 active" as n2
state "演化中 evolving" as n3
state "衰退观察 decaying" as n4
state "已弃用 deprecated" as n5
n0 --> n1 : 待审核转暂存
n0 --> n2 : 待审核转已发布
n0 --> n5 : 待审核转已弃用
n1 --> n2 : 暂存转已发布
n1 --> n0 : 暂存转待审核
n2 --> n3 : 已发布转演化中
n2 --> n4 : 已发布转衰退观察
n2 --> n5 : 已发布转已弃用
n3 --> n1 : 演化中转暂存
n3 --> n2 : 演化中转已发布
n3 --> n4 : 演化中转衰退观察
n4 --> n2 : 衰退观察转已发布
n4 --> n5 : 衰退观察转已弃用
n5 --> n0 : 已弃用转待审核
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-knowledge-lifecycle--life-pending-staging"></a>life-pending-staging | 待审核转暂存 | `src/domain/knowledge/Lifecycle.ts#VALID_TRANSITIONS` | none | test/Lifecycle.test.ts 的 validTransitions 数组列有 pending → staging。标题在循环中动态生成，未绑定静态 case。 |  |
| <a id="e-knowledge-lifecycle--life-pending-active"></a>life-pending-active | 待审核转已发布 | `src/domain/knowledge/Lifecycle.ts#VALID_TRANSITIONS` | indirect | publish: pending → active |  |
| <a id="e-knowledge-lifecycle--life-pending-deprecated"></a>life-pending-deprecated | 待审核转已弃用 | `src/domain/knowledge/Lifecycle.ts#VALID_TRANSITIONS` | none | test/Lifecycle.test.ts 的 validTransitions 数组列有 pending → deprecated。标题在循环中动态生成，未绑定静态 case。 |  |
| <a id="e-knowledge-lifecycle--life-staging-active"></a>life-staging-active | 暂存转已发布 | `src/domain/knowledge/Lifecycle.ts#VALID_TRANSITIONS` | none | test/Lifecycle.test.ts 的 validTransitions 数组列有 staging → active。标题在循环中动态生成，未绑定静态 case。 |  |
| <a id="e-knowledge-lifecycle--life-staging-pending"></a>life-staging-pending | 暂存转待审核 | `src/domain/knowledge/Lifecycle.ts#VALID_TRANSITIONS` | none | test/Lifecycle.test.ts 的 validTransitions 数组列有 staging → pending。标题在循环中动态生成，未绑定静态 case。 |  |
| <a id="e-knowledge-lifecycle--life-active-evolving"></a>life-active-evolving | 已发布转演化中 | `src/domain/knowledge/Lifecycle.ts#VALID_TRANSITIONS` | none | test/Lifecycle.test.ts 的 validTransitions 数组列有 active → evolving。标题在循环中动态生成，未绑定静态 case。 |  |
| <a id="e-knowledge-lifecycle--life-active-decaying"></a>life-active-decaying | 已发布转衰退观察 | `src/domain/knowledge/Lifecycle.ts#VALID_TRANSITIONS` | none | test/Lifecycle.test.ts 的 validTransitions 数组列有 active → decaying。标题在循环中动态生成，未绑定静态 case。 |  |
| <a id="e-knowledge-lifecycle--life-active-deprecated"></a>life-active-deprecated | 已发布转已弃用 | `src/domain/knowledge/Lifecycle.ts#VALID_TRANSITIONS` | indirect | deprecate: active → deprecated |  |
| <a id="e-knowledge-lifecycle--life-evolving-staging"></a>life-evolving-staging | 演化中转暂存 | `src/domain/knowledge/Lifecycle.ts#VALID_TRANSITIONS` | none | test/Lifecycle.test.ts 的 validTransitions 数组列有 evolving → staging。标题在循环中动态生成，未绑定静态 case。 |  |
| <a id="e-knowledge-lifecycle--life-evolving-active"></a>life-evolving-active | 演化中转已发布 | `src/domain/knowledge/Lifecycle.ts#VALID_TRANSITIONS` | none | test/Lifecycle.test.ts 的 validTransitions 数组列有 evolving → active。标题在循环中动态生成，未绑定静态 case。 |  |
| <a id="e-knowledge-lifecycle--life-evolving-decaying"></a>life-evolving-decaying | 演化中转衰退观察 | `src/domain/knowledge/Lifecycle.ts#VALID_TRANSITIONS` | none | test/Lifecycle.test.ts 的 validTransitions 数组列有 evolving → decaying。标题在循环中动态生成，未绑定静态 case。 |  |
| <a id="e-knowledge-lifecycle--life-decaying-active"></a>life-decaying-active | 衰退观察转已发布 | `src/domain/knowledge/Lifecycle.ts#VALID_TRANSITIONS` | none | test/Lifecycle.test.ts 的 validTransitions 数组列有 decaying → active。标题在循环中动态生成，未绑定静态 case。 |  |
| <a id="e-knowledge-lifecycle--life-decaying-deprecated"></a>life-decaying-deprecated | 衰退观察转已弃用 | `src/domain/knowledge/Lifecycle.ts#VALID_TRANSITIONS` | none | test/Lifecycle.test.ts 的 validTransitions 数组列有 decaying → deprecated。标题在循环中动态生成，未绑定静态 case。 |  |
| <a id="e-knowledge-lifecycle--life-deprecated-pending"></a>life-deprecated-pending | 已弃用转待审核 | `src/domain/knowledge/Lifecycle.ts#VALID_TRANSITIONS` | indirect | reactivate: deprecated → pending |  |

<a id="graph-knowledge-create"></a>

### 为什么先写文件再建索引

图 ID：`knowledge-create` · F1 · 正文保存后再写数据库，随后核对读回的条目 ID。只有主写入已确认，才继续更新关系、记录审计和通知其他服务。

```mermaid
flowchart TD
accTitle: 为什么先写文件再建索引
accDescr: 正文保存后再写数据库，随后核对读回的条目 ID。只有主写入已确认，才继续更新关系、记录审计和通知其他服务。
n0["服务准备实体<br/>KnowledgeService.create"]
n1["提交顺序<br/>commitKnowledgeWrite"]
n2["Markdown文件端口<br/>KnowledgeFileStore.persist"]
n3["数据库闭包<br/>repository.create"]
n4["关系、审计与事件"]
n5["兼容DB-only结果"]
n0 e0@-->|"传entry、fileStore、commit闭包"| n1
n1 e1@-->|"先执行同步文件操作"| n2
n1 e2@-->|"文件成功后await commit"| n3
n3 e3@-->|"读回身份必须匹配"| n1
n0 e4@-->|"持久化之后投射relations"| n4
n1 e5@-->|"未注入文件端口则保留旧返回"| n5
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
class n3 store
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-knowledge-create--KW-01"></a>KW-01 | 传entry、fileStore、commit闭包 | `src/service/knowledge/KnowledgeService.ts#KnowledgeService` | indirect | commits durable truth that survives synchronization | [J01 · 先持久化文件，再提交 DB 并核对实体 ID](../../journeys/j01.md#J01-03) |
| <a id="e-knowledge-create--KW-02"></a>KW-02 | 先执行同步文件操作 | `src/service/knowledge/commitKnowledgeWrite.ts#commitKnowledgeWrite` | indirect | commits durable truth that survives synchronization | [J01 · 先持久化文件，再提交 DB 并核对实体 ID](../../journeys/j01.md#J01-03) |
| <a id="e-knowledge-create--KW-03"></a>KW-03 | 文件成功后await commit | `src/service/knowledge/commitKnowledgeWrite.ts#commitKnowledgeWrite` | indirect | commits durable truth that survives synchronization | [J01 · 先持久化文件，再提交 DB 并核对实体 ID](../../journeys/j01.md#J01-03) |
| <a id="e-knowledge-create--KW-04"></a>KW-04 | 读回身份必须匹配 | `src/service/knowledge/commitKnowledgeWrite.ts#commitKnowledgeWrite` | indirect | reports %s as divergence and sync can restore the durable file | [J01 · 先持久化文件，再提交 DB 并核对实体 ID](../../journeys/j01.md#J01-03) |
| <a id="e-knowledge-create--KW-05"></a>KW-05 | 持久化之后投射relations | `src/service/knowledge/KnowledgeService.ts#KnowledgeService` | none | 本边展示实际调用顺序；没有为关系、审计、事件的全部交错指定一个覆盖case。 | [J01 · 区分主写入与衍生效果的完成](../../journeys/j01.md#J01-04) |
| <a id="e-knowledge-create--KW-06"></a>KW-06 | 未注入文件端口则保留旧返回 | `src/service/knowledge/commitKnowledgeWrite.ts#commitKnowledgeWrite` | indirect | preserves %s null/error and audit ordering | [J01 · 先持久化文件，再提交 DB 并核对实体 ID](../../journeys/j01.md#J01-03) |

<a id="graph-knowledge-recovery"></a>

### 在哪一步失败，决定怎样恢复

图 ID：`knowledge-recovery` · R0 · 文件被拒绝时还没提交数据库。文件已保存、索引却失败时，应保留文件，按分歧错误给出的身份核对并显式同步。

```mermaid
flowchart TD
accTitle: 在哪一步失败，决定怎样恢复
accDescr: 文件被拒绝时还没提交数据库。文件已保存、索引却失败时，应保留文件，按分歧错误给出的身份核对并显式同步。
n0["提交协调"]
n1["FileWriteError<br/>DB未开始"]
n2["DivergenceError<br/>文件保留"]
n3["宿主选择恢复<br/>排除原故障"]
n4["KnowledgeSyncService.syncAll"]
n5["解析Markdown真相"]
n6["upsert数据库索引"]
n0 e0@-->|"文件拒绝或抛错"| n1
n0 e1@-->|"DB失败或身份读回不符"| n2
n2 e2@-->|"reconcileVia提供建议，不是自动调用"| n3
n3 e3@-->|"测试fixture显示显式sync调用绑定"| n4
n4 e4@-->|"syncAll显式调用sync扫描读取"| n5
n5 e5@-->|"解析和hash检查后upsert"| n6
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
class n1 error
class n2 error
class n3 host
class n5 store
class n6 store
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-knowledge-recovery--KR-01"></a>KR-01 | 文件拒绝或抛错 | `src/service/knowledge/commitKnowledgeWrite.ts#commitKnowledgeWrite` | indirect | aborts before DB mutation when the file store rejects the write |  |
| <a id="e-knowledge-recovery--KR-02"></a>KR-02 | DB失败或身份读回不符 | `src/service/knowledge/commitKnowledgeWrite.ts#commitKnowledgeWrite` | indirect | reports %s as divergence and sync can restore the durable file |  |
| <a id="e-knowledge-recovery--KR-03"></a>KR-03 | reconcileVia提供建议，不是自动调用 | `src/service/knowledge/commitKnowledgeWrite.ts#commitKnowledgeWrite` | indirect | reports %s as divergence and sync can restore the durable file | [J01 · 需要修复或手改同步时，显式扫描 Markdown](../../journeys/j01.md#J01-05) |
| <a id="e-knowledge-recovery--KR-04"></a>KR-04 | 测试fixture显示显式sync调用绑定 | `test/support/knowledge-runtime.ts#createKnowledgeRuntime` | indirect | reports %s as divergence and sync can restore the durable file |  |
| <a id="e-knowledge-recovery--KR-05"></a>KR-05 | syncAll显式调用sync扫描读取 | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` | indirect | commits durable truth that survives synchronization | [J01 · 需要修复或手改同步时，显式扫描 Markdown](../../journeys/j01.md#J01-05) |
| <a id="e-knowledge-recovery--KR-06"></a>KR-06 | 解析和hash检查后upsert | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` | indirect | commits durable truth that survives synchronization | [J01 · 需要修复或手改同步时，显式扫描 Markdown](../../journeys/j01.md#J01-05) |

<a id="graph-r3-authoring-and-sync-effects"></a>

### 校验、创建和后续维护各确认什么

图 ID：`r3-authoring-and-sync-effects` · A1 · 批量提交会逐项检查，前一项成功不会因为后一项被拒绝而消失。创建后还有质量评估，显式同步后还可能需要向量维护。

```mermaid
flowchart TD
accTitle: 校验、创建和后续维护各确认什么
accDescr: 批量提交会逐项检查，前一项成功不会因为后一项被拒绝而消失。创建后还有质量评估，显式同步后还可能需要向量维护。
n0["批量提交"]
n1["内容和重复检查"]
n2["拒绝该条"]
n3["逐条创建"]
n4["质量评分"]
n5["显式同步"]
n6["更新数据库索引"]
n7["向量维护"]
n0 e0@-->|"先校验"| n1
n1 e1@-->|"校验失败"| n2
n1 e2@-->|"校验通过"| n3
n3 e3@-->|"写入后评分"| n4
n5 e4@-->|"扫描文件"| n6
n6 e5@-->|"索引更新后"| n7
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
class n2 error
class n5 host
class n6 store
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-r3-authoring-and-sync-effects--K3-E1"></a>K3-E1 | 先校验 | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | indirect | 应拒绝缺少必填字段的候选 | [J01 · 校验候选并选择普通创建入口](../../journeys/j01.md#J01-01) |
| <a id="e-r3-authoring-and-sync-effects--K3-E2"></a>K3-E2 | 校验失败 | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | indirect | 应拒绝缺少必填字段的候选 | [J01 · 校验候选并选择普通创建入口](../../journeys/j01.md#J01-01) |
| <a id="e-r3-authoring-and-sync-effects--K3-E3"></a>K3-E3 | 校验通过 | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | indirect | 应通过验证并创建有效 Recipe | [J01 · 校验候选并选择普通创建入口](../../journeys/j01.md#J01-01) |
| <a id="e-r3-authoring-and-sync-effects--K3-E4"></a>K3-E4 | 写入后评分 | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` | indirect | Quality scoring 失败不应阻塞创建 | [J01 · 区分主写入与衍生效果的完成](../../journeys/j01.md#J01-04) |
| <a id="e-r3-authoring-and-sync-effects--K3-E5"></a>K3-E5 | 扫描文件 | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` | indirect | deprecates an orphan for an empty corpus and awaits authoritative vector maintenance |  |
| <a id="e-r3-authoring-and-sync-effects--K3-E6"></a>K3-E6 | 索引更新后 | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` | indirect | deprecates an orphan for an empty corpus and awaits authoritative vector maintenance | [J01 · 需要修复或手改同步时，显式扫描 Markdown](../../journeys/j01.md#J01-05) |

<a id="graph-knowledge-delete-recovery"></a>

### 删除失败后先确认主记录是否存在

图 ID：`knowledge-delete-recovery` · R0 · 文件删除后要清理反向引用和数据库记录。若失败发生在后续通知阶段，重试删除已经无法修复通知。

```mermaid
flowchart TD
accTitle: 删除失败后先确认主记录是否存在
accDescr: 文件删除后要清理反向引用和数据库记录。若失败发生在后续通知阶段，重试删除已经无法修复通知。
n0["现存id / delete"]
n1["同步owner检查与remove"]
n2["await逐个referrer更新"]
n3["await目标/FK事务"]
n4["兼容清理 / non-blocking audit"]
n5["同步emit / 返回"]
n6["FileWriteError"]
n7["DivergenceError"]
n8["后置错误 / 已删除"]
n9["调用者读回并选择动作"]
n0 e0@-->|"file-first协调器选择remove"| n1
n1 e1@-->|"文件完成后await反向引用更新"| n2
n2 e2@-->|"referrer后提交目标事务"| n3
n3 e3@-->|"目标事务后兼容清理与audit"| n4
n4 e4@-->|"同步emit不等于消费者已耐久"| n5
n1 e5@-->|"文件拒绝阻断DB"| n6
n3 e6@-->|"文件/DB分歧外抛"| n7
n5 e7@-->|"listener拒绝不补回真相"| n8
n7 e8@-->|"调用方按reconcileVia检查"| n9
n9 e9@-->|"仍有主行才显式同ID重试"| n0
n8 e10@-->|"主行已无则检查消费方"| n9
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
class n9 host
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-knowledge-delete-recovery--kd-1"></a>kd-1 | file-first协调器选择remove | `src/service/knowledge/KnowledgeService.ts#KnowledgeService` | direct | preserves DB truth on %s failure | [J05 · 确认目标存在、文件归属和删除入口](../../journeys/j05.md#J05-01) |
| <a id="e-knowledge-delete-recovery--kd-2"></a>kd-2 | 文件完成后await反向引用更新 | `src/service/knowledge/KnowledgeService.ts#KnowledgeService` | direct | keeps reverse-reference cleanup durable after deleting its target | [J05 · 文件先移除，再更新referrer与删除目标事务](../../journeys/j05.md#J05-02) |
| <a id="e-knowledge-delete-recovery--kd-3"></a>kd-3 | referrer后提交目标事务 | `src/service/knowledge/KnowledgeService.ts#KnowledgeService` | direct | deletes dependent proposal, warning and lifecycle rows in the repository transaction | [J05 · 文件先移除，再更新referrer与删除目标事务](../../journeys/j05.md#J05-02) |
| <a id="e-knowledge-delete-recovery--kd-4"></a>kd-4 | 目标事务后兼容清理与audit | `src/service/knowledge/KnowledgeService.ts#KnowledgeService` | direct | deletion listener failure does not restore committed truth | [J05 · 独立观察兼容清理、审计和事件](../../journeys/j05.md#J05-03) |
| <a id="e-knowledge-delete-recovery--kd-5"></a>kd-5 | 同步emit不等于消费者已耐久 | `src/service/knowledge/KnowledgeService.ts#KnowledgeService` | direct | deletion listener failure does not restore committed truth | [J05 · 独立观察兼容清理、审计和事件](../../journeys/j05.md#J05-03) |
| <a id="e-knowledge-delete-recovery--kd-6"></a>kd-6 | 文件拒绝阻断DB | `src/service/knowledge/commitKnowledgeWrite.ts#commitKnowledgeWrite` | direct | preserves DB truth on %s failure | [J05 · 确认目标存在、文件归属和删除入口](../../journeys/j05.md#J05-01) |
| <a id="e-knowledge-delete-recovery--kd-7"></a>kd-7 | 文件/DB分歧外抛 | `src/service/knowledge/commitKnowledgeWrite.ts#commitKnowledgeWrite` | direct | reports a DB %s after file removal and supports retry | [J05 · 文件先移除，再更新referrer与删除目标事务](../../journeys/j05.md#J05-02) |
| <a id="e-knowledge-delete-recovery--kd-8"></a>kd-8 | listener拒绝不补回真相 | `src/service/knowledge/KnowledgeService.ts#KnowledgeService` | direct | deletion listener failure does not restore committed truth | [J05 · 独立观察兼容清理、审计和事件](../../journeys/j05.md#J05-03) |
| <a id="e-knowledge-delete-recovery--kd-9"></a>kd-9 | 调用方按reconcileVia检查 | `src/service/knowledge/KnowledgeService.ts#KnowledgeService` | direct | deletion DB failure leaves a retryable identity | [J05 · 读回状态后选择显式重试或停止](../../journeys/j05.md#J05-04) |
| <a id="e-knowledge-delete-recovery--kd-10"></a>kd-10 | 仍有主行才显式同ID重试 | `src/service/knowledge/KnowledgeService.ts#KnowledgeService` | direct | deletion DB failure leaves a retryable identity | [J05 · 读回状态后选择显式重试或停止](../../journeys/j05.md#J05-04) |
| <a id="e-knowledge-delete-recovery--kd-11"></a>kd-11 | 主行已无则检查消费方 | `src/service/knowledge/KnowledgeService.ts#KnowledgeService` | direct | deletion listener failure does not restore committed truth | [J05 · 读回状态后选择显式重试或停止](../../journeys/j05.md#J05-04) |

<a id="graph-knowledge-sync-post-maintenance"></a>

### 同步返回后还要看哪份报告

图 ID：`knowledge-sync-post-maintenance` · R0 · 数据库同步先发生。后续维护返回只代表调用结束，实际索引状态还要读维护报告和存储。同一次扫描中的读取异常也要单独检查。

```mermaid
flowchart TD
accTitle: 同步返回后还要看哪份报告
accDescr: 数据库同步先发生。后续维护返回只代表调用结束，实际索引状态还要读维护报告和存储。同一次扫描中的读取异常也要单独检查。
n0["显式syncAll"]
n1["sync逐文件 / 登记id / upsert"]
n2["orphan检查 / 可deprecate"]
n3["await注入维护端口"]
n4["completed + unknown report"]
n5["reject / DB效果仍在"]
n6["调用方读回DB与store"]
n7["非PersistenceError skip"]
n8["dryRun或未配置跳过维护"]
n0 e0@-->|"同步先执行"| n1
n1 e1@-->|"循环结束后检查未登记id"| n2
n1 e2@-->|"普通异常记录并skip"| n7
n7 e3@-->|"未登记id仍可能被选中"| n2
n2 e4@-->|"直接DB变化后才await维护"| n3
n3 e5@-->|"resolve只标调用完成"| n4
n3 e6@-->|"reject传播 / 不撤销sync"| n5
n5 e7@-->|"调用方保留残留与诊断"| n6
n6 e8@-->|"排故后显式重调"| n0
n0 e9@-->|"dryRun / 未配置有独立状态"| n8
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
class n6 host
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-knowledge-sync-post-maintenance--ks-1"></a>ks-1 | 同步先执行 | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` | direct | sync maintenance rejection preserves DB changes and recovers the real vector store | [J01 · 需要修复或手改同步时，显式扫描 Markdown](../../journeys/j01.md#J01-05) |
| <a id="e-knowledge-sync-post-maintenance--ks-2"></a>ks-2 | 循环结束后检查未登记id | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` | direct | sync read failure and real file absence produce distinguishable orphan observations | [J01 · 需要修复或手改同步时，显式扫描 Markdown](../../journeys/j01.md#J01-05) |
| <a id="e-knowledge-sync-post-maintenance--ks-3"></a>ks-3 | 普通异常记录并skip | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` | direct | sync read failure and real file absence produce distinguishable orphan observations | [J01 · 需要修复或手改同步时，显式扫描 Markdown](../../journeys/j01.md#J01-05) |
| <a id="e-knowledge-sync-post-maintenance--ks-4"></a>ks-4 | 未登记id仍可能被选中 | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` | direct | sync read failure and real file absence produce distinguishable orphan observations | [J01 · 需要修复或手改同步时，显式扫描 Markdown](../../journeys/j01.md#J01-05) |
| <a id="e-knowledge-sync-post-maintenance--ks-5"></a>ks-5 | 直接DB变化后才await维护 | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` | direct | deprecates an orphan for an empty corpus and awaits authoritative vector maintenance | [J01 · 需要修复或手改同步时，显式扫描 Markdown](../../journeys/j01.md#J01-05) |
| <a id="e-knowledge-sync-post-maintenance--ks-6"></a>ks-6 | resolve只标调用完成 | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` | direct | sync completed can carry a failed maintenance business report | [J01 · 需要修复或手改同步时，显式扫描 Markdown](../../journeys/j01.md#J01-05) |
| <a id="e-knowledge-sync-post-maintenance--ks-7"></a>ks-7 | reject传播 / 不撤销sync | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` | direct | sync maintenance rejection preserves DB changes and recovers the real vector store | [J01 · 需要修复或手改同步时，显式扫描 Markdown](../../journeys/j01.md#J01-05) |
| <a id="e-knowledge-sync-post-maintenance--ks-8"></a>ks-8 | 调用方保留残留与诊断 | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` | direct | sync maintenance rejection preserves DB changes and recovers the real vector store | [J01 · 需要修复或手改同步时，显式扫描 Markdown](../../journeys/j01.md#J01-05) |
| <a id="e-knowledge-sync-post-maintenance--ks-9"></a>ks-9 | 排故后显式重调 | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` | direct | sync maintenance rejection preserves DB changes and recovers the real vector store | [J01 · 需要修复或手改同步时，显式扫描 Markdown](../../journeys/j01.md#J01-05) |
| <a id="e-knowledge-sync-post-maintenance--ks-10"></a>ks-10 | dryRun / 未配置有独立状态 | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` | direct | sync read failure and real file absence produce distinguishable orphan observations | [J01 · 需要修复或手改同步时，显式扫描 Markdown](../../journeys/j01.md#J01-05) |

<a id="graph-markdown-identity"></a>

### 文件同名，能直接覆盖吗？

图 ID：`markdown-identity` · F1 · 标题和条目编号不同仍可能生成相同文件名。写入器在替换目标前核对文件归属。这里只展开创建和修改，删除的恢复规则另见上图。

```mermaid
flowchart TD
accTitle: 文件同名，能直接覆盖吗？
accDescr: 标题和条目编号不同仍可能生成相同文件名。写入器在替换目标前核对文件归属。这里只展开创建和修改，删除的恢复规则另见上图。
n0["确定存储位置"]
n1["生成文件名"]
n2["检查目标归属"]
n3["拒绝覆盖"]
n4["文件写入错误"]
n5["持久化新文件"]
n6["清理旧路径"]
n7["提交数据库"]
n0 e0@-->|"候选与正式目录分开"| n1
n1 e1@-->|"优先用规范化的触发词"| n2
n2 e2@-->|"存在且无法确认同一身份"| n3
n3 e3@-->|"写入器返回空值"| n4
n2 e4@-->|"新路径或同一条目"| n5
n5 e5@-->|"新文件已写入"| n6
n6 e6@-->|"文件端口成功返回"| n7
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
class n0 entry
class n3 error
class n4 error
class n5 store
class n7 store
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-markdown-identity--FILE-01"></a>FILE-01 | 候选与正式目录分开 | `src/service/knowledge/KnowledgeFileWriter.ts#KnowledgeFileWriter` | none | 图中只说明目录选择。 |  |
| <a id="e-markdown-identity--FILE-02"></a>FILE-02 | 优先用规范化的触发词 | `src/service/knowledge/KnowledgeFileWriter.ts#_slugFilename` | indirect | rejects a second owner of the same markdown slug |  |
| <a id="e-markdown-identity--FILE-03"></a>FILE-03 | 存在且无法确认同一身份 | `src/service/knowledge/KnowledgeFileWriter.ts#KnowledgeFileWriter` | indirect | rejects a second owner of the same markdown slug |  |
| <a id="e-markdown-identity--FILE-04"></a>FILE-04 | 写入器返回空值 | `src/service/knowledge/commitKnowledgeWrite.ts#commitKnowledgeWrite` | none | 碰撞实验止于文件端口，协调器错误另由既有服务用例覆盖。 |  |
| <a id="e-markdown-identity--FILE-05"></a>FILE-05 | 新路径或同一条目 | `src/service/knowledge/KnowledgeFileWriter.ts#KnowledgeFileWriter` | none | 正常持久化分支，碰撞实验只用于拒写。 |  |
| <a id="e-markdown-identity--FILE-06"></a>FILE-06 | 新文件已写入 | `src/service/knowledge/KnowledgeFileWriter.ts#KnowledgeFileWriter` | none | 旧路径清理发生在新文件替换之后。 |  |
| <a id="e-markdown-identity--FILE-07"></a>FILE-07 | 文件端口成功返回 | `src/service/knowledge/commitKnowledgeWrite.ts#commitKnowledgeWrite` | none | 数据库动作属于上层协调器。 |  |

<a id="graph-dependencies-10"></a>

### 文件依赖精选 · 静态关系

图 ID：`dependencies-10` · F0 · 显式选择集内的实际导入；类型边不代表运行调用，动态未知保留在全量索引。

**知识写入和文件同步在哪里分开？**

从 KnowledgeService 追到单条写入协调器，再看 KnowledgeSyncService 使用的文件写入器。两条路径都引用文件存储合同。

注入文件端口时，commitKnowledgeWrite 先操作文件，再等待数据库回调并比对条目 ID。没有端口的旧接入直接提交数据库。同步另行扫描文件，经解析和摘要检查后更新索引。

文件写入被拒时不会提交数据库。文件已写、数据库失败或读回 ID 不符会抛 DivergenceError。reconcileVia 只是修复建议。显式同步成功后，仍要分开看向量维护报告。

[KW-04](#e-knowledge-create--KW-04) · [KR-02](#e-knowledge-recovery--KR-02) · [KR-03](#e-knowledge-recovery--KR-03) · [KR-06](#e-knowledge-recovery--KR-06) · [ks-6](#e-knowledge-sync-post-maintenance--ks-6)

```mermaid
flowchart TD
accTitle: 文件依赖精选 · 静态关系
accDescr: 显式选择集内的实际导入；类型边不代表运行调用，动态未知保留在全量索引。
n0["knowledge/KnowledgeService.ts"]
n1["knowledge/commitKnowledgeWrite.ts"]
n2["knowledge/KnowledgeFileWriter.ts"]
n3["knowledge/KnowledgeSyncService.ts"]
n4["knowledge/KnowledgeFileStore.ts"]
n5["src/knowledge.ts"]
n6["evidence-ledger/index.ts"]
n7["knowledge/FieldSpec.ts"]
n8["knowledge/index.ts"]
n5 e0@-->|"混合再导出"| n6
n5 e1@-->|"再导出"| n7
n5 e2@-->|"再导出"| n8
n5 e3@-->|"类型再导出"| n4
n2 e4@-->|"类型导入"| n4
n0 e5@-->|"类型导入"| n4
n0 e6@-->|"值导入"| n1
n3 e7@-->|"值导入"| n2
n1 e8@-->|"类型导入"| n4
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
| <a id="e-dependencies-10--dep-10-0"></a>dep-10-0 | 混合再导出 | `src/knowledge.ts:4 → src/domain/knowledge/evidence-ledger/index.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-10--dep-10-1"></a>dep-10-1 | 再导出 | `src/knowledge.ts:17 → src/domain/knowledge/FieldSpec.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-10--dep-10-2"></a>dep-10-2 | 再导出 | `src/knowledge.ts:35 → src/domain/knowledge/index.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-10--dep-10-3"></a>dep-10-3 | 类型再导出 | `src/knowledge.ts:152 → src/repository/knowledge/KnowledgeFileStore.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-10--dep-10-4"></a>dep-10-4 | 类型导入 | `src/service/knowledge/KnowledgeFileWriter.ts:36 → src/repository/knowledge/KnowledgeFileStore.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-10--dep-10-5"></a>dep-10-5 | 类型导入 | `src/service/knowledge/KnowledgeService.ts:4 → src/repository/knowledge/KnowledgeFileStore.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-10--dep-10-6"></a>dep-10-6 | 值导入 | `src/service/knowledge/KnowledgeService.ts:6 → src/service/knowledge/commitKnowledgeWrite.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-10--dep-10-7"></a>dep-10-7 | 值导入 | `src/service/knowledge/KnowledgeSyncService.ts:25 → src/service/knowledge/KnowledgeFileWriter.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-10--dep-10-8"></a>dep-10-8 | 类型导入 | `src/service/knowledge/commitKnowledgeWrite.ts:4 → src/repository/knowledge/KnowledgeFileStore.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |

### 导入与业务判断

**一次创建分两处确认**　注入文件写入器时先保存正文，再调用数据库闭包并确认回读身份。文件已成功而数据库失败时报告分歧。 [导入位置](#e-dependencies-10--dep-10-6) · [业务分支](#e-knowledge-create--KW-03)

## 失败后的状态与恢复责任

先检查已落盘状态，再决定恢复。自动动作只描述代码已执行的分支；显式恢复不能据提示文字推断为自动调用。

<a id="f-K3-VALIDATION" class="stable-anchor"></a>
<a id="k3-validation--字段内容唯一性不通过" class="stable-anchor"></a>

### K3-VALIDATION · 字段/内容/唯一性不通过

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 当前候选未进入知识服务；同批其他候选可继续 |
| Core自动做什么 | 加入rejected并保留validation errors |
| 谁显式恢复 | 宿主修正wire与来源后重新提交该项 |
| 必须停止的条件 | validation.pass=false停止该项，不停止整个批次 |
| 源码定位 | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` |

```ts
reason: 'validation_failed',
```

关联：[普通candidate批次生产](README.md#m-M10-02) · [校验、创建和后续维护各确认什么](README.md#graph-r3-authoring-and-sync-effects) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/knowledge](../../data/public-api.json)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 校验候选并选择普通创建入口](../../journeys/j01.md#J01-01)

断言关系：**indirect**。`test/unit/RecipeProductionGateway.test.ts` · `应拒绝缺少必填字段的候选`

gateway真实validate路径，mock知识服务未创建；仅控制流证据（negative）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(result.rejected[0].reason).toBe('validation_failed');
```

<a id="f-K3-ADVISOR" class="stable-anchor"></a>
<a id="k3-advisor--consolidationadvisor抛异常" class="stable-anchor"></a>

### K3-ADVISOR · ConsolidationAdvisor抛异常

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 相似度阶段后的候选仍在内存，未因advisor异常被写入 |
| Core自动做什么 | 记录warn并把submittableItems恢复为afterSimilarityItems，继续普通create |
| 谁显式恢复 | 若需要融合语义，宿主修复advisor后显式再评审，不能假定已融合 |
| 必须停止的条件 | 本分支不阻断创建；strict入口另有门禁 |
| 源码定位 | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` |

```ts
submittableItems = afterSimilarityItems;
```

关联：[普通candidate批次生产](README.md#m-M10-02) · [校验、创建和后续维护各确认什么](README.md#graph-r3-authoring-and-sync-effects) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/knowledge](../../data/public-api.json)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 校验候选并选择普通创建入口](../../journeys/j01.md#J01-01)

断言关系：**indirect**。`test/unit/RecipeProductionGateway.test.ts` · `ConsolidationAdvisor 异常应降级为直接提交`

注入抛错advisor，gateway仍调用mock create成功（fallback）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(result.created).toHaveLength(1);
```

<a id="f-K3-CREATE" class="stable-anchor"></a>
<a id="k3-create--单项knowledgeservicecreate抛错" class="stable-anchor"></a>

### K3-CREATE · 单项KnowledgeService.create抛错

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 该项可能在底层写入/衍生阶段失败；此前成功项仍存在 |
| Core自动做什么 | 将该项记为create_failed并继续处理其余项 |
| 谁显式恢复 | 先按底层错误查文件/DB/审计状态，再决定sync或重提；不得盲目重复创建 |
| 必须停止的条件 | 异常停止当前项；DivergenceError提示不是自动sync |
| 源码定位 | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` |

```ts
reason: 'create_failed',
```

关联：[普通candidate批次生产](README.md#m-M10-02) · [校验、创建和后续维护各确认什么](README.md#graph-r3-authoring-and-sync-effects) · [为什么先写文件再建索引](README.md#graph-knowledge-create) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/knowledge](../../data/public-api.json)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 校验候选并选择普通创建入口](../../journeys/j01.md#J01-01) · [一条约定怎样从候选变成搜索结果？ · 实体准备、提交 Hook 与置信路由](../../journeys/j01.md#J01-02) · [一条约定怎样从候选变成搜索结果？ · 区分主写入与衍生效果的完成](../../journeys/j01.md#J01-04)

断言关系：**indirect**。`test/unit/RecipeProductionGateway.test.ts` · `KnowledgeService.create 失败应记入 rejected`

mock create抛错，gateway将其分类到rejected（negative）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(result.rejected[0].reason).toBe('create_failed');
```

<a id="f-K3-QUALITY" class="stable-anchor"></a>
<a id="k3-quality--创建后updatequality失败" class="stable-anchor"></a>

### K3-QUALITY · 创建后updateQuality失败

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | created实体已加入返回集，正文创建不撤回 |
| Core自动做什么 | 吞评分异常，保留创建成功 |
| 谁显式恢复 | 宿主可显式调用updateQuality重新计算，需验证持久化结果 |
| 必须停止的条件 | 评分失败不阻断普通创建；不可把created等同评分成功 |
| 源码定位 | `src/service/knowledge/RecipeProductionGateway.ts#RecipeProductionGateway` |

```ts
await this.#knowledgeService.updateQuality(saved.id, { userId });
```

关联：[普通candidate批次生产](README.md#m-M10-02) · [为什么先写文件再建索引](README.md#graph-knowledge-create) · [校验、创建和后续维护各确认什么](README.md#graph-r3-authoring-and-sync-effects) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/knowledge](../../data/public-api.json)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 区分主写入与衍生效果的完成](../../journeys/j01.md#J01-04)

断言关系：**indirect**。`test/unit/RecipeProductionGateway.test.ts` · `Quality scoring 失败不应阻塞创建`

mock updateQuality抛错，已创建实体仍保留created结果（fallback）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(result.created).toHaveLength(1);
```

<a id="f-K3-SYNC-AUDIT" class="stable-anchor"></a>
<a id="k3-sync-audit--手改violation的审计insert失败" class="stable-anchor"></a>

### K3-SYNC-AUDIT · 手改violation的审计insert失败

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 本文件后续upsert未执行，之前文件可能已经同步 |
| Core自动做什么 | 抛PersistenceError，经sync catch继续上抛 |
| 谁显式恢复 | 修复审计存储后显式重新sync并核对已有DB变化 |
| 必须停止的条件 | PersistenceError立即中断本次sync；无整体回滚 |
| 源码定位 | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` |

```ts
'Audit insert failed — manual-edit violation record was not persisted',
```

关联：[Markdown同步及后置向量维护](README.md#m-M10-04) · [在哪一步失败，决定怎样恢复](README.md#graph-knowledge-recovery) · [校验、创建和后续维护各确认什么](README.md#graph-r3-authoring-and-sync-effects) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/knowledge](../../data/public-api.json)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 需要修复或手改同步时，显式扫描 Markdown](../../journeys/j01.md#J01-05)

断言关系：**indirect**。`test/FailureSemanticsCO3.test.ts` · `audit insert run failure throws PersistenceError instead of warn-and-continue`

直接调用真实_logViolation并注入失败stmt，错误操作分类保留（negative）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect((caught as PersistenceError).details.operation).toBe('audit-insert-run');
```

<a id="f-K3-SYNC-SKIP" class="stable-anchor"></a>
<a id="k3-sync-skip--逐文件读取解析等非persistenceerror" class="stable-anchor"></a>

### K3-SYNC-SKIP · 逐文件读取、解析或未分类处理异常，且不是PersistenceError

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 本轮已有DB写入保留；失败发生在登记id之前时，仍存在的文件可能进入orphan并被deprecated；登记后失败不由本轮缺id分支再判孤儿。 |
| Core自动做什么 | 记录error、skipped++，继续其他文件与孤儿检测 |
| 谁显式恢复 | 宿主检查失败路径是否仍存在/可读，再重试sync并核对lifecycle；不能把skipped看作无副作用 |
| 必须停止的条件 | 仅该文件步骤跳过；孤儿检测没有按同一文件再次确认存在的保证 |
| 源码定位 | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` |

#### 恢复检查顺序

前提：保留同一root/DB/id、原文件字节和本轮skipped/orphaned报告；先确认失败发生于读取/登记id之前还是之后。

1. 读实际sourceFile是否仍在、id与hash是否一致，核对skipped及orphaned。 — 受控一次读取失败能产生orphan，即便文件仍在；报告名称不独立证明磁盘删除。（观察来源：`src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService`；字段：sourceFile、id、skipped、orphaned）
2. 重读DB lifecycle并比较文件中lifecycle。 — 正式扫描可能已deprecated，dryRun只报告；内容与向量需另核。（观察来源：`src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService`；字段：lifecycle、syncedIds）
3. 检查PersistenceError还是普通skip日志。 — 前者直接终止；后者记录错误后继续，不自动重试读取。（观察来源：`src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService`；字段：error、skipped）

显式动作：排除读取故障并确认文件真相后显式重扫；有维护端口时分别检查其报告与store。先dryRun不能替代正式写后的读回。

重试身份：复用原id与原文件；不能用重新create掩盖暂时读失败。

完成断言：读取恢复后skipped=0，文件仍同hash，DB按文件恢复；真实缺文件control与读取失败分开。当前样本不证明向量修复。

停止条件：文件归属/hash不明、PersistenceError或真实写入仍失败时停止；不因orphaned直接删除仍在的文件。

```ts
report.skipped++;
```

关联：[Markdown同步及后置向量维护](README.md#m-M10-04) · [在哪一步失败，决定怎样恢复](README.md#graph-knowledge-recovery) · [校验、创建和后续维护各确认什么](README.md#graph-r3-authoring-and-sync-effects) · [同步返回后还要看哪份报告](README.md#graph-knowledge-sync-post-maintenance) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/knowledge](../../data/public-api.json)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 需要修复或手改同步时，显式扫描 Markdown](../../journeys/j01.md#J01-05)

相关运行证据

- [V07-S3 · 受控短暂读取失败可把仍存在的文件判作orphan；排故重扫恢复文件中的lifecycle。](../../evidence/README.md#case-V07-S3) — 风险观察；所列断言已核验

断言关系：**direct**。`alembic-core-architecture-atlas/probes/persistence-recovery.test.ts` · `sync read failure and real file absence produce distinguishable orphan observations`

受控短暂读取失败可把仍存在的文件判作orphan；排故重扫恢复文件中的lifecycle。（risk-observed）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(recovered).toMatchObject(
```

<a id="f-K3-SYNC-VECTOR" class="stable-anchor"></a>
<a id="k3-sync-vector--syncall中权威向量维护reject" class="stable-anchor"></a>

### K3-SYNC-VECTOR · syncAll中权威向量维护reject

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | Markdown与DB同步已完成；向量可能部分变化 |
| Core自动做什么 | await维护端口reject直接传播，syncAll没有专用错误重试/DB回滚；此前同步效果保留。 |
| 谁显式恢复 | 排除provider/store问题后显式reconcile或syncAll；读者保留DB/向量不一致诊断 |
| 必须停止的条件 | 无自动重试、无DB回滚，不能当作整个syncAll未执行 |
| 源码定位 | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` |

#### 恢复检查顺序

前提：确认syncAll已完成同步后，注入维护端口确实reject；保存原id、root、DB与端口错误。不要把resolve的failed报告误归为此分支。

1. 重读DB lifecycle/正文及源Markdown，确认直接同步的效果。 — 调用拒绝不代表DB没改；本样本文件已无且DB已deprecated。（观察来源：`src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService`；字段：id、lifecycle、sourceFile）
2. 保存端口错误及实际对账errors/inspection，读真实store残留ID。 — Core此层没有专用向量失败诊断；fixture将reconcileIndex.errors转reject，非宿主默认策略。（观察来源：`src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService`；字段：errors、initialInspection、finalInspection、vectorIds）
3. 明确store.flush与新adapter读回是否都完成。 — 内存删除不等于快照耐久；本样本以真实HNSW新adapter确认两类向量均已无。（观察来源：`src/infrastructure/vector/HnswVectorAdapter.ts#HnswVectorAdapter`；字段：listIds、getById、flush）

显式动作：修复实际store故障，再由调用方同root/DB/options显式syncAll或其明确维护协议；检查nested report后显式flush并读回。

重试身份：复用原知识id与权威语料；二次sync的orphaned可为空，因为DB前次已变更。

完成断言：DB保持目标状态、维护errors为空、真实store不再暴露目标；本probe另用同进程新HNSW adapter重开确认。

停止条件：errors/degraded/inspection仍不符合目标、来源冲突或flush失败时停止；不能把completed本身作为健康证明。

```ts
report.vectorMaintenanceReport = await this.#vectorMaintenance.reconcileAuthoritativeCorpus();
```

关联：[Markdown同步及后置向量维护](README.md#m-M10-04) · [在哪一步失败，决定怎样恢复](README.md#graph-knowledge-recovery) · [校验、创建和后续维护各确认什么](README.md#graph-r3-authoring-and-sync-effects) · [切换前检查什么](../12-vector-generations/README.md#graph-vector-generation-visibility) · [同步返回后还要看哪份报告](README.md#graph-knowledge-sync-post-maintenance) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/knowledge](../../data/public-api.json)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 需要修复或手改同步时，显式扫描 Markdown](../../journeys/j01.md#J01-05) · [一条约定怎样从候选变成搜索结果？ · 需要 dense 检索时单独确认向量路由可见](../../journeys/j01.md#J01-07)

相关运行证据

- [V07-S1 · 维护端口拒绝时DB已deprecated且region仍在；显式重试后真实HNSW新adapter重开无遗留向量。](../../evidence/README.md#case-V07-S1) — 恢复验证；所列断言已核验

断言关系：**direct**。`alembic-core-architecture-atlas/probes/persistence-recovery.test.ts` · `sync maintenance rejection preserves DB changes and recovers the real vector store`

维护端口拒绝时DB已deprecated且region仍在；显式重试后真实HNSW新adapter重开无遗留向量。（recovered）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(recovered.reopenedIds).toEqual([]);
```

<a id="f-K3-DELETE-FILE" class="stable-anchor"></a>


### K3-DELETE-FILE · 目标remove遇到unlink、读取或owner歧义拒绝

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 协调器尚未开始DB回调；目标文件是否存在仍需读回。 |
| Core自动做什么 | 记录entryId/operation/fileOperation并抛FileWriteError，不继续DB提交。 |
| 谁显式恢复 | 先核对owner/路径，再排除明确I/O故障，主行仍在时同ID delete。 |
| 必须停止的条件 | 归属不清时停止，不能直接unlink或清DB。 |
| 源码定位 | `src/service/knowledge/commitKnowledgeWrite.ts#commitKnowledgeWrite` |

#### 恢复检查顺序

前提：只处理已确认归属的同一知识根/DB/id；保存原异常和当前状态，先确定失败阶段。

1. 先保存FileWriteError的name/cause、原id/sourceFile及文件错误日志，再读文件归属和主行。 — FileWriteError没有DivergenceError.details；entryId/operation/fileOperation来自对应日志。（观察来源：`src/service/knowledge/commitKnowledgeWrite.ts#commitKnowledgeWrite`；字段：error.name、error.cause、entryId、operation、fileOperation）
2. 读回目标主行、目标FK从表和相关referrer的关系/Markdown。 — referrer可先变化；它们不与目标删除组成一个跨文件事务。（观察来源：`src/service/knowledge/KnowledgeService.ts#KnowledgeService`；字段：id、sourceFile、relations.related）
3. 主行已无时检查audit warning与同步listener错误，另外核对消费方。 — 审计拒绝被warn；同步emit异常可让调用拒绝但不会补回已删除数据。（观察来源：`src/service/knowledge/KnowledgeService.ts#KnowledgeService`；字段：knowledge:deleted、entryId、Audit log failed (non-blocking)）

显式动作：修复可核验的文件I/O原因后显式重试同ID delete。

重试身份：复用原id和原目标。只有目标主行仍存在时才能按同ID重试delete；不得新建替代实体或用sync代替删除。

完成断言：目标文件和主行均不存在；所列FK从表已清理，referrer关系经读回/同步后仍无旧引用；事件发出和消费者完成分别记录。

停止条件：owner/路径无法确认、错误原因仍在时停止。

```ts
throw new FileWriteError(fileFailureMessage, { cause: error });
```

关联：[知识删除：文件、目标事务与后置效果分段](README.md#m-M10-06) · [删除失败后先确认主记录是否存在](README.md#graph-knowledge-delete-recovery) · 包入口 [@alembic/core/knowledge](../../data/public-api.json)

返回业务旅程：[删除失败后，还能直接重试吗？ · 确认目标存在、文件归属和删除入口](../../journeys/j05.md#J05-01) · [删除失败后，还能直接重试吗？ · 读回状态后选择显式重试或停止](../../journeys/j05.md#J05-04)

相关运行证据

- [V06-D1 · unlink拒绝后文件和主行仍在，未发删除事件。](../../evidence/README.md#case-V06-D1) — 拒绝验证；所列断言已核验
- [V06-D2 · 文件ID归属歧义阻断删除，DB未改变。](../../evidence/README.md#case-V06-D2) — 拒绝验证；所列断言已核验

断言关系：**direct**。`test/KnowledgeServicePersistence.test.ts` · `preserves DB truth on %s failure`

unlink拒绝后文件和主行仍在，未发删除事件。（rejected）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(fs.existsSync(file)).toBe(true);
```

<a id="f-K3-DELETE-DB" class="stable-anchor"></a>


### K3-DELETE-DB · 目标文件移除后，referrer更新或目标/FK提交失败

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 文件已无；目标主行可能仍在；部分referrer可能已经改写。目标事务内失败的从表回滚不扩展到其他资源。 |
| Core自动做什么 | 抛带knowledge.delete与reconcileVia=KnowledgeService.delete的DivergenceError，无自动sync或文件恢复。 |
| 谁显式恢复 | 排除DB根因并读回确认目标仍在，再同ID显式delete。 |
| 必须停止的条件 | 目标已无或身份冲突时停止统一重试，转入后置效果检查。 |
| 源码定位 | `src/service/knowledge/commitKnowledgeWrite.ts#commitKnowledgeWrite` |

#### 恢复检查顺序

前提：只处理已确认归属的同一知识根/DB/id；保存原异常和当前状态，先确定失败阶段。

1. 先保存FileWriteError的name/cause、原id/sourceFile及文件错误日志，再读文件归属和主行。 — FileWriteError没有DivergenceError.details；entryId/operation/fileOperation来自对应日志。（观察来源：`src/service/knowledge/commitKnowledgeWrite.ts#commitKnowledgeWrite`；字段：error.name、error.cause、entryId、operation、fileOperation）
2. 读回目标主行、目标FK从表和相关referrer的关系/Markdown。 — referrer可先变化；它们不与目标删除组成一个跨文件事务。（观察来源：`src/service/knowledge/KnowledgeService.ts#KnowledgeService`；字段：id、sourceFile、relations.related）
3. 主行已无时检查audit warning与同步listener错误，另外核对消费方。 — 审计拒绝被warn；同步emit异常可让调用拒绝但不会补回已删除数据。（观察来源：`src/service/knowledge/KnowledgeService.ts#KnowledgeService`；字段：knowledge:deleted、entryId、Audit log failed (non-blocking)）

显式动作：目标主行仍在时，排除锁/受控触发器/连接故障后显式KnowledgeService.delete(id, context)。

重试身份：复用原id和原目标。只有目标主行仍存在时才能按同ID重试delete；不得新建替代实体或用sync代替删除。

完成断言：目标文件和主行均不存在；所列FK从表已清理，referrer关系经读回/同步后仍无旧引用；事件发出和消费者完成分别记录。

停止条件：不以重新create、删除DB或sync替代删除；referrer失败原因未核实不能声称全体一致。

```ts
throw new DivergenceError(dbFailureMessage, details, { cause: error });
```

关联：[知识删除：文件、目标事务与后置效果分段](README.md#m-M10-06) · [文件优先知识提交](../01-overall-package-boundaries/README.md#m-M01-05) · [删除失败后先确认主记录是否存在](README.md#graph-knowledge-delete-recovery) · 包入口 [@alembic/core/knowledge](../../data/public-api.json)

返回业务旅程：[删除失败后，还能直接重试吗？ · 文件先移除，再更新referrer与删除目标事务](../../journeys/j05.md#J05-02) · [删除失败后，还能直接重试吗？ · 读回状态后选择显式重试或停止](../../journeys/j05.md#J05-04)

相关运行证据

- [V06-D4 · 目标/FK事务拒绝时保留从表；排故后service.delete清理主行与所列从表。](../../evidence/README.md#case-V06-D4) — 恢复验证；所列断言已核验
- [V06-D5 · ABORT后目标文件已无、主行仍在；同ID再次delete完成清理。](../../evidence/README.md#case-V06-D5) — 恢复验证；所列断言已核验
- [V06-D6 · IGNORE不会成为假成功；分歧后同ID再次delete完成清理。](../../evidence/README.md#case-V06-D6) — 恢复验证；所列断言已核验
- [V06-D7 · 同一fixture记录文件先删、DB拒绝、同ID重试后主行消失与事件一次。](../../evidence/README.md#case-V06-D7) — 恢复验证；所列断言已核验

断言关系：**direct**。`test/KnowledgeServicePersistence.test.ts` · `reports a DB %s after file removal and supports retry`

ABORT后目标文件已无、主行仍在；同ID再次delete完成清理。（recovered）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(await env.repo.findById(id)).toBeNull();
```

<a id="f-K3-DELETE-POST" class="stable-anchor"></a>


### K3-DELETE-POST · 目标删除完成后同步knowledge:deleted listener抛错

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 文件和主行已删除，审计可能仅尝试；失败listener的效果未证明完成。 |
| Core自动做什么 | delete外层记录错误并重抛；finally释放删除标记，不补回已删实体。 |
| 谁显式恢复 | 读回已提交状态，定位具体listener/消费方的恢复协议；本入口没有统一重放消费者能力。 |
| 必须停止的条件 | 再次delete通常NotFound，不能以新create或盲目重试恢复后置效果。 |
| 源码定位 | `src/service/knowledge/KnowledgeService.ts#KnowledgeService` |

#### 恢复检查顺序

前提：只处理已确认归属的同一知识根/DB/id；保存原异常和当前状态，先确定失败阶段。

1. 先保存FileWriteError的name/cause、原id/sourceFile及文件错误日志，再读文件归属和主行。 — FileWriteError没有DivergenceError.details；entryId/operation/fileOperation来自对应日志。（观察来源：`src/service/knowledge/commitKnowledgeWrite.ts#commitKnowledgeWrite`；字段：error.name、error.cause、entryId、operation、fileOperation）
2. 读回目标主行、目标FK从表和相关referrer的关系/Markdown。 — referrer可先变化；它们不与目标删除组成一个跨文件事务。（观察来源：`src/service/knowledge/KnowledgeService.ts#KnowledgeService`；字段：id、sourceFile、relations.related）
3. 主行已无时检查audit warning与同步listener错误，另外核对消费方。 — 审计拒绝被warn；同步emit异常可让调用拒绝但不会补回已删除数据。（观察来源：`src/service/knowledge/KnowledgeService.ts#KnowledgeService`；字段：knowledge:deleted、entryId、Audit log failed (non-blocking)）

显式动作：先确认持久删除已经完成，再按实际消费方合同处置；当前样本只观察listener失败，不签消费者恢复。

重试身份：复用原id和原目标。只有目标主行仍存在时才能按同ID重试delete；不得新建替代实体或用sync代替删除。

完成断言：目标文件和主行均不存在；所列FK从表已清理，referrer关系经读回/同步后仍无旧引用；事件发出和消费者完成分别记录。

停止条件：主行已无时停止重复delete；未找到明确消费恢复入口则保留失败材料，交调用方判断。

```ts
this._eventBus.emit('knowledge:deleted', { entryId: id });
```

关联：[知识删除：文件、目标事务与后置效果分段](README.md#m-M10-06) · [删除失败后先确认主记录是否存在](README.md#graph-knowledge-delete-recovery) · 包入口 [@alembic/core/knowledge](../../data/public-api.json)

返回业务旅程：[删除失败后，还能直接重试吗？ · 独立观察兼容清理、审计和事件](../../journeys/j05.md#J05-03) · [删除失败后，还能直接重试吗？ · 读回状态后选择显式重试或停止](../../journeys/j05.md#J05-04)

相关运行证据

- [V06-D8 · 审计拒绝不阻断；同步事件报错发生在删除后，再delete得到NotFound。](../../evidence/README.md#case-V06-D8) — 边界观察；所列断言已核验

断言关系：**direct**。`alembic-core-architecture-atlas/probes/persistence-recovery.test.ts` · `deletion listener failure does not restore committed truth`

审计拒绝不阻断；同步事件报错发生在删除后，再delete得到NotFound。（observed-boundary）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect({ auditAttempts, listenerAttempts }).toEqual(
```

<a id="f-K3-SYNC-RESULT" class="stable-anchor"></a>


### K3-SYNC-RESULT · 维护端口resolve，但其unknown业务报告为failed/degraded

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | syncAll已设置vectorMaintenanceStatus=completed；nested report未被Core解释。 |
| Core自动做什么 | 原样返回维护report，不转译其业务status/errors为异常。 |
| 谁显式恢复 | 调用者读取真实报告并按端口协议处理；另外核对store。 |
| 必须停止的条件 | 不能把completed当向量健康、检索完整或公开可见。 |
| 源码定位 | `src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService` |

#### 恢复检查顺序

前提：端口正常resolve，且报告内容可读。

1. 同时读取vectorMaintenanceStatus和vectorMaintenanceReport。 — completed与nested failed可以同时出现；本case只证明返回合同。（观察来源：`src/service/knowledge/KnowledgeSyncService.ts#KnowledgeSyncService`；字段：vectorMaintenanceStatus、vectorMaintenanceReport）

显式动作：按注入端口的实际report合同判断下一步；没有可核验store结果时保留未知。

重试身份：保留本次报告与源/DB身份，不将它改写为新的恢复回执。

完成断言：业务成功需独立report与store断言，本合同case没有该证明。

停止条件：报告failed/degraded或含未知诊断时停止宣称维护健康。

```ts
report.vectorMaintenanceStatus = 'completed';
```

关联：[Markdown同步及后置向量维护](README.md#m-M10-04) · [同步返回后还要看哪份报告](README.md#graph-knowledge-sync-post-maintenance) · 包入口 [@alembic/core/knowledge](../../data/public-api.json)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 需要修复或手改同步时，显式扫描 Markdown](../../journeys/j01.md#J01-05)

相关运行证据

- [V07-S2 · completed只说明端口resolve；嵌套业务报告仍可failed。](../../evidence/README.md#case-V07-S2) — 边界观察；所列断言已核验

断言关系：**direct**。`alembic-core-architecture-atlas/probes/persistence-recovery.test.ts` · `sync completed can carry a failed maintenance business report`

completed只说明端口resolve；嵌套业务报告仍可failed。（observed-boundary）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(report.vectorMaintenanceStatus).toBe('completed');
```

<a id="f-F10-FILE-COLLISION" class="stable-anchor"></a>


### F10-FILE-COLLISION · 另一条知识占用了相同目录下的目标文件名

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 已存在文件的字节保持不变，第二个实体恢复原 sourceFile。 |
| Core自动做什么 | 文件写入器校验文件归属，返回 null。经协调器提交时转为 FileWriteError，不继续提交数据库。 |
| 谁显式恢复 | 先读已有文件的 ID，再核对分类、候选或正式目录和规范化后的触发词。为不同条目选取不同路径。 |
| 必须停止的条件 | 文件名一样不能证明可以覆盖。无法核实归属时停止写入。 |
| 源码定位 | `src/service/knowledge/KnowledgeFileWriter.ts#KnowledgeFileWriter` |

```ts
if (fs.existsSync(filePath) && !this.#isOwnedFile(filePath, entry.id, 'persist')) {
```

关联：[服务提交Hook与路由](README.md#m-M10-03) · [文件同名，能直接覆盖吗？](README.md#graph-markdown-identity) · 包入口 [@alembic/core/knowledge](../../data/public-api.json)

相关运行证据

- [V10-D · 同目录两条知识的触发词生成同一文件名时，第二个身份不能覆盖原文件。](../../evidence/README.md#case-V10-D) — 拒绝验证；所列断言已核验

断言关系：**indirect**。`alembic-core-architecture-atlas/probes/decision-paths.test.ts` · `rejects a second owner of the same markdown slug`

同目录两条知识的触发词生成同一文件名时，第二个身份不能覆盖原文件。（rejected）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(observed).toEqual({ refused: true, unchanged: true, sourceRestored: true });
```


<!-- atlas:generated:end -->
