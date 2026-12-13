---
topicId: "11"
title: 搜索与结果筛选
question: 向量命中了，结果里为什么没有它？
compare:
  - id: case-11-1
    title: 检索的哪一步出了问题？
    choices:
      - when: 只有一路召回失败
        result: 保留可用的一路
        why: 失败的一路按空结果处理，健康的一路仍要经过当前记录校验。
        edge: r3-retrieval-stop-and-degrade/Q3-E2
      - when: 数据库回读失败
        result: 不返回未核对的命中
        why: 读取失败会留下诊断。未经核对的原始候选不能当作有效知识返回。
        edge: r3-retrieval-stop-and-degrade/Q3-E4
      - when: 扩大窗口达到预算
        result: 停止继续召回
        why: 即使结果没有填满，也不能无限扩大查询。检查预算和终止原因。
        edge: r3-retrieval-stop-and-degrade/Q3-E6
  - id: case-11-2
    title: 两条知识在两路检索里刚好排反，谁在前面？
    choices:
      - when: 两路各占一半
        result: 分数相同，a 在 b 前
        why: 向量名次和关键词名次分别为 1、2 与 2、1。两条的总分都为 0.5/61 + 0.5/62，最终按 ID 比较。
        edge: rank-after-readback/RANK-08
      - when: 重复命中同一条知识
        result: 保留名次，不重复加分
        why: 同一路的多个片段归到同一个条目。合并前先剔除无效条目，再连续编号。
        edge: rank-after-readback/RANK-06
sourcePaths:
  - src/domain/recipe-context/RecipeContextContracts.ts
  - src/domain/recipe-context/RecipeContextMap.ts
  - src/domain/recipe-context/RecipeContextRefs.ts
  - src/domain/recipe-context/index.ts
  - src/domain/similarity/RecipeSimilarity.ts
  - src/repository/search/KnowledgeSearchProjection.ts
  - src/repository/search/SearchRepoAdapter.ts
  - src/repository/search/index.ts
  - src/repository/sourceref/RecipeSourceRefRepository.ts
  - src/service/knowledge/RecipeRetrieval.ts
  - src/service/recipe-context/RecipeContextService.ts
  - src/service/recipe-context/adapters/fromCore.ts
  - src/service/recipe-context/adapters/index.ts
  - src/service/recipe-context/adapters/knowledgeReadPort.ts
  - src/service/recipe-context/adapters/searchPort.ts
  - src/service/recipe-context/adapters/sourceRefPort.ts
  - src/service/recipe-context/adapters/vectorPort.ts
  - src/service/recipe-context/handlers/detail.ts
  - src/service/recipe-context/handlers/index.ts
  - src/service/recipe-context/handlers/list.ts
  - src/service/recipe-context/handlers/payload.ts
  - src/service/recipe-context/handlers/prime.ts
  - src/service/recipe-context/handlers/relations.ts
  - src/service/recipe-context/handlers/search.ts
  - src/service/recipe-context/handlers/shared.ts
  - src/service/recipe-context/handlers/sourceRefs.ts
  - src/service/recipe-context/index.ts
  - src/service/recipe-context/interface/contracts.ts
  - src/service/recipe-context/interface/diagnostics.ts
  - src/service/recipe-context/interface/dispatch.ts
  - src/service/recipe-context/interface/index.ts
  - src/service/recipe-context/interface/recipeContext.ts
  - src/service/recipe-context/interface/refs.ts
  - src/service/recipe-context/interface/request.ts
  - src/service/recipe-context/interface/response.ts
  - src/service/recipe-context/ports.ts
  - src/service/search/CoarseRanker.ts
  - src/service/search/FieldWeightedScorer.ts
  - src/service/search/HybridRetriever.ts
  - src/service/search/KnowledgeRetrieval.ts
  - src/service/search/MultiSignalRanker.ts
  - src/service/search/SearchDocumentProjection.ts
  - src/service/search/SearchEngine.ts
  - src/service/search/SearchTypes.ts
  - src/service/search/contextBoost.ts
  - src/service/search/index.ts
  - src/service/search/tokenizer.ts
  - src/shared/WeightedRrfAccumulator.ts
  - src/shared/recipeTokens.ts
  - src/shared/similarity.ts
testPaths:
  - alembic-core-architecture-atlas/probes/decision-paths.test.ts
  - test/KnowledgeRetrievalPolicy.test.ts
  - test/RecipeContextAdapters.test.ts
  - test/RecipeContextService.test.ts
  - test/RecipeRetrievalProduction.test.ts
  - test/support/knowledge-runtime.ts
consumerRefs:
  - repository: Alembic
    path: lib/injection/modules/KnowledgeRetrievalModule.ts
    excerpt: return new SearchEngine(ct.get('database'), {
    meaning: 真实宿主装配兼容SearchEngine；不把此绑定夸大为所有canonical policy都已经接通
risks:
  - R07：sourceRefs handler严格相等过滤丢弃仓储返回的行范围引用。
  - R08：knowledgeReadPortFromService的toListFilters丢moduleName并把多tags缩为首项。
  - budget达到不等于排名已充分稳定；fallback与筛除诊断必须随结果保留。
diagrams:
  - id: retrieval-live-truth
    title: 候选如何变成可用结果
    viewType: F1
    description: 先按身份去重，再读取当前条目并过滤。如果结果还不够，下一轮可以扩大范围，但不会越过预算。
    nodes:
      - id: policy
        label: 检索策略
        role: coordinator
        path: src/service/search/KnowledgeRetrieval.ts
        symbol: KnowledgeRetrievalPolicy
      - id: retriever
        label: 准备查询
        role: service
        path: src/service/search/KnowledgeRetrieval.ts
        symbol: HybridCandidateRetriever
      - id: lanes
        label: 关键词和向量候选
        role: port
      - id: projector
        label: 筛选候选
        role: service
        path: src/service/search/KnowledgeRetrieval.ts
        symbol: KnowledgeTruthProjector
      - id: truth
        label: 当前知识记录
        role: persistence
      - id: window
        label: 决定是否继续
        role: state
    edges:
      - id: RT-01
        from: policy
        to: retriever
        label: 建立会话
        kind: call
        source:
          path: src/service/search/KnowledgeRetrieval.ts
          symbol: KnowledgeRetrievalPolicy
          excerpt: const session = await this.#retriever.prepare(request);
        test:
          relation: direct
          path: test/KnowledgeRetrievalPolicy.test.ts
          caseTitle: returns sparse truth when the embedding provider is missing
          anchorSymbol: KnowledgeRetrievalPolicy
          assertedBehavior: embedding缺失保留稀疏truth并明确fallback原因
          assertionExcerpt: expect(result.diagnostics.fallbackReason).toBe('embed-provider-missing');
          scenarioKind: fallback
      - id: RT-02
        from: policy
        to: lanes
        label: 取一批候选
        kind: call
        source:
          path: src/service/search/KnowledgeRetrieval.ts
          symbol: KnowledgeRetrievalPolicy
          excerpt: finalBatch = await session.collect(window);
        test:
          relation: direct
          path: test/KnowledgeRetrievalPolicy.test.ts
          caseTitle: refills beyond an orphan-heavy first window until distinct live truth fills topK
          anchorSymbol: KnowledgeRetrievalPolicy
          assertedBehavior: 同case构造policy并调用retrieve，孤儿过滤后扩大候选窗口直到两个live Recipe入选
          assertionExcerpt: expect(result.diagnostics.filteredOrphanCount).toBe(32);
          scenarioKind: positive
      - id: RT-03
        from: policy
        to: projector
        label: 提供过滤条件
        kind: call
        source:
          path: src/service/search/KnowledgeRetrieval.ts
          symbol: KnowledgeRetrievalPolicy
          excerpt: finalProjection = await this.#projector.project({
        test:
          relation: direct
          path: test/KnowledgeRetrievalPolicy.test.ts
          caseTitle: applies authoritative metadata filters before deciding whether to refill
          anchorSymbol: KnowledgeRetrievalPolicy
          assertedBehavior: 调用retrieve携带language过滤，live truth过滤先于补窗决策
          assertionExcerpt: expect(result.diagnostics.filteredMetadataCount).toBe(32);
          scenarioKind: positive
      - id: RT-04
        from: projector
        to: truth
        label: 按条目编号回读
        kind: call
        source:
          path: src/service/search/KnowledgeRetrieval.ts
          symbol: KnowledgeTruthProjector
          excerpt: const rows = await this.#truth.findByIds(ids);
        test:
          relation: indirect
          path: test/KnowledgeRetrievalPolicy.test.ts
          caseTitle: refills beyond an orphan-heavy first window until distinct live truth fills topK
          anchorSymbol: KnowledgeRetrievalPolicy
          assertedBehavior: 经policy间接调用projector，孤儿不进入结果
          assertionExcerpt: expect(result.candidates.map((candidate) => candidate.recipeId)).toEqual([TARGET, 'live-b']);
          scenarioKind: positive
      - id: RT-05
        from: policy
        to: window
        label: 检查排名和预算
        kind: state
        source:
          path: src/service/search/KnowledgeRetrieval.ts
          symbol: KnowledgeRetrievalPolicy
          excerpt: if (rankingStable || exhausted || window >= knownBudget) {
        test:
          relation: direct
          path: test/KnowledgeRetrievalPolicy.test.ts
          caseTitle: refills beyond an orphan-heavy first window until distinct live truth fills topK
          anchorSymbol: KnowledgeRetrievalPolicy
          assertedBehavior: 同case构造policy并调用retrieve，孤儿过滤后扩大候选窗口直到两个live Recipe入选
          assertionExcerpt: expect(result.diagnostics.filteredOrphanCount).toBe(32);
          scenarioKind: positive
      - id: RT-06
        from: window
        to: policy
        label: 预算内扩大范围
        kind: state
        source:
          path: src/service/search/KnowledgeRetrieval.ts
          symbol: KnowledgeRetrievalPolicy
          excerpt: const nextWindow = Math.min(knownBudget, window * 2);
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: stops on the raw candidate budget even if no live item survives
          anchorSymbol: policy
          assertionExcerpt: |-
            expect(observed).toEqual({
                  windows: [4, 8, 10],
                  returned: 0,
                  orphans: 10,
                  limit: true,
                  rounds: 2,
                });
          assertedBehavior: 查询窗口为 4、8、10。没有当前记录可供返回，最后一轮报告 10 个孤立 ID。
          scenarioKind: observed-boundary
  - id: r3-retrieval-stop-and-degrade
    title: "有一路失败时还能回答吗？"
    description: "一路召回失败时仍可以使用另一路。当前记录无法核对时不交出原始命中，调用方取消则单独终止。"
    viewType: R0
    nodes:
      - id: request
        label: 检索请求
        role: entry
      - id: lanes
        label: dense/sparse收集
        role: service
      - id: healthy
        label: 健康lane候选
        role: state
      - id: truth
        label: live truth投影
        role: service
      - id: empty
        label: truth失败空集
        role: failure
      - id: cancel
        label: 取消抛错
        role: failure
      - id: bounded
        label: 预算终止+诊断
        role: state
    edges:
      - id: Q3-E1
        from: request
        to: lanes
        label: collect有界窗口
        kind: call
        source:
          path: src/service/search/KnowledgeRetrieval.ts
          symbol: KnowledgeRetrievalPolicy
          excerpt: finalBatch = await session.collect(window);
        test:
          relation: indirect
          path: test/KnowledgeRetrievalPolicy.test.ts
          caseTitle: reports the budget fallback when a full Top-K remains unstable
          anchorSymbol: policy
          assertedBehavior: 预算32时不再扩窗，仍返回2个候选并标预算终止
          assertionExcerpt: expect(windows).toEqual([32]);
          scenarioKind: budget
      - id: Q3-E2
        from: lanes
        to: healthy
        label: 失败lane为空，健康lane保留
        kind: data
        source:
          path: src/service/search/KnowledgeRetrieval.ts
          symbol: HybridCandidateRetriever
          excerpt: "const sparse = sparseResult.status === 'fulfilled' ? sparseResult.value : [];"
        test:
          relation: indirect
          path: test/KnowledgeRetrievalPolicy.test.ts
          caseTitle: retains the healthy lane when the %s port throws synchronously
          anchorSymbol: policy
          assertedBehavior: policy经retriever将同步lane抛错归一为局部失败，健康lane仍经truth返回
          assertionExcerpt: expect(result.candidates.map((candidate) =>
            candidate.recipeId)).toEqual(['live-recipe']);
          scenarioKind: negative
      - id: Q3-E3
        from: healthy
        to: truth
        label: policy投影后才输出
        kind: call
        source:
          path: src/service/search/KnowledgeRetrieval.ts
          symbol: KnowledgeRetrievalPolicy
          excerpt: finalProjection = await this.#projector.project({
        test:
          relation: indirect
          path: test/KnowledgeRetrievalPolicy.test.ts
          caseTitle: retains the healthy lane when the %s port throws synchronously
          anchorSymbol: policy
          assertedBehavior: policy经retriever将同步lane抛错归一为局部失败，健康lane仍经truth返回
          assertionExcerpt: expect(result.candidates.map((candidate) =>
            candidate.recipeId)).toEqual(['live-recipe']);
          scenarioKind: negative
      - id: Q3-E4
        from: truth
        to: empty
        label: 读取异常不暴露raw命中
        kind: recovery
        source:
          path: src/service/search/KnowledgeRetrieval.ts
          symbol: KnowledgeRetrievalPolicy
          excerpt: "fallbackReason: `knowledge-truth-failed:${readErrorMessage(error)}`,"
        test:
          relation: none
          reason: 无指定失败case，保留未覆盖。
      - id: Q3-E5
        from: lanes
        to: cancel
        label: 取消检查独立上抛
        kind: state
        source:
          path: src/service/search/KnowledgeRetrieval.ts
          symbol: HybridCandidateRetriever
          excerpt: request.signal?.throwIfAborted();
        test:
          relation: indirect
          path: test/KnowledgeRetrievalPolicy.test.ts
          caseTitle: propagates AbortSignal cancellation during candidate collection
          anchorSymbol: policy
          assertedBehavior: candidate收集时signal取消，拒绝原始reason而不返回正常候选
          assertionExcerpt: ).rejects.toBe('stop-refill');
          scenarioKind: negative
      - id: Q3-E6
        from: request
        to: bounded
        label: 预算达到停止扩窗
        kind: state
        source:
          path: src/service/search/KnowledgeRetrieval.ts
          symbol: KnowledgeRetrievalPolicy
          excerpt: if (rankingStable || exhausted || window >= knownBudget) {
        test:
          relation: indirect
          path: test/KnowledgeRetrievalPolicy.test.ts
          caseTitle: reports the budget fallback when a full Top-K remains unstable
          anchorSymbol: policy
          assertedBehavior: 预算32时不再扩窗，仍返回2个候选并标预算终止
          assertionExcerpt: expect(windows).toEqual([32]);
          scenarioKind: budget
  - id: rank-after-readback
    title: 为什么原始第一名会消失？
    description: 先聚合到知识条目，再按当前记录过滤。过滤后两条通道各自重新编号，最后合并贡献。原始相似度和最终分数回答不同问题。
    viewType: F1
    nodes:
      - id: rank-after-readback-n0
        label: 向量命中
        role: entry
      - id: rank-after-readback-n1
        label: 关键词命中
        role: entry
      - id: rank-after-readback-n2
        label: 按条目编号聚合
        role: coordinator
      - id: rank-after-readback-n3
        label: 读取当前记录
        role: store
      - id: rank-after-readback-n4
        label: 找不到记录
        role: failure
      - id: rank-after-readback-n5
        label: 已弃用或不符合筛选
        role: failure
      - id: rank-after-readback-n6
        label: 两路分别重新排名
        role: service
      - id: rank-after-readback-n7
        label: 按排名合并分数
        role: service
      - id: rank-after-readback-n8
        label: 总分相同时比较编号
        role: state
    edges:
      - id: RANK-01
        from: rank-after-readback-n0
        to: rank-after-readback-n2
        label: 同一条目保留最早名次
        kind: data
        source:
          path: src/service/search/KnowledgeRetrieval.ts
          symbol: KnowledgeTruthProjector
          excerpt: evidence.denseCount++;
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: reassigns ranks after duplicate regions, missing rows and deprecated entries
          anchorSymbol: projector
          assertionExcerpt: |-
            expect(observed).toEqual({
                  order: ['a', 'b'],
                  ranks: [
                    [1, 2],
                    [2, 1],
                  ],
                  orphan: 1,
                  retired: 1,
                  aggregated: 1,
                });
          assertedBehavior: 去掉孤立和弃用命中后重排名次。同分时按条目 ID 排序。
          scenarioKind: observed-boundary
      - id: RANK-02
        from: rank-after-readback-n1
        to: rank-after-readback-n2
        label: 重复命中不重复计分
        kind: data
        source:
          path: src/service/search/KnowledgeRetrieval.ts
          symbol: KnowledgeTruthProjector
          excerpt: evidence.sparseCount++;
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: reassigns ranks after duplicate regions, missing rows and deprecated entries
          anchorSymbol: projector
          assertionExcerpt: |-
            expect(observed).toEqual({
                  order: ['a', 'b'],
                  ranks: [
                    [1, 2],
                    [2, 1],
                  ],
                  orphan: 1,
                  retired: 1,
                  aggregated: 1,
                });
          assertedBehavior: 去掉孤立和弃用命中后重排名次。同分时按条目 ID 排序。
          scenarioKind: observed-boundary
      - id: RANK-03
        from: rank-after-readback-n2
        to: rank-after-readback-n3
        label: 每个编号只查一次
        kind: call
        source:
          path: src/service/search/KnowledgeRetrieval.ts
          symbol: KnowledgeTruthProjector
          excerpt: const rows = await this.#truth.findByIds(ids);
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: reassigns ranks after duplicate regions, missing rows and deprecated entries
          anchorSymbol: projector
          assertionExcerpt: |-
            expect(observed).toEqual({
                  order: ['a', 'b'],
                  ranks: [
                    [1, 2],
                    [2, 1],
                  ],
                  orphan: 1,
                  retired: 1,
                  aggregated: 1,
                });
          assertedBehavior: 去掉孤立和弃用命中后重排名次。同分时按条目 ID 排序。
          scenarioKind: observed-boundary
      - id: RANK-04
        from: rank-after-readback-n3
        to: rank-after-readback-n4
        label: 计作孤立命中
        kind: state
        source:
          path: src/service/search/KnowledgeRetrieval.ts
          symbol: KnowledgeTruthProjector
          excerpt: filteredOrphanCount++;
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: reassigns ranks after duplicate regions, missing rows and deprecated entries
          anchorSymbol: projector
          assertionExcerpt: |-
            expect(observed).toEqual({
                  order: ['a', 'b'],
                  ranks: [
                    [1, 2],
                    [2, 1],
                  ],
                  orphan: 1,
                  retired: 1,
                  aggregated: 1,
                });
          assertedBehavior: 去掉孤立和弃用命中后重排名次。同分时按条目 ID 排序。
          scenarioKind: observed-boundary
      - id: RANK-05
        from: rank-after-readback-n3
        to: rank-after-readback-n5
        label: 检查当前生命周期
        kind: state
        source:
          path: src/service/search/KnowledgeRetrieval.ts
          symbol: KnowledgeTruthProjector
          excerpt: if (String(recipe.lifecycle ?? recipe.status ?? '').toLowerCase() === 'deprecated') {
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: reassigns ranks after duplicate regions, missing rows and deprecated entries
          anchorSymbol: projector
          assertionExcerpt: |-
            expect(observed).toEqual({
                  order: ['a', 'b'],
                  ranks: [
                    [1, 2],
                    [2, 1],
                  ],
                  orphan: 1,
                  retired: 1,
                  aggregated: 1,
                });
          assertedBehavior: 去掉孤立和弃用命中后重排名次。同分时按条目 ID 排序。
          scenarioKind: observed-boundary
      - id: RANK-06
        from: rank-after-readback-n3
        to: rank-after-readback-n6
        label: 只给保留项编号
        kind: data
        source:
          path: src/service/search/KnowledgeRetrieval.ts
          symbol: assignAuthoritativeRanks
          excerpt: "[item.id, index + 1]"
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: reassigns ranks after duplicate regions, missing rows and deprecated entries
          anchorSymbol: projector
          assertionExcerpt: |-
            expect(observed).toEqual({
                  order: ['a', 'b'],
                  ranks: [
                    [1, 2],
                    [2, 1],
                  ],
                  orphan: 1,
                  retired: 1,
                  aggregated: 1,
                });
          assertedBehavior: 去掉孤立和弃用命中后重排名次。同分时按条目 ID 排序。
          scenarioKind: observed-boundary
      - id: RANK-07
        from: rank-after-readback-n6
        to: rank-after-readback-n7
        label: 相加两路贡献
        kind: data
        source:
          path: src/service/search/KnowledgeRetrieval.ts
          symbol: KnowledgeTruthProjector
          excerpt: const total = denseContribution + sparseContribution;
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: reassigns ranks after duplicate regions, missing rows and deprecated entries
          anchorSymbol: projector
          assertionExcerpt: |-
            expect(observed).toEqual({
                  order: ['a', 'b'],
                  ranks: [
                    [1, 2],
                    [2, 1],
                  ],
                  orphan: 1,
                  retired: 1,
                  aggregated: 1,
                });
          assertedBehavior: 去掉孤立和弃用命中后重排名次。同分时按条目 ID 排序。
          scenarioKind: observed-boundary
      - id: RANK-08
        from: rank-after-readback-n7
        to: rank-after-readback-n8
        label: 同分按编号破平局
        kind: state
        source:
          path: src/service/search/KnowledgeRetrieval.ts
          symbol: KnowledgeTruthProjector
          excerpt: left.recipeId.localeCompare(right.recipeId)
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: reassigns ranks after duplicate regions, missing rows and deprecated entries
          anchorSymbol: projector
          assertionExcerpt: |-
            expect(observed).toEqual({
                  order: ['a', 'b'],
                  ranks: [
                    [1, 2],
                    [2, 1],
                  ],
                  orphan: 1,
                  retired: 1,
                  aggregated: 1,
                });
          assertedBehavior: 去掉孤立和弃用命中后重排名次。同分时按条目 ID 排序。
          scenarioKind: observed-boundary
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
    dense:
      path: src/service/search/KnowledgeRetrieval.ts
      symbol: KnowledgeTruthProjector
      start: 279
      end: 287
      match: evidence.denseCount
    unique:
      path: src/service/search/KnowledgeRetrieval.ts
      symbol: KnowledgeTruthProjector
      start: 309
      end: 322
      match: evidenceByRecipe.keys
    lookup:
      path: src/service/search/KnowledgeRetrieval.ts
      symbol: KnowledgeTruthProjector
      start: 321
      end: 325
      match: findByIds
    lifecycle:
      path: src/service/search/KnowledgeRetrieval.ts
      symbol: KnowledgeTruthProjector
      start: 335
      end: 352
      match: filteredDeprecatedCount
    rerank:
      path: src/service/search/KnowledgeRetrieval.ts
      symbol: assignAuthoritativeRanks
      start: 415
      end: 423
      match: index + 1
    weights:
      path: src/service/search/KnowledgeRetrieval.ts
      symbol: KnowledgeTruthProjector
      start: 355
      end: 362
      match: denseContribution
    order:
      path: src/service/search/KnowledgeRetrieval.ts
      symbol: KnowledgeTruthProjector
      start: 383
      end: 393
      match: localeCompare
    limits:
      path: src/service/search/KnowledgeRetrieval.ts
      symbol: KnowledgeRetrievalPolicy
      start: 457
      end: 464
      match: candidateBudget
    collect:
      path: src/service/search/KnowledgeRetrieval.ts
      symbol: KnowledgeRetrievalPolicy
      start: 480
      end: 490
      match: session.collect
    badTruth:
      path: src/service/search/KnowledgeRetrieval.ts
      symbol: KnowledgeRetrievalPolicy
      start: 491
      end: 505
      match: knowledge-truth-failed
    expand:
      path: src/service/search/KnowledgeRetrieval.ts
      symbol: KnowledgeRetrievalPolicy
      start: 506
      end: 525
      match: nextWindow
    truncated:
      path: src/service/search/KnowledgeRetrieval.ts
      symbol: KnowledgeRetrievalPolicy
      start: 531
      end: 555
      match: candidateBudgetReached
    rankTest:
      path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
      symbol: reassigns ranks after duplicate regions, missing rows and deprecated entries
      start: 373
      end: 383
      match: toBeCloseTo
      relation: indirect
  groups:
    - id: rank
      label: 候选排名
      question: 只改变 a 的生命周期，b 会升到第几名？
      subject: 固定向量序列 orphan、retired、a、a、b 和关键词序列 b、a。保持 α = 0.5、k = 60，不加额外过滤。这里观察投影结果。
      axes:
        - a.lifecycle
      fields:
        - - live
          - 有效 ID
          - lifecycle
          - 尚未筛选
        - - pool
          - 聚合候选
          - recipeId
          - 尚未聚合
        - - rank
          - 向量 / 关键词
          - denseRank / sparseRank
          - 未编号
        - - score
          - 融合分
          - rrfContribution.total
          - 未计分
        - - order
          - 返回次序
          - candidates
          - 尚未排序
      contract: "@alembic/core/search · KnowledgeTruthProjector.project 先按 recipeId 聚合各路最早名次，再按当前记录过滤和重排。分数是 α/(k + 向量名次) + (1 − α)/(k +
        关键词名次)。缺失通道贡献零，同分按 recipeId.localeCompare。策略层最后才截取 Top K。"
      steps:
        RANK-01:
          edge: RANK-01
          actor: 投影器
          action: 读取向量
          rule: 按 recipeId 保留最早命中。
          result: a 在向量的第 3、4 位命中，仅保留第 3 位用于排名。
          changes:
            pool: 向量 5 项 · 4 个 ID
          source: dense
        RANK-02:
          edge: RANK-02
          actor: 投影器
          action: 合并关键词
          rule: 关键词按同一 ID 追加证据。
          result: b 的关键词原名次为 1，a 为 2。
          changes:
            pool: 两路合计 4 个 ID
          source: unique
        RANK-03:
          edge: RANK-03
          actor: 事实读取端口
          action: 批量回读
          rule: findByIds 一次读取唯一 ID 集合。
          result: orphan 无当前记录，其他三个 ID 有记录。
          changes: {}
          source: lookup
        keep:
          edge: RANK-05
          actor: 投影器
          action: 保留 a
          rule: 依次排除无记录、已弃用和不符合筛选条件的条目。这里 pending 未被额外过滤。
          result: 按该输入顺序，先排除 orphan，再排除 retired。
          changes:
            live: a、b
          source: lifecycle
        drop:
          edge: RANK-05
          actor: 投影器
          action: 排除 a
          rule: 只把 a 的当前状态改成 deprecated。
          result: orphan 缺记录，retired 和 a 均因弃用被排除。
          changes:
            live: 只有 b
          source: lifecycle
        RANK-06:
          edge: RANK-06
          actor: 投影器
          action: 重排有效项
          rule: 保留项在各自通道从 1 编号。
          result: 原始名次不直接代入融合公式。
          changes:
            rank: $rank
          source: rerank
        RANK-07:
          edge: RANK-07
          actor: 投影器
          action: 按名次融合
          rule: 分别计算两路贡献，重复片段不再额外加分。
          result: 各路分母使用筛选后的名次。
          changes:
            score: $score
          source: weights
        RANK-08:
          edge: RANK-08
          actor: 投影器
          action: 输出次序
          rule: 按总分降序，同分再按 ID 排序。
          result: 每个条目至多占一个位置。
          changes:
            order: $order
          source: order
      cases:
        - id: rank
          title: a 待审核
          inputs:
            - pending
          path:
            - RANK-01
            - RANK-02
            - RANK-03
            - keep
            - RANK-06
            - RANK-07
            - RANK-08
          final: a、b 同分，按 ID 排序后 a 在前。
          returned: a → b · 各 0.016261
          remains: 表中分数由页面复算。V12-A 核对两者名次、顺序以及 a 的总分，不代表所有宿主均允许待审核项。
          route: rank
          against: retired
          lifecycle: pending
          assertion: rankTest
        - id: retired
          title: a 已弃用
          inputs:
            - deprecated
          path:
            - RANK-01
            - RANK-02
            - RANK-03
            - drop
            - RANK-06
            - RANK-07
            - RANK-08
          final: a 退出，两路首位都变成 b。
          returned: b · 0.016393
          remains: 同一候选集只改变当前行状态。分数由阅读器按源码公式手算，未重跑实验。
          against: rank
          lifecycle: deprecated
          boundary: 仅手算。V12-A 的 a 为 pending，本情境没有对应实验结果。
      ranking:
        dense:
          - orphan
          - retired
          - a
          - a
          - b
        sparse:
          - b
          - a
        records:
          retired: deprecated
          a: pending
          b: active
        alpha: 0.5
        k: 60
    - id: window
      label: 检索预算
      question: 没有一条有效记录，扩窗会停在哪里？
      subject: 只查关键词，K = 1，初始下限为 1。每次取相同序列的前缀，索引总量未知，端口始终填满窗口。
      axes:
        - 原始候选预算
        - 事实端口
      fields:
        - - window
          - 候选窗口
          - candidateWindow
          - 未请求
        - - orphans
          - 孤立 ID
          - filteredOrphanCount
          - 未检查
        - - rounds
          - 扩窗次数
          - refillRounds
          - "0"
        - - flag
          - 预算耗尽
          - candidateBudgetReached
          - 未判断
        - - out
          - 结果
          - candidates
          - 未返回
      contract: "@alembic/core/search · KnowledgeRetrievalPolicy.retrieve 先按 min(预算, max(下限, 4 × K))
        设定窗口，逐轮收集并回读，检查排名是否稳定、通道是否耗尽或窗口是否到顶。扩窗取 min(预算, 2 × 窗口)，最后截取 K。"
      steps:
        Q3-E1:
          edge: Q3-E1
          actor: 检索策略
          action: 初始窗口
          rule: 4 × K = 4，低于或等于所选预算。
          result: 先取 item-0 至 item-3。
          changes:
            window: "4"
          source: limits
        miss:
          edge: RANK-04
          actor: 投影器
          action: 回读为空
          rule: 端口返回空行集。四个 ID 在库中都不存在。
          result: 全部排除，排名不稳定。
          changes:
            orphans: "4"
          source: lifecycle
        eight:
          edge: Q3-E6
          actor: 检索策略
          action: 扩至 8
          rule: 预算尚足，且没有稳定的首名。
          result: 从头收集 8 个 ID，再投影一遍。
          changes:
            window: "8"
            orphans: "8"
            rounds: "1"
          source: expand
        ten:
          edge: Q3-E6
          actor: 检索策略
          action: 扩至 10
          rule: 下一次翻倍会超过上限，截到 10。
          result: 最终窗口有 10 个孤立 ID，不将三轮相加。
          changes:
            window: "10"
            orphans: "10"
            rounds: "2"
          source: expand
        limit:
          edge: Q3-E6
          actor: 检索策略
          action: 预算停止
          rule: 达到预算，排名不稳定且通道尚未耗尽。
          result: 返回空数组及 candidate-budget-exhausted。
          changes:
            flag: "true"
            out: 0 条
          source: truncated
        Q3-E4:
          edge: Q3-E4
          actor: 检索策略
          action: 读取抛错
          rule: 回读发生异常。捕获后清空投影，并将通道标为已耗尽。
          result: 停止扩窗。孤立计数为重置后的零，不能推断原始命中都有效。
          changes:
            orphans: 0 · 重置值
            flag: "false"
            out: 0 条 · 降级
          source: badTruth
      cases:
        - id: budget
          title: 预算 10
          inputs:
            - "10"
            - 返回空集合
          path:
            - Q3-E1
            - miss
            - eight
            - ten
            - limit
          final: 第 3 轮停止，最终窗口里有 10 个孤立 ID。
          returned: 4 → 8 → 10 · 返回 0
          remains: 预算达到上限。先核对当前条目，单纯提高 K 不能恢复这些记录。
          route: budget
          against: short
          budget: 10
        - id: short
          title: 预算 4
          inputs:
            - "4"
            - 返回空集合
          path:
            - Q3-E1
            - miss
            - limit
          final: 首轮已到预算，不再请求第二个窗口。
          returned: 4 · 返回 0
          remains: 只有上限改变。源序列和回读结果保持不变。
          against: budget
          budget: 4
          boundary: 预算 4 为教学推演。V12-B 只观察了预算 10。
        - id: read-error
          title: 事实读取抛错
          inputs:
            - "10"
            - 抛出异常
          path:
            - Q3-E1
            - Q3-E4
          final: 首轮读取失败，不暴露原始命中。
          returned: knowledge-truth-failed
          remains: 读取异常和预算用尽会返回相同条数，但停止理由不同。取消信号也有独立检查。
          route: read-error
          against: budget
          budget: 10
readingLab:
  title: "搜索结果为什么没有这条约定？"
  record: "索引只给候选。接入知识检索端口时，投影器按 ID 重读当前条目，再筛选和排名。示例 a、b 来自独立夹具。"
  contract: "@alembic/core/search 接收查询条件和召回候选。KnowledgeTruthProjector 返回保留的条目及两路名次。宿主是否注入对应端口要查实际装配。"
  rows: [["向量通道","候选ID","denseRank"],["关键词通道","候选ID","sparseRank"],["最终结果","尚未投影","candidates 与 diagnostics"]]
  citations:
    budgetTest:
      path: "alembic-core-architecture-atlas/probes/decision-paths.test.ts"
      symbol: "stops on the raw candidate budget even if no live item survives"
      start: 411
      end: 417
      match: "windows: [4, 8, 10]"
      relation: "indirect"
  routes:
    - id: "rank"
      title: "去重与重排"
      answer: "a 与 b 的加权分相同，按条目 ID 排序，a 在前。"
      path: [["RANK-01","合并重复命中"],["RANK-03","按编号回读"],["RANK-05","过滤当前状态"],["RANK-06","重排有效名次"],["RANK-08","同分按ID排序"]]
      values: ["a 第 1，b 第 2","b 第 1，a 第 2","a、b 各保留一次"]
      stop: "向量命中 orphan、retired、a、a、b。孤立和弃用各去掉一个，两个 a 只贡献一次名次。"
      check: "按当前记录核对 a 为 pending、b 为 active。本次过滤允许 a 留下，其他检索策略可另有限制。"
      boundary: "V12-A 使用 α = 0.5、k = 60。断言核对过滤数量、名次、顺序和 a 的得分。"
      assertion: "RANK-08"
      run: "V12-A"
      compare: "RANK-08"
    - id: "budget"
      title: "预算耗尽"
      answer: "扩大窗口两次仍没有当前记录，最后返回 0 条。"
      path: [["Q3-E1","取候选窗口"],["RANK-04","排除孤立项"],["Q3-E6","达到上限停止"]]
      values: ["窗口 4 → 8 → 10","未补入有效项","0 条 · 预算已达"]
      stop: "最后窗口有 10 个孤立 ID。三个窗口覆盖同一批候选的前缀，不能相加成 22。"
      check: "检查原始候选预算、扩窗次数和回读缺失数。这里 K 为 1，初始下限为 1，预算为 10。"
      boundary: "V12-B 是独立夹具。默认初始下限为 32，默认预算为 256。"
      assertion: "budgetTest"
      run: "V12-B"
      compare: "Q3-E6"
    - id: "read-error"
      title: "回读异常"
      answer: "无法读取当前事实时，不把原始命中直接返回。"
      path: [["Q3-E1","取得候选"],["Q3-E3","请求投影"],["Q3-E4","读取失败"]]
      values: ["只保留候选语义","只保留候选语义","不能据此确认为命中"]
      stop: "召回阶段可能已完成，当前记录的读取未成功。"
      check: "先区分取消与一般读取错误。检查诊断和数据库后重新请求。"
      boundary: "仅源码。健康通道保留的断言不能证明回读故障后的结果。"
      compare: "Q3-E4"
dependencyGuide:
  title: 候选命中经过哪些核对才能展示？
  lead: 从 SearchEngine 的类型边读检索端口。另一组仓储与表定义维护来源引用。两组之间没有直接导入，来源引用也不能替代当前条目。
  authority: 接入 KnowledgeRetrieval 时，先按条目 ID 去重并回读当前记录，再依据生命周期筛选、合并名次。recipe_source_refs 保存来源关系，条目当前状态取自知识记录。
  failure: 一路召回失败时可保留健康通道。读回失败不能放行原始命中，取消要单独抛出。预算用尽即停止扩大候选窗口。
  proof: [retrieval-live-truth/RT-04, rank-after-readback/RANK-05, r3-retrieval-stop-and-degrade/Q3-E2, r3-retrieval-stop-and-degrade/Q3-E4, r3-retrieval-stop-and-degrade/Q3-E5]
  files:
    src/service/search/KnowledgeRetrieval.ts: [service, 回读并筛选候选, main]
    src/service/search/SearchEngine.ts: [entry, 接入检索端口, entry]
    src/repository/sourceref/RecipeSourceRefRepository.ts: [store, 读写来源引用, main]
    src/infrastructure/database/drizzle/index.ts: [store, 绑定表结构, main]
    src/infrastructure/database/drizzle/schema.ts: [domain, 定义存储表, main]
dependencySelection:
  - src/service/search/KnowledgeRetrieval.ts
  - src/service/recipe-context/handlers/search.ts
  - src/service/recipe-context/handlers/prime.ts
  - src/service/recipe-context/handlers/sourceRefs.ts
  - src/service/recipe-context/adapters/knowledgeReadPort.ts
  - src/service/search/SearchEngine.ts
  - src/service/knowledge/RecipeRetrieval.ts
  - src/repository/sourceref/RecipeSourceRefRepository.ts
  - src/infrastructure/database/drizzle/index.ts
  - src/infrastructure/database/drizzle/schema.ts
sourceFingerprint: b7e01909348c6fe84d47873a450801b5c1fb15b3bf6f5a8e2a1d520d7b6f8b71
contextFingerprint: 858d1e76b434bb273ec60e509e2f07a7f2d0d6f995da43d240611838bde1b5ae
moduleDetails:
  - name: 召回会话与embedding熔断
    entry:
      path: src/service/search/KnowledgeRetrieval.ts
      symbol: HybridCandidateRetriever
      excerpt: "queryVector = await this.#embedding.embedQuery(request.query, { signal: request.signal });"
    input: query/mode/filter/signal
    output: 可反复collect(window)的会话与fallback原因
    calls: embedQuery；reader.getStats；reader.searchVector；sparse
    sideEffects: 进程内连续失败计数与熔断截止时间；不写知识/向量
    limits: 可选inventory读取失败只失去预算hint；embedding不能恢复时仍允许sparse。
    id: M11-01
    aliases:
      - 召回会话与embedding熔断
    graphRefs:
      - vector-generation-visibility
      - retrieval-live-truth
    failureRefs:
      - Q3-EMBED
      - Q3-LANE
      - Q3-CANCEL
    apiRefs:
      - .
      - ./search
  - name: live truth投影与聚合
    entry:
      path: src/service/search/KnowledgeRetrieval.ts
      symbol: KnowledgeTruthProjector
      excerpt: const rows = await this.#truth.findByIds(ids);
    input: dense/sparse raw命中、metadata filter、RRF参数
    output: 按Recipe聚合且经当前实体筛选的candidates/diagnostics
    calls: resolveRecipeId；truth.findByIds；matchesFilter
    sideEffects: 只读；保留region证据与原lane分数
    limits: 不能把向量存在当知识仍active；truth读取失败交由policy fail-closed。
    id: M11-02
    aliases:
      - live-truth投影与聚合
    graphRefs:
      - retrieval-live-truth
      - rank-after-readback
    failureRefs: []
    apiRefs:
      - .
      - ./search
  - name: 有界Top-K策略
    entry:
      path: src/service/search/KnowledgeRetrieval.ts
      symbol: KnowledgeRetrievalPolicy
      excerpt: finalBatch = await session.collect(window);
    input: topK、candidateBudget、query、signal
    output: 有限候选与ranking/budget/exhausted/fallback诊断
    calls: retriever.prepare；session.collect；projector.project；hasStableTopKRanking
    sideEffects: 只在本次请求内扩窗
    limits: 候选数量足够不等于顺序稳定；预算耗尽可返回未充分稳定的结果，必须保留诊断。
    id: M11-03
    aliases:
      - 有界top-k策略
    graphRefs:
      - retrieval-live-truth
    failureRefs:
      - Q3-TRUTH
      - Q3-BUDGET
    apiRefs:
      - .
      - ./search
  - name: RecipeContext搜索投影
    entry:
      path: src/service/recipe-context/handlers/search.ts
      symbol: makeSearchHandler
      excerpt: "? await deps.retrieval.retrieve({ filter, mode, query, topK: limit })"
    input: RecipeContext query与过滤、limit
    output: 协议化候选、refs与metadata
    calls: retrieval.retrieve 或 legacy search.search
    sideEffects: 只读
    limits: legacy兼容与canonical binding区分；R07来源range过滤、R08list adapter字段丢失不由本策略解决。
    id: M11-04
    aliases:
      - recipecontext搜索投影
    graphRefs:
      - retrieval-live-truth
    failureRefs: []
    apiRefs: []
failureModes:
  - id: Q3-EMBED
    trigger: embedding连续失败或熔断未到期
    remainingState: sparse候选仍可用；dense本轮为空
    automaticAction: 计失败、达到阈值开启冷却；返回fallbackReason
    explicitRecovery: 冷却后下一次请求可尝试provider，宿主也可修provider后重试
    stopCondition: 请求不因embed故障全部失败；不得宣称dense成功
    source:
      path: src/service/search/KnowledgeRetrieval.ts
      symbol: HybridCandidateRetriever
      excerpt: fallbackReason = 'embed-circuit-open';
    test:
      relation: indirect
      path: test/KnowledgeRetrievalPolicy.test.ts
      caseTitle: opens the embedding circuit after repeated failures while preserving sparse truth
      anchorSymbol: policy
      assertedBehavior: 阈值2之后第三次不再调用embed，稀疏truth仍返回
      assertionExcerpt: expect(third.diagnostics.fallbackReason).toBe('embed-circuit-open');
      scenarioKind: fallback
    aliases:
      - q3-embed--embedding连续失败或熔断未到期
    moduleRefs:
      - M11-01
    graphRefs:
      - retrieval-live-truth
    apiRefs:
      - .
      - ./search
  - id: Q3-LANE
    trigger: dense或sparse端口同步/异步抛错
    remainingState: 健康lane保留，失败lane归为空并记exhaustion
    automaticAction: Promise.allSettled局部吸收失败并投影健康lane
    explicitRecovery: 宿主按fallbackReason修复失败port后再次查询
    stopCondition: 两个lane均无可用结果则候选耗尽；没有自动创建向量
    source:
      path: src/service/search/KnowledgeRetrieval.ts
      symbol: HybridCandidateRetriever
      excerpt: "const dense = denseResult.status === 'fulfilled' ? denseResult.value : [];"
    test:
      relation: indirect
      path: test/KnowledgeRetrievalPolicy.test.ts
      caseTitle: retains the healthy lane when the %s port throws synchronously
      anchorSymbol: policy
      assertedBehavior: policy经retriever将同步lane抛错归一为局部失败，健康lane仍经truth返回
      assertionExcerpt: expect(result.candidates.map((candidate) => candidate.recipeId)).toEqual(['live-recipe']);
      scenarioKind: negative
    aliases:
      - q3-lane--dense或sparse端口同步异步抛错
    moduleRefs:
      - M11-01
    graphRefs:
      - retrieval-live-truth
    apiRefs:
      - .
      - ./search
  - id: Q3-TRUTH
    trigger: truth.findByIds/projector抛错
    remainingState: 本轮raw命中不能确认live truth
    automaticAction: 清空最终候选、将两lane标exhausted并返回knowledge-truth-failed
    explicitRecovery: 修复知识读取端口后重新查询；不应将raw命中直接暴露给调用者
    stopCondition: 立即停止补窗；回传空集不等于知识库确实为空
    source:
      path: src/service/search/KnowledgeRetrieval.ts
      symbol: KnowledgeRetrievalPolicy
      excerpt: "fallbackReason: `knowledge-truth-failed:${readErrorMessage(error)}`,"
    test:
      relation: none
      reason: 本次未定位truth读取失败且确认raw候选不泄出的具体case；源码失败分支明确。
    aliases:
      - q3-truth--truthfindbyidsprojector抛错
    moduleRefs:
      - M11-03
    graphRefs:
      - retrieval-live-truth
    apiRefs:
      - .
      - ./search
  - id: Q3-CANCEL
    trigger: signal在prepare或collect/refill检查点已取消
    remainingState: 已发出的provider/read调用可能已发生；不新增持久写入
    automaticAction: throwIfAborted或normalizeAbortError传播取消
    explicitRecovery: 宿主只有新意图时创建新请求；不能在旧请求自动清除signal重试
    stopCondition: 取消停止请求，不归类普通lane降级
    source:
      path: src/service/search/KnowledgeRetrieval.ts
      symbol: HybridCandidateRetriever
      excerpt: request.signal?.throwIfAborted();
    test:
      relation: indirect
      path: test/KnowledgeRetrievalPolicy.test.ts
      caseTitle: propagates AbortSignal cancellation during candidate collection
      anchorSymbol: policy
      assertedBehavior: candidate收集时signal取消，拒绝原始reason而不返回正常候选
      assertionExcerpt: ).rejects.toBe('stop-refill');
      scenarioKind: negative
    aliases:
      - q3-cancel--signal在prepare或collectrefill检查点已取消
    moduleRefs:
      - M11-01
    graphRefs:
      - retrieval-live-truth
    apiRefs:
      - .
      - ./search
  - id: Q3-BUDGET
    trigger: 候选顺序未证明稳定但window达到预算
    remainingState: 已有live truth候选保留
    automaticAction: 停止扩窗并标candidate-budget-exhausted
    explicitRecovery: 宿主明确增加预算或缩窄query/filter后重查
    stopCondition: 窗口/预算停止是有限结果，不是完整穷尽保证
    source:
      path: src/service/search/KnowledgeRetrieval.ts
      symbol: KnowledgeRetrievalPolicy
      excerpt: "? { fallbackReason: 'candidate-budget-exhausted' }"
    test:
      relation: indirect
      path: test/KnowledgeRetrievalPolicy.test.ts
      caseTitle: reports the budget fallback when a full Top-K remains unstable
      anchorSymbol: policy
      assertedBehavior: 预算32时不再扩窗，仍返回2个候选并标预算终止
      assertionExcerpt: expect(windows).toEqual([32]);
      scenarioKind: budget
    aliases:
      - q3-budget--候选顺序未证明稳定但window达到预算
    moduleRefs:
      - M11-03
    graphRefs:
      - retrieval-live-truth
    apiRefs:
      - .
      - ./search
dependencyNotes:
  - from: src/service/search/SearchEngine.ts
    to: src/service/search/KnowledgeRetrieval.ts
    binding: KnowledgeRetrievalPort
    title: 为什么不能从这条边推断所有搜索都用同一套排名？
    text: 搜索引擎只导入端口和候选类型，实际检索策略取决于宿主注入和调用路径。下面的排名过程限定于 KnowledgeTruthProjector。
    edge: rank-after-readback/RANK-06
---

向量索引里可能还留着昨天的内容。条目今天已经删除、弃用或移出了查询范围时，检索不应该把它当作当前可用的知识返回。

关键词和向量都只能给出候选。检索端再按条目 ID 查当前记录，去掉不符合条件的条目。过滤会让结果变少，搜索可以在预算内再取一批。

<!-- atlas:decision -->

## 把一次搜索结果手算出来

下面使用 `KnowledgeTruthProjector` 的默认参数，向量权重 `α = 0.5`，排名常量 `k = 60`。向量返回“孤立、已弃用、a、a、b”，关键词返回“b、a”。按知识 ID 聚合后再按当前记录过滤。保留项在各自通道里从 1 重新编号。

| 条目 | 向量名次 | 关键词名次 | 合并得分 |
| --- | --- | --- | --- |
| a | 1 | 2 | `0.5 / 61 + 0.5 / 62` |
| b | 2 | 1 | `0.5 / 62 + 0.5 / 61` |

两项同分时按 `recipeId.localeCompare` 排序，本例 a 在前。重复片段仍可保留为证据，不会在同一通道多得一份排名分。没有命中的通道贡献为零。向量相似度保留在结果中，公式使用的是名次。[核对原始名次和断言](../../evidence/README.md#case-V12-A)

### 为什么已经拿到 K 个结果还要再查

提前停止要保证前 K 项的**成员和顺序**都稳定。算法从后向前计算尚有机会超过当前项的最高分。只有当前分数严格高于所有挑战者上界，才确认这一位稳定。相等时，尚未见到的 ID 仍可能改变次序。

默认初始窗口下限为 32，默认候选预算为 256。第一个窗口取 `max(初始下限, 4 × K)` 与有效预算的较小值。之后成倍扩大，每次受上限约束。实验特意把下限改成 1，要求 1 个结果，上限为 10，三轮分别请求 4、8、10 条。最后一个窗口全是孤立项，诊断报告 **10** 个孤立 ID 和 **2** 次扩窗。不能把三轮相加得到 22 个不同条目。[窗口实验](../../evidence/README.md#case-V12-B)

这些数字适用于上述投影器和策略。搜索引擎也能走其他公开路径，单看[类型导入](#e-dependencies-11--dep-11-3)无法确定实际执行的是哪种排名。

<!-- atlas:detail -->

## 两层查询入口

`@alembic/core/search`公开SearchEngine兼容入口和统一检索原语；`@alembic/core/recipe-context-capabilities`提供RecipeContext所需能力。没有`@alembic/core/recipe-context`包入口。SearchEngine仍支持keyword/weighted/semantic/auto、缓存、详情补齐与source drift降权；canonical检索结果跳过旧的粗排/多信号重排。RecipeContext的search和prime优先使用注入的KnowledgeRetrievalPort，否则分别使用旧search/vector端口；后者是兼容绑定，不证明所有宿主已经采用新组合。

## 候选不是真相

`HybridCandidateRetriever.prepare`区分query embedding和document embedding，embedding缺失、空向量、熔断或lane失败形成明确fallback。collect并行收集dense与sparse；一个lane失败不会让另一个lane失效，但取消继续传播。`KnowledgeTruthProjector.project`先把region命中折叠到Recipe身份，再经truth.findByIds读取当前实体，剔除孤儿、deprecated与不匹配元数据。每Recipe每lane只贡献一次RRF，原dense相似度和sparse分数作为证据保留，多个region不能靠重复数抬高排名。

`KnowledgeRetrievalPolicy.retrieve`控制Top-K、初始窗口和最大预算。它先过滤live truth，再判断Top-K的顺序上界是否稳定；否则逐轮扩窗，直到排名稳定、来源耗尽或预算达到。truth读取失败返回空候选与诊断，不能泄出未核验命中。结果同时给出候选、region证据和过滤/补窗/fallback诊断。prime投影候选的语义块与预算，不在普通读取时现场重建向量；同一候选模型使search与prime不会各自发明知识身份。

## 适配器限制与证据

真实Main的KnowledgeRetrievalModule装配SearchEngine、vector store、HybridRetriever和代际管理；这个样本证明兼容链仍有消费者，不等同canonical policy全接通。RecipeContext只读适配器通过KnowledgeService.get/list访问知识，不拥有创建、发布或生命周期写入。

R07仍存在：仓储裸文件查询能命中带行范围sourcePath，但handler又作字符串严格相等过滤，将其丢掉。R08仍存在：toListFilters未透传moduleName，tags只取第一项，查询含义和分页总数可能改变。既有policy过滤测试不覆盖这个真实adapter缺口，因此不能用它宣称RecipeContext所有过滤正确。这里继承产品测试源码断言，未新执行，也未修复上述问题。

## 视图与术语

本页手工图描述已核对的关系与关键分叉；F1 也承担所列调用范围的业务纵切（V0）阅读，不能推出未画出的宿主自动调度。F0 文件依赖精选由同页选择集和 TypeScript 导入图生成，不是运行时轨迹。S0/R0 只描述正文指定的 owner、状态和恢复前提。公开 API、全部文件及变更影响见阅读器的对应入口。

`source` 为代码来源，`direct` 为直接绑定调用及断言，`indirect` 为经 helper/fixture 或间接行为的断言，`none` 为明确未覆盖。正文中的“宿主”指真实外层装配，不属于 Core 内部运行时。

## 模块协作与恢复边界深化

召回故障需按三层判断。embedding失联、空向量或熔断是dense准备层的降级；dense/sparse端口失败由allSettled隔离，剩余lane仍须经过live truth；truth失败则停止可信候选投影并返回空集，而不能沿用raw候选。取消是独立终止路径，传播请求signal的reason，不是一次成功的稀疏回退。Policy以排序稳定性、来源耗尽和预算三个条件结束，budget fallback下有候选并不等于全局Top-K已稳定。RecipeContext与SearchEngine是消费面，是否连接canonical port由宿主决定；来源有界引用丢失R07和list的module/tags语义丢失R08继续作为已知限制，本轮不修复。

<!-- atlas:generated:start -->

<a id="case-11-1"></a>

## 情境对照 · 检索的哪一步出了问题？

| 条件 | 结果 | 如何理解 | 依据 |
| --- | --- | --- | --- |
| 只有一路召回失败 | 保留可用的一路 | 失败的一路按空结果处理，健康的一路仍要经过当前记录校验。 | [Q3-E2](#e-r3-retrieval-stop-and-degrade--Q3-E2) |
| 数据库回读失败 | 不返回未核对的命中 | 读取失败会留下诊断。未经核对的原始候选不能当作有效知识返回。 | [Q3-E4](#e-r3-retrieval-stop-and-degrade--Q3-E4) |
| 扩大窗口达到预算 | 停止继续召回 | 即使结果没有填满，也不能无限扩大查询。检查预算和终止原因。 | [Q3-E6](#e-r3-retrieval-stop-and-degrade--Q3-E6) |

<a id="case-11-2"></a>

## 情境对照 · 两条知识在两路检索里刚好排反，谁在前面？

| 条件 | 结果 | 如何理解 | 依据 |
| --- | --- | --- | --- |
| 两路各占一半 | 分数相同，a 在 b 前 | 向量名次和关键词名次分别为 1、2 与 2、1。两条的总分都为 0.5/61 + 0.5/62，最终按 ID 比较。 | [RANK-08](#e-rank-after-readback--RANK-08) |
| 重复命中同一条知识 | 保留名次，不重复加分 | 同一路的多个片段归到同一个条目。合并前先剔除无效条目，再连续编号。 | [RANK-06](#e-rank-after-readback--RANK-06) |

## 业务推演 · 只改变 a 的生命周期，b 会升到第几名？

固定向量序列 orphan、retired、a、a、b 和关键词序列 b、a。保持 α = 0.5、k = 60，不加额外过滤。这里观察投影结果。

@alembic/core/search · KnowledgeTruthProjector.project 先按 recipeId 聚合各路最早名次，再按当前记录过滤和重排。分数是 α/(k + 向量名次) + (1 − α)/(k + 关键词名次)。缺失通道贡献零，同分按 recipeId.localeCompare。策略层最后才截取 Top K。

| 情境 | 改变的输入 | 步骤与原图 | 结束时可确认 | 还需核对 |
| --- | --- | --- | --- | --- |
| a 待审核 | a.lifecycle · pending | [读取向量](#e-rank-after-readback--RANK-01) → [合并关键词](#e-rank-after-readback--RANK-02) → [批量回读](#e-rank-after-readback--RANK-03) → [保留 a](#e-rank-after-readback--RANK-05) → [重排有效项](#e-rank-after-readback--RANK-06) → [按名次融合](#e-rank-after-readback--RANK-07) → [输出次序](#e-rank-after-readback--RANK-08) | a、b 同分，按 ID 排序后 a 在前。 a → b · 各 0.016261 | 表中分数由页面复算。V12-A 核对两者名次、顺序以及 a 的总分，不代表所有宿主均允许待审核项。 |
| a 已弃用 | a.lifecycle · deprecated | [读取向量](#e-rank-after-readback--RANK-01) → [合并关键词](#e-rank-after-readback--RANK-02) → [批量回读](#e-rank-after-readback--RANK-03) → [排除 a](#e-rank-after-readback--RANK-05) → [重排有效项](#e-rank-after-readback--RANK-06) → [按名次融合](#e-rank-after-readback--RANK-07) → [输出次序](#e-rank-after-readback--RANK-08) | a 退出，两路首位都变成 b。 b · 0.016393 | 同一候选集只改变当前行状态。分数由阅读器按源码公式手算，未重跑实验。 |

## 业务推演 · 没有一条有效记录，扩窗会停在哪里？

只查关键词，K = 1，初始下限为 1。每次取相同序列的前缀，索引总量未知，端口始终填满窗口。

@alembic/core/search · KnowledgeRetrievalPolicy.retrieve 先按 min(预算, max(下限, 4 × K)) 设定窗口，逐轮收集并回读，检查排名是否稳定、通道是否耗尽或窗口是否到顶。扩窗取 min(预算, 2 × 窗口)，最后截取 K。

| 情境 | 改变的输入 | 步骤与原图 | 结束时可确认 | 还需核对 |
| --- | --- | --- | --- | --- |
| 预算 10 | 原始候选预算 · 10，事实端口 · 返回空集合 | [初始窗口](#e-r3-retrieval-stop-and-degrade--Q3-E1) → [回读为空](#e-rank-after-readback--RANK-04) → [扩至 8](#e-r3-retrieval-stop-and-degrade--Q3-E6) → [扩至 10](#e-r3-retrieval-stop-and-degrade--Q3-E6) → [预算停止](#e-r3-retrieval-stop-and-degrade--Q3-E6) | 第 3 轮停止，最终窗口里有 10 个孤立 ID。 4 → 8 → 10 · 返回 0 | 预算达到上限。先核对当前条目，单纯提高 K 不能恢复这些记录。 |
| 预算 4 | 原始候选预算 · 4，事实端口 · 返回空集合 | [初始窗口](#e-r3-retrieval-stop-and-degrade--Q3-E1) → [回读为空](#e-rank-after-readback--RANK-04) → [预算停止](#e-r3-retrieval-stop-and-degrade--Q3-E6) | 首轮已到预算，不再请求第二个窗口。 4 · 返回 0 | 只有上限改变。源序列和回读结果保持不变。 |
| 事实读取抛错 | 原始候选预算 · 10，事实端口 · 抛出异常 | [初始窗口](#e-r3-retrieval-stop-and-degrade--Q3-E1) → [读取抛错](#e-r3-retrieval-stop-and-degrade--Q3-E4) | 首轮读取失败，不暴露原始命中。 knowledge-truth-failed | 读取异常和预算用尽会返回相同条数，但停止理由不同。取消信号也有独立检查。 |

## 5 秒超时约定 · 搜索结果为什么没有这条约定？

索引只给候选。接入知识检索端口时，投影器按 ID 重读当前条目，再筛选和排名。示例 a、b 来自独立夹具。

@alembic/core/search 接收查询条件和召回候选。KnowledgeTruthProjector 返回保留的条目及两路名次。宿主是否注入对应端口要查实际装配。

### 去重与重排

a 与 b 的加权分相同，按条目 ID 排序，a 在前。

[合并重复命中](#e-rank-after-readback--RANK-01) → [按编号回读](#e-rank-after-readback--RANK-03) → [过滤当前状态](#e-rank-after-readback--RANK-05) → [重排有效名次](#e-rank-after-readback--RANK-06) → [同分按ID排序](#e-rank-after-readback--RANK-08)

| 核对对象 | 此前或输入 | 当前结果 | 回读位置 |
| --- | --- | --- | --- |
| 向量通道 | 候选ID | a 第 1，b 第 2 | denseRank |
| 关键词通道 | 候选ID | b 第 1，a 第 2 | sparseRank |
| 最终结果 | 尚未投影 | a、b 各保留一次 | candidates 与 diagnostics |

向量命中 orphan、retired、a、a、b。孤立和弃用各去掉一个，两个 a 只贡献一次名次。 按当前记录核对 a 为 pending、b 为 active。本次过滤允许 a 留下，其他检索策略可另有限制。

V12-A 使用 α = 0.5、k = 60。断言核对过滤数量、名次、顺序和 a 的得分。 [V12-A](../../evidence/README.md#case-V12-A)

### 预算耗尽

扩大窗口两次仍没有当前记录，最后返回 0 条。

[取候选窗口](#e-r3-retrieval-stop-and-degrade--Q3-E1) → [排除孤立项](#e-rank-after-readback--RANK-04) → [达到上限停止](#e-r3-retrieval-stop-and-degrade--Q3-E6)

| 核对对象 | 此前或输入 | 当前结果 | 回读位置 |
| --- | --- | --- | --- |
| 向量通道 | 候选ID | 窗口 4 → 8 → 10 | denseRank |
| 关键词通道 | 候选ID | 未补入有效项 | sparseRank |
| 最终结果 | 尚未投影 | 0 条 · 预算已达 | candidates 与 diagnostics |

最后窗口有 10 个孤立 ID。三个窗口覆盖同一批候选的前缀，不能相加成 22。 检查原始候选预算、扩窗次数和回读缺失数。这里 K 为 1，初始下限为 1，预算为 10。

V12-B 是独立夹具。默认初始下限为 32，默认预算为 256。 [V12-B](../../evidence/README.md#case-V12-B)

### 回读异常

无法读取当前事实时，不把原始命中直接返回。

[取得候选](#e-r3-retrieval-stop-and-degrade--Q3-E1) → [请求投影](#e-r3-retrieval-stop-and-degrade--Q3-E3) → [读取失败](#e-r3-retrieval-stop-and-degrade--Q3-E4)

| 核对对象 | 此前或输入 | 当前结果 | 回读位置 |
| --- | --- | --- | --- |
| 向量通道 | 候选ID | 只保留候选语义 | denseRank |
| 关键词通道 | 候选ID | 只保留候选语义 | sparseRank |
| 最终结果 | 尚未投影 | 不能据此确认为命中 | candidates 与 diagnostics |

召回阶段可能已完成，当前记录的读取未成功。 先区分取消与一般读取错误。检查诊断和数据库后重新请求。

仅源码。健康通道保留的断言不能证明回读故障后的结果。

## 功能单元与调用接缝

各单元按真实入口拆分职责；门面暴露、内部调用和宿主装配是不同关系。关联图提供相邻阅读上下文，故障产生位置以条目源码为准。

<a id="m-M11-01" class="stable-anchor"></a>
<a id="召回会话与embedding熔断" class="stable-anchor"></a>

### 召回会话与embedding熔断

入口：`src/service/search/KnowledgeRetrieval.ts#HybridCandidateRetriever`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | query/mode/filter/signal |
| 输出 | 可反复collect(window)的会话与fallback原因 |
| 后续调用 / 绑定 | embedQuery；reader.getStats；reader.searchVector；sparse |
| 状态与副作用 | 进程内连续失败计数与熔断截止时间；不写知识/向量 |
| 能力边界 | 可选inventory读取失败只失去预算hint；embedding不能恢复时仍允许sparse。 |

关联：[切换前检查什么](../12-vector-generations/README.md#graph-vector-generation-visibility) · [候选如何变成可用结果](README.md#graph-retrieval-live-truth) · [Q3-EMBED · embedding连续失败或熔断未到期](README.md#f-Q3-EMBED) · [Q3-LANE · dense或sparse端口同步/异步抛错](README.md#f-Q3-LANE) · [Q3-CANCEL · signal在prepare或collect/refill检查点已取消](README.md#f-Q3-CANCEL) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/search](../../data/public-api.json)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 需要 dense 检索时单独确认向量路由可见](../../journeys/j01.md#J01-07) · [一条约定怎样从候选变成搜索结果？ · 查询候选，再按 live truth 投影与预算收敛](../../journeys/j01.md#J01-08)

<a id="m-M11-02" class="stable-anchor"></a>
<a id="live-truth投影与聚合" class="stable-anchor"></a>

### live truth投影与聚合

入口：`src/service/search/KnowledgeRetrieval.ts#KnowledgeTruthProjector`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | dense/sparse raw命中、metadata filter、RRF参数 |
| 输出 | 按Recipe聚合且经当前实体筛选的candidates/diagnostics |
| 后续调用 / 绑定 | resolveRecipeId；truth.findByIds；matchesFilter |
| 状态与副作用 | 只读；保留region证据与原lane分数 |
| 能力边界 | 不能把向量存在当知识仍active；truth读取失败交由policy fail-closed。 |

关联：[候选如何变成可用结果](README.md#graph-retrieval-live-truth) · [为什么原始第一名会消失？](README.md#graph-rank-after-readback) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/search](../../data/public-api.json)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 查询候选，再按 live truth 投影与预算收敛](../../journeys/j01.md#J01-08)

相关运行证据

- [V12-A · 去掉孤立和弃用命中后重排名次。同分时按条目 ID 排序。](../../evidence/README.md#case-V12-A) — 边界观察；所列断言已核验

<a id="m-M11-03" class="stable-anchor"></a>
<a id="有界top-k策略" class="stable-anchor"></a>

### 有界Top-K策略

入口：`src/service/search/KnowledgeRetrieval.ts#KnowledgeRetrievalPolicy`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | topK、candidateBudget、query、signal |
| 输出 | 有限候选与ranking/budget/exhausted/fallback诊断 |
| 后续调用 / 绑定 | retriever.prepare；session.collect；projector.project；hasStableTopKRanking |
| 状态与副作用 | 只在本次请求内扩窗 |
| 能力边界 | 候选数量足够不等于顺序稳定；预算耗尽可返回未充分稳定的结果，必须保留诊断。 |

关联：[候选如何变成可用结果](README.md#graph-retrieval-live-truth) · [Q3-TRUTH · truth.findByIds/projector抛错](README.md#f-Q3-TRUTH) · [Q3-BUDGET · 候选顺序未证明稳定但window达到预算](README.md#f-Q3-BUDGET) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/search](../../data/public-api.json)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 查询候选，再按 live truth 投影与预算收敛](../../journeys/j01.md#J01-08)

相关运行证据

- [V12-B · 查询窗口为 4、8、10。没有当前记录可供返回，最后一轮报告 10 个孤立 ID。](../../evidence/README.md#case-V12-B) — 边界观察；所列断言已核验

<a id="m-M11-04" class="stable-anchor"></a>
<a id="recipecontext搜索投影" class="stable-anchor"></a>

### RecipeContext搜索投影

入口：`src/service/recipe-context/handlers/search.ts#makeSearchHandler`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | RecipeContext query与过滤、limit |
| 输出 | 协议化候选、refs与metadata |
| 后续调用 / 绑定 | retrieval.retrieve 或 legacy search.search |
| 状态与副作用 | 只读 |
| 能力边界 | legacy兼容与canonical binding区分；R07来源range过滤、R08list adapter字段丢失不由本策略解决。 |

关联：[候选如何变成可用结果](README.md#graph-retrieval-live-truth)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 查询候选，再按 live truth 投影与预算收敛](../../journeys/j01.md#J01-08)


## 生成的图与逐边依据

此区域由同页结构化图模型生成；请修改 frontmatter，再显式运行 `npm run inventory:write`，不要单独修改表格或 Mermaid。

<a id="graph-retrieval-live-truth"></a>

### 候选如何变成可用结果

图 ID：`retrieval-live-truth` · F1 · 先按身份去重，再读取当前条目并过滤。如果结果还不够，下一轮可以扩大范围，但不会越过预算。

```mermaid
flowchart TD
accTitle: 候选如何变成可用结果
accDescr: 先按身份去重，再读取当前条目并过滤。如果结果还不够，下一轮可以扩大范围，但不会越过预算。
n0["检索策略"]
n1["准备查询"]
n2["关键词和向量候选"]
n3["筛选候选"]
n4["当前知识记录"]
n5["决定是否继续"]
n0 e0@-->|"建立会话"| n1
n0 e1@-->|"取一批候选"| n2
n0 e2@-->|"提供过滤条件"| n3
n3 e3@-->|"按条目编号回读"| n4
n0 e4@-->|"检查排名和预算"| n5
n5 e5@-->|"预算内扩大范围"| n0
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
class n4 store
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-retrieval-live-truth--RT-01"></a>RT-01 | 建立会话 | `src/service/search/KnowledgeRetrieval.ts#KnowledgeRetrievalPolicy` | direct | returns sparse truth when the embedding provider is missing | [J01 · 查询候选，再按 live truth 投影与预算收敛](../../journeys/j01.md#J01-08) |
| <a id="e-retrieval-live-truth--RT-02"></a>RT-02 | 取一批候选 | `src/service/search/KnowledgeRetrieval.ts#KnowledgeRetrievalPolicy` | direct | refills beyond an orphan-heavy first window until distinct live truth fills topK | [J01 · 查询候选，再按 live truth 投影与预算收敛](../../journeys/j01.md#J01-08) |
| <a id="e-retrieval-live-truth--RT-03"></a>RT-03 | 提供过滤条件 | `src/service/search/KnowledgeRetrieval.ts#KnowledgeRetrievalPolicy` | direct | applies authoritative metadata filters before deciding whether to refill | [J01 · 查询候选，再按 live truth 投影与预算收敛](../../journeys/j01.md#J01-08) |
| <a id="e-retrieval-live-truth--RT-04"></a>RT-04 | 按条目编号回读 | `src/service/search/KnowledgeRetrieval.ts#KnowledgeTruthProjector` | indirect | refills beyond an orphan-heavy first window until distinct live truth fills topK | [J01 · 查询候选，再按 live truth 投影与预算收敛](../../journeys/j01.md#J01-08) |
| <a id="e-retrieval-live-truth--RT-05"></a>RT-05 | 检查排名和预算 | `src/service/search/KnowledgeRetrieval.ts#KnowledgeRetrievalPolicy` | direct | refills beyond an orphan-heavy first window until distinct live truth fills topK | [J01 · 查询候选，再按 live truth 投影与预算收敛](../../journeys/j01.md#J01-08) |
| <a id="e-retrieval-live-truth--RT-06"></a>RT-06 | 预算内扩大范围 | `src/service/search/KnowledgeRetrieval.ts#KnowledgeRetrievalPolicy` | indirect | stops on the raw candidate budget even if no live item survives | [J01 · 查询候选，再按 live truth 投影与预算收敛](../../journeys/j01.md#J01-08) |

<a id="graph-r3-retrieval-stop-and-degrade"></a>

### 有一路失败时还能回答吗？

图 ID：`r3-retrieval-stop-and-degrade` · R0 · 一路召回失败时仍可以使用另一路。当前记录无法核对时不交出原始命中，调用方取消则单独终止。

```mermaid
flowchart TD
accTitle: 有一路失败时还能回答吗？
accDescr: 一路召回失败时仍可以使用另一路。当前记录无法核对时不交出原始命中，调用方取消则单独终止。
n0["检索请求"]
n1["dense/sparse收集"]
n2["健康lane候选"]
n3["live truth投影"]
n4["truth失败空集"]
n5["取消抛错"]
n6["预算终止+诊断"]
n0 e0@-->|"collect有界窗口"| n1
n1 e1@-->|"失败lane为空，健康lane保留"| n2
n2 e2@-->|"policy投影后才输出"| n3
n3 e3@-->|"读取异常不暴露raw命中"| n4
n1 e4@-->|"取消检查独立上抛"| n5
n0 e5@-->|"预算达到停止扩窗"| n6
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
class n0 entry
class n4 error
class n5 error
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-r3-retrieval-stop-and-degrade--Q3-E1"></a>Q3-E1 | collect有界窗口 | `src/service/search/KnowledgeRetrieval.ts#KnowledgeRetrievalPolicy` | indirect | reports the budget fallback when a full Top-K remains unstable |  |
| <a id="e-r3-retrieval-stop-and-degrade--Q3-E2"></a>Q3-E2 | 失败lane为空，健康lane保留 | `src/service/search/KnowledgeRetrieval.ts#HybridCandidateRetriever` | indirect | retains the healthy lane when the %s port throws synchronously |  |
| <a id="e-r3-retrieval-stop-and-degrade--Q3-E3"></a>Q3-E3 | policy投影后才输出 | `src/service/search/KnowledgeRetrieval.ts#KnowledgeRetrievalPolicy` | indirect | retains the healthy lane when the %s port throws synchronously |  |
| <a id="e-r3-retrieval-stop-and-degrade--Q3-E4"></a>Q3-E4 | 读取异常不暴露raw命中 | `src/service/search/KnowledgeRetrieval.ts#KnowledgeRetrievalPolicy` | none | 无指定失败case，保留未覆盖。 |  |
| <a id="e-r3-retrieval-stop-and-degrade--Q3-E5"></a>Q3-E5 | 取消检查独立上抛 | `src/service/search/KnowledgeRetrieval.ts#HybridCandidateRetriever` | indirect | propagates AbortSignal cancellation during candidate collection |  |
| <a id="e-r3-retrieval-stop-and-degrade--Q3-E6"></a>Q3-E6 | 预算达到停止扩窗 | `src/service/search/KnowledgeRetrieval.ts#KnowledgeRetrievalPolicy` | indirect | reports the budget fallback when a full Top-K remains unstable |  |

<a id="graph-rank-after-readback"></a>

### 为什么原始第一名会消失？

图 ID：`rank-after-readback` · F1 · 先聚合到知识条目，再按当前记录过滤。过滤后两条通道各自重新编号，最后合并贡献。原始相似度和最终分数回答不同问题。

```mermaid
flowchart TD
accTitle: 为什么原始第一名会消失？
accDescr: 先聚合到知识条目，再按当前记录过滤。过滤后两条通道各自重新编号，最后合并贡献。原始相似度和最终分数回答不同问题。
n0["向量命中"]
n1["关键词命中"]
n2["按条目编号聚合"]
n3["读取当前记录"]
n4["找不到记录"]
n5["已弃用或不符合筛选"]
n6["两路分别重新排名"]
n7["按排名合并分数"]
n8["总分相同时比较编号"]
n0 e0@-->|"同一条目保留最早名次"| n2
n1 e1@-->|"重复命中不重复计分"| n2
n2 e2@-->|"每个编号只查一次"| n3
n3 e3@-->|"计作孤立命中"| n4
n3 e4@-->|"检查当前生命周期"| n5
n3 e5@-->|"只给保留项编号"| n6
n6 e6@-->|"相加两路贡献"| n7
n7 e7@-->|"同分按编号破平局"| n8
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
class n0 entry
class n1 entry
class n3 store
class n4 error
class n5 error
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-rank-after-readback--RANK-01"></a>RANK-01 | 同一条目保留最早名次 | `src/service/search/KnowledgeRetrieval.ts#KnowledgeTruthProjector` | indirect | reassigns ranks after duplicate regions, missing rows and deprecated entries |  |
| <a id="e-rank-after-readback--RANK-02"></a>RANK-02 | 重复命中不重复计分 | `src/service/search/KnowledgeRetrieval.ts#KnowledgeTruthProjector` | indirect | reassigns ranks after duplicate regions, missing rows and deprecated entries |  |
| <a id="e-rank-after-readback--RANK-03"></a>RANK-03 | 每个编号只查一次 | `src/service/search/KnowledgeRetrieval.ts#KnowledgeTruthProjector` | indirect | reassigns ranks after duplicate regions, missing rows and deprecated entries |  |
| <a id="e-rank-after-readback--RANK-04"></a>RANK-04 | 计作孤立命中 | `src/service/search/KnowledgeRetrieval.ts#KnowledgeTruthProjector` | indirect | reassigns ranks after duplicate regions, missing rows and deprecated entries |  |
| <a id="e-rank-after-readback--RANK-05"></a>RANK-05 | 检查当前生命周期 | `src/service/search/KnowledgeRetrieval.ts#KnowledgeTruthProjector` | indirect | reassigns ranks after duplicate regions, missing rows and deprecated entries |  |
| <a id="e-rank-after-readback--RANK-06"></a>RANK-06 | 只给保留项编号 | `src/service/search/KnowledgeRetrieval.ts#assignAuthoritativeRanks` | indirect | reassigns ranks after duplicate regions, missing rows and deprecated entries |  |
| <a id="e-rank-after-readback--RANK-07"></a>RANK-07 | 相加两路贡献 | `src/service/search/KnowledgeRetrieval.ts#KnowledgeTruthProjector` | indirect | reassigns ranks after duplicate regions, missing rows and deprecated entries |  |
| <a id="e-rank-after-readback--RANK-08"></a>RANK-08 | 同分按编号破平局 | `src/service/search/KnowledgeRetrieval.ts#KnowledgeTruthProjector` | indirect | reassigns ranks after duplicate regions, missing rows and deprecated entries |  |

<a id="graph-dependencies-11"></a>

### 文件依赖精选 · 静态关系

图 ID：`dependencies-11` · F0 · 显式选择集内的实际导入；类型边不代表运行调用，动态未知保留在全量索引。

**候选命中经过哪些核对才能展示？**

从 SearchEngine 的类型边读检索端口。另一组仓储与表定义维护来源引用。两组之间没有直接导入，来源引用也不能替代当前条目。

接入 KnowledgeRetrieval 时，先按条目 ID 去重并回读当前记录，再依据生命周期筛选、合并名次。recipe_source_refs 保存来源关系，条目当前状态取自知识记录。

一路召回失败时可保留健康通道。读回失败不能放行原始命中，取消要单独抛出。预算用尽即停止扩大候选窗口。

[RT-04](#e-retrieval-live-truth--RT-04) · [RANK-05](#e-rank-after-readback--RANK-05) · [Q3-E2](#e-r3-retrieval-stop-and-degrade--Q3-E2) · [Q3-E4](#e-r3-retrieval-stop-and-degrade--Q3-E4) · [Q3-E5](#e-r3-retrieval-stop-and-degrade--Q3-E5)

```mermaid
flowchart TD
accTitle: 文件依赖精选 · 静态关系
accDescr: 显式选择集内的实际导入；类型边不代表运行调用，动态未知保留在全量索引。
n0["search/KnowledgeRetrieval.ts"]
n1["search/SearchEngine.ts"]
n2["sourceref/RecipeSourceRefRepository.ts"]
n3["drizzle/index.ts"]
n4["drizzle/schema.ts"]
n3 e0@-->|"值导入"| n4
n2 e1@-->|"类型导入"| n3
n2 e2@-->|"值导入"| n4
n1 e3@-->|"类型导入"| n0
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
class n0 store
class n1 store
class n2 store
class n3 store
class n4 store
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-dependencies-11--dep-11-0"></a>dep-11-0 | 值导入 | `src/infrastructure/database/drizzle/index.ts:11 → src/infrastructure/database/drizzle/schema.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-11--dep-11-1"></a>dep-11-1 | 类型导入 | `src/repository/sourceref/RecipeSourceRefRepository.ts:11 → src/infrastructure/database/drizzle/index.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-11--dep-11-2"></a>dep-11-2 | 值导入 | `src/repository/sourceref/RecipeSourceRefRepository.ts:12 → src/infrastructure/database/drizzle/schema.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-11--dep-11-3"></a>dep-11-3 | 类型导入 | `src/service/search/SearchEngine.ts:24 → src/service/search/KnowledgeRetrieval.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |

### 导入与业务判断

**为什么不能从这条边推断所有搜索都用同一套排名？**　搜索引擎只导入端口和候选类型，实际检索策略取决于宿主注入和调用路径。下面的排名过程限定于 KnowledgeTruthProjector。 [导入位置](#e-dependencies-11--dep-11-3) · [业务分支](#e-rank-after-readback--RANK-06)

## 失败后的状态与恢复责任

先检查已落盘状态，再决定恢复。自动动作只描述代码已执行的分支；显式恢复不能据提示文字推断为自动调用。

<a id="f-Q3-EMBED" class="stable-anchor"></a>
<a id="q3-embed--embedding连续失败或熔断未到期" class="stable-anchor"></a>

### Q3-EMBED · embedding连续失败或熔断未到期

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | sparse候选仍可用；dense本轮为空 |
| Core自动做什么 | 计失败、达到阈值开启冷却；返回fallbackReason |
| 谁显式恢复 | 冷却后下一次请求可尝试provider，宿主也可修provider后重试 |
| 必须停止的条件 | 请求不因embed故障全部失败；不得宣称dense成功 |
| 源码定位 | `src/service/search/KnowledgeRetrieval.ts#HybridCandidateRetriever` |

```ts
fallbackReason = 'embed-circuit-open';
```

关联：[召回会话与embedding熔断](README.md#m-M11-01) · [候选如何变成可用结果](README.md#graph-retrieval-live-truth) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/search](../../data/public-api.json)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 查询候选，再按 live truth 投影与预算收敛](../../journeys/j01.md#J01-08)

断言关系：**indirect**。`test/KnowledgeRetrievalPolicy.test.ts` · `opens the embedding circuit after repeated failures while preserving sparse truth`

阈值2之后第三次不再调用embed，稀疏truth仍返回（fallback）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(third.diagnostics.fallbackReason).toBe('embed-circuit-open');
```

<a id="f-Q3-LANE" class="stable-anchor"></a>
<a id="q3-lane--dense或sparse端口同步异步抛错" class="stable-anchor"></a>

### Q3-LANE · dense或sparse端口同步/异步抛错

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 健康lane保留，失败lane归为空并记exhaustion |
| Core自动做什么 | Promise.allSettled局部吸收失败并投影健康lane |
| 谁显式恢复 | 宿主按fallbackReason修复失败port后再次查询 |
| 必须停止的条件 | 两个lane均无可用结果则候选耗尽；没有自动创建向量 |
| 源码定位 | `src/service/search/KnowledgeRetrieval.ts#HybridCandidateRetriever` |

```ts
const dense = denseResult.status === 'fulfilled' ? denseResult.value : [];
```

关联：[召回会话与embedding熔断](README.md#m-M11-01) · [候选如何变成可用结果](README.md#graph-retrieval-live-truth) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/search](../../data/public-api.json)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 查询候选，再按 live truth 投影与预算收敛](../../journeys/j01.md#J01-08)

断言关系：**indirect**。`test/KnowledgeRetrievalPolicy.test.ts` · `retains the healthy lane when the %s port throws synchronously`

policy经retriever将同步lane抛错归一为局部失败，健康lane仍经truth返回（negative）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(result.candidates.map((candidate) => candidate.recipeId)).toEqual(['live-recipe']);
```

<a id="f-Q3-TRUTH" class="stable-anchor"></a>
<a id="q3-truth--truthfindbyidsprojector抛错" class="stable-anchor"></a>

### Q3-TRUTH · truth.findByIds/projector抛错

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 本轮raw命中不能确认live truth |
| Core自动做什么 | 清空最终候选、将两lane标exhausted并返回knowledge-truth-failed |
| 谁显式恢复 | 修复知识读取端口后重新查询；不应将raw命中直接暴露给调用者 |
| 必须停止的条件 | 立即停止补窗；回传空集不等于知识库确实为空 |
| 源码定位 | `src/service/search/KnowledgeRetrieval.ts#KnowledgeRetrievalPolicy` |

```ts
fallbackReason: `knowledge-truth-failed:${readErrorMessage(error)}`,
```

关联：[有界Top-K策略](README.md#m-M11-03) · [候选如何变成可用结果](README.md#graph-retrieval-live-truth) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/search](../../data/public-api.json)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 查询候选，再按 live truth 投影与预算收敛](../../journeys/j01.md#J01-08)

断言关系：**none**。本次未定位truth读取失败且确认raw候选不泄出的具体case；源码失败分支明确。

<a id="f-Q3-CANCEL" class="stable-anchor"></a>
<a id="q3-cancel--signal在prepare或collectrefill检查点已取消" class="stable-anchor"></a>

### Q3-CANCEL · signal在prepare或collect/refill检查点已取消

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 已发出的provider/read调用可能已发生；不新增持久写入 |
| Core自动做什么 | throwIfAborted或normalizeAbortError传播取消 |
| 谁显式恢复 | 宿主只有新意图时创建新请求；不能在旧请求自动清除signal重试 |
| 必须停止的条件 | 取消停止请求，不归类普通lane降级 |
| 源码定位 | `src/service/search/KnowledgeRetrieval.ts#HybridCandidateRetriever` |

```ts
request.signal?.throwIfAborted();
```

关联：[召回会话与embedding熔断](README.md#m-M11-01) · [候选如何变成可用结果](README.md#graph-retrieval-live-truth) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/search](../../data/public-api.json)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 查询候选，再按 live truth 投影与预算收敛](../../journeys/j01.md#J01-08)

断言关系：**indirect**。`test/KnowledgeRetrievalPolicy.test.ts` · `propagates AbortSignal cancellation during candidate collection`

candidate收集时signal取消，拒绝原始reason而不返回正常候选（negative）。这里只定位断言；实际运行范围见独立运行证据。

```ts
).rejects.toBe('stop-refill');
```

<a id="f-Q3-BUDGET" class="stable-anchor"></a>
<a id="q3-budget--候选顺序未证明稳定但window达到预算" class="stable-anchor"></a>

### Q3-BUDGET · 候选顺序未证明稳定但window达到预算

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 已有live truth候选保留 |
| Core自动做什么 | 停止扩窗并标candidate-budget-exhausted |
| 谁显式恢复 | 宿主明确增加预算或缩窄query/filter后重查 |
| 必须停止的条件 | 窗口/预算停止是有限结果，不是完整穷尽保证 |
| 源码定位 | `src/service/search/KnowledgeRetrieval.ts#KnowledgeRetrievalPolicy` |

```ts
? { fallbackReason: 'candidate-budget-exhausted' }
```

关联：[有界Top-K策略](README.md#m-M11-03) · [候选如何变成可用结果](README.md#graph-retrieval-live-truth) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/search](../../data/public-api.json)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 查询候选，再按 live truth 投影与预算收敛](../../journeys/j01.md#J01-08)

相关运行证据

- [V12-B · 查询窗口为 4、8、10。没有当前记录可供返回，最后一轮报告 10 个孤立 ID。](../../evidence/README.md#case-V12-B) — 边界观察；所列断言已核验

断言关系：**indirect**。`test/KnowledgeRetrievalPolicy.test.ts` · `reports the budget fallback when a full Top-K remains unstable`

预算32时不再扩窗，仍返回2个候选并标预算终止（budget）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(windows).toEqual([32]);
```


<!-- atlas:generated:end -->
