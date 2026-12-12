---
topicId: "12"
title: 向量索引与切换
question: 重建索引时会搜到半成品吗？
compare:
  - id: case-12-1
    title: 新一代向量现在可见吗？
    choices:
      - when: 只完成了写入
        result: 还需核实实际存储
        why: 同步调用完成后要检查存储内容，不能只看 completed 字段。
        edge: vector-generation-visibility/VG-04
      - when: 验证通过并切换成功
        result: 读者可以使用新一代
        why: 激活时比较之前的代际身份，让并发任务无法用过时的预期覆盖新入口。
        edge: vector-generation-visibility/VG-06
      - when: 构建失败
        result: 重新读取当前可见代际
        why: 失败后以路由器实际返回的 active 为准。并发切换可能已经发生。
        edge: vector-generation-visibility/VG-08
sourcePaths:
  - src/infrastructure/vector/ASTChunker.ts
  - src/infrastructure/vector/AsyncPersistence.ts
  - src/infrastructure/vector/BatchEmbedder.ts
  - src/infrastructure/vector/BinaryPersistence.ts
  - src/infrastructure/vector/Chunker.ts
  - src/infrastructure/vector/EmbeddingPort.ts
  - src/infrastructure/vector/HnswIndex.ts
  - src/infrastructure/vector/HnswVectorAdapter.ts
  - src/infrastructure/vector/IndexingPipeline.ts
  - src/infrastructure/vector/JsonVectorAdapter.ts
  - src/infrastructure/vector/OllamaEmbedProvider.ts
  - src/infrastructure/vector/ScalarQuantizer.ts
  - src/infrastructure/vector/TextChunkRanges.ts
  - src/infrastructure/vector/VectorMetadataFilter.ts
  - src/infrastructure/vector/VectorMigration.ts
  - src/infrastructure/vector/VectorStore.ts
  - src/infrastructure/vector/index.ts
  - src/service/vector/EmbedProviderSelector.ts
  - src/service/vector/EmbeddingPort.ts
  - src/service/vector/EnrichmentTypes.ts
  - src/service/vector/RecipeRegionVectorIndex.ts
  - src/service/vector/RecipeVectorGeneration.ts
  - src/service/vector/SyncCoordinator.ts
  - src/service/vector/VectorAvailability.ts
  - src/service/vector/VectorIndexPorts.ts
  - src/service/vector/VectorService.ts
  - src/service/vector/index.ts
  - src/vector.ts
testPaths:
  - test/RecipeVectorGeneration.test.ts
  - test/VectorPersistence.test.ts
  - test/VectorPipeline.test.ts
consumerRefs:
  - repository: Alembic
    path: lib/injection/modules/KnowledgeRetrievalModule.ts
    excerpt: return new RecipeVectorGenerationManager(storage, storage);
    meaning: 宿主用storage实现factory与router，并另有GenerationRoutingVectorStore接入读路由
risks:
  - 内存factory/router测试证明Core控制流，不覆盖宿主磁盘rename、进程崩溃或真实模型服务。
  - 子集刷新和全量authoritative corpus删除权限不同；不得凭一次局部扫描推断全库孤儿。
  - 显式flush与兼容destroy/旧JSON后端的错误传播承诺不同。
diagrams:
  - id: vector-generation-visibility
    title: "切换前检查什么"
    viewType: S0
    description: "同步完成后检查实际向量存储。激活时再比较旧代际身份，避免较慢的任务覆盖已经切换的新入口。"
    nodes:
      - id: manager
        label: "重建向量索引"
        role: coordinator
        path: src/service/vector/RecipeVectorGeneration.ts
        symbol: RecipeVectorGenerationManager
      - id: old
        label: "当前可见版本"
        role: state
      - id: shadow
        label: "独立构建空间"
        role: persistence
      - id: sync
        label: "同步全部知识片段"
        role: service
        path: src/service/vector/RecipeRegionVectorIndex.ts
        symbol: syncRecipeSemanticRegionVectors
      - id: inspect
        label: "检查真实存储"
        role: service
        path: src/service/vector/RecipeVectorGeneration.ts
        symbol: inspectRecipeVectorGeneration
      - id: ready
        label: "新版本就绪"
        role: state
      - id: active
        label: "切换读取入口"
        role: state
      - id: failed
        label: "标记失败并清理"
        role: failure
    edges:
      - id: VG-01
        from: manager
        to: old
        label: "先读原版本"
        kind: call
        source:
          path: src/service/vector/RecipeVectorGeneration.ts
          symbol: RecipeVectorGenerationManager
          excerpt: const previous = await this.#router.readActive();
        test:
          relation: direct
          path: test/RecipeVectorGeneration.test.ts
          caseTitle: activates only a fully verified shadow generation and can atomically roll back
          anchorSymbol: RecipeVectorGenerationManager
          assertedBehavior: 真实manager配内存store/router，buildAndActivate核对ready/inspection后切换active并可回滚
          assertionExcerpt: |-
            expect(runtime.manifestWrites.map((manifest) => manifest.status)).toEqual([
                  'building',
                  'ready',
                ]);
          scenarioKind: positive
      - id: VG-02
        from: manager
        to: shadow
        label: "开始构建"
        kind: call
        source:
          path: src/service/vector/RecipeVectorGeneration.ts
          symbol: RecipeVectorGenerationManager
          excerpt: const shadow = await this.#factory.createShadow(generationId);
        test:
          relation: direct
          path: test/RecipeVectorGeneration.test.ts
          caseTitle: activates only a fully verified shadow generation and can atomically roll back
          anchorSymbol: RecipeVectorGenerationManager
          assertedBehavior: 真实manager配内存store/router，buildAndActivate核对ready/inspection后切换active并可回滚
          assertionExcerpt: |-
            expect(runtime.manifestWrites.map((manifest) => manifest.status)).toEqual([
                  'building',
                  'ready',
                ]);
          scenarioKind: positive
      - id: VG-03
        from: shadow
        to: sync
        label: "写入新版本"
        kind: call
        source:
          path: src/service/vector/RecipeVectorGeneration.ts
          symbol: RecipeVectorGenerationManager
          excerpt: const sync = await syncRecipeSemanticRegionVectors(shadow, embedProvider, entries, {
        test:
          relation: direct
          path: test/RecipeVectorGeneration.test.ts
          caseTitle: activates only a fully verified shadow generation and can atomically roll back
          anchorSymbol: RecipeVectorGenerationManager
          assertedBehavior: 真实manager配内存store/router，buildAndActivate核对ready/inspection后切换active并可回滚
          assertionExcerpt: |-
            expect(runtime.manifestWrites.map((manifest) => manifest.status)).toEqual([
                  'building',
                  'ready',
                ]);
          scenarioKind: positive
      - id: VG-04
        from: sync
        to: inspect
        label: "同步返回"
        kind: call
        source:
          path: src/service/vector/RecipeVectorGeneration.ts
          symbol: RecipeVectorGenerationManager
          excerpt: inspection = await inspectRecipeVectorGeneration(shadow, entries, {
        test:
          relation: direct
          path: test/RecipeVectorGeneration.test.ts
          caseTitle: activates only a fully verified shadow generation and can atomically roll back
          anchorSymbol: RecipeVectorGenerationManager
          assertedBehavior: 真实manager配内存store/router，buildAndActivate核对ready/inspection后切换active并可回滚
          assertionExcerpt: |-
            expect(runtime.manifestWrites.map((manifest) => manifest.status)).toEqual([
                  'building',
                  'ready',
                ]);
          scenarioKind: positive
      - id: VG-05
        from: inspect
        to: ready
        label: "核实通过"
        kind: state
        source:
          path: src/service/vector/RecipeVectorGeneration.ts
          symbol: RecipeVectorGenerationManager
          excerpt: "manifest = { ...manifest, status: 'ready' };"
        test:
          relation: direct
          path: test/RecipeVectorGeneration.test.ts
          caseTitle: activates only a fully verified shadow generation and can atomically roll back
          anchorSymbol: RecipeVectorGenerationManager
          assertedBehavior: 真实manager配内存store/router，buildAndActivate核对ready/inspection后切换active并可回滚
          assertionExcerpt: |-
            expect(runtime.manifestWrites.map((manifest) => manifest.status)).toEqual([
                  'building',
                  'ready',
                ]);
          scenarioKind: positive
      - id: VG-06
        from: ready
        to: active
        label: "比对旧版本再切换"
        kind: call
        source:
          path: src/service/vector/RecipeVectorGeneration.ts
          symbol: RecipeVectorGenerationManager
          excerpt: const activated = await this.#router.activate(next, previous?.generationId ?? null);
        test:
          relation: direct
          path: test/RecipeVectorGeneration.test.ts
          caseTitle: activates only a fully verified shadow generation and can atomically roll back
          anchorSymbol: RecipeVectorGenerationManager
          assertedBehavior: 真实manager配内存store/router，buildAndActivate核对ready/inspection后切换active并可回滚
          assertionExcerpt: |-
            expect(runtime.manifestWrites.map((manifest) => manifest.status)).toEqual([
                  'building',
                  'ready',
                ]);
          scenarioKind: positive
      - id: VG-07
        from: manager
        to: failed
        label: "构建异常"
        kind: recovery
        source:
          path: src/service/vector/RecipeVectorGeneration.ts
          symbol: RecipeVectorGenerationManager
          excerpt: "manifest = { ...manifest, status: 'failed' };"
        test:
          relation: direct
          path: test/RecipeVectorGeneration.test.ts
          caseTitle: leaves the old generation queryable when shadow embedding fails
          anchorSymbol: RecipeVectorGenerationManager
          assertedBehavior: 故障provider使shadow失败并清理，新失败代际不替换旧active
          assertionExcerpt: "expect(result.active).toEqual({ generationId: 'old-generation', manifestHash: 'old-manifest' });"
          scenarioKind: negative
      - id: VG-08
        from: failed
        to: old
        label: "重读当前版本"
        kind: state
        source:
          path: src/service/vector/RecipeVectorGeneration.ts
          symbol: RecipeVectorGenerationManager
          excerpt: "active: await this.#router.readActive(),"
        test:
          relation: direct
          path: test/RecipeVectorGeneration.test.ts
          caseTitle: leaves the old generation queryable when shadow embedding fails
          anchorSymbol: RecipeVectorGenerationManager
          assertedBehavior: 故障provider使shadow失败并清理，新失败代际不替换旧active
          assertionExcerpt: "expect(result.active).toEqual({ generationId: 'old-generation', manifestHash: 'old-manifest' });"
          scenarioKind: negative
  - id: r3-file-index-and-wal
    title: "中途崩溃后从哪里继续"
    description: "文件分块后批量写入，变更另有日志。持久化成功且没有新待写内容时才清理日志，失败的批次回到队首。"
    viewType: R0
    nodes:
      - id: pipeline
        label: IndexingPipeline
        role: service
      - id: chunk
        label: 分块+embedding
        role: service
      - id: store
        label: VectorStore/HNSW
        role: persistence
      - id: wal
        label: WAL与pending批次
        role: persistence
      - id: replay
        label: 有效日志重放到内存
        role: state
      - id: snapshot
        label: onPersist完整快照
        role: effect
      - id: confirm
        label: 清理已确认WAL
        role: state
      - id: retain
        label: 失败保留/安排重试
        role: failure
    edges:
      - id: V3-E1
        from: pipeline
        to: chunk
        label: 按源码与配置分块
        kind: call
        source:
          path: src/infrastructure/vector/IndexingPipeline.ts
          symbol: IndexingPipeline
          excerpt: const chunks = chunk(
        test:
          relation: none
          reason: 图为源码链，AST fallback另有专门断言。
      - id: V3-E2
        from: pipeline
        to: store
        label: 非dryRun批量写入
        kind: call
        source:
          path: src/infrastructure/vector/IndexingPipeline.ts
          symbol: IndexingPipeline
          excerpt: await this.#vectorStore.batchUpsert(batch);
        test:
          relation: indirect
          path: test/VectorPipeline.test.ts
          caseTitle: retains owned chunks when a scan or source read fails instead of inferring deletion
          anchorSymbol: pipeline
          assertedBehavior: 真实临时文件与JsonVectorAdapter，加受控read故障；不完整扫描留旧chunk，修复后才删
          assertionExcerpt: expect(await store.getById(ownedId)).not.toBeNull();
          scenarioKind: recovery
      - id: V3-E3
        from: store
        to: wal
        label: adapter变更后追加日志
        kind: call
        source:
          path: src/infrastructure/vector/HnswVectorAdapter.ts
          symbol: HnswVectorAdapter
          excerpt: this.#wal.appendWal({
        test:
          relation: indirect
          path: test/VectorPersistence.test.ts
          caseTitle: rejects flush and retains WAL when the HNSW snapshot cannot be written
          anchorSymbol: store
          assertedBehavior: 真实HNSW临时目录以EISDIR阻止snapshot，显式flush拒绝并保留WAL，移除故障后重开可读
          assertionExcerpt: "await expect(store.flush()).rejects.toMatchObject({ code: 'EISDIR' });"
          scenarioKind: recovery
      - id: V3-E4
        from: wal
        to: replay
        label: CRC有效后调用onReplay
        kind: call
        source:
          path: src/infrastructure/vector/AsyncPersistence.ts
          symbol: AsyncPersistence
          excerpt: this.#onReplay(op);
        test:
          relation: indirect
          path: test/VectorPersistence.test.ts
          caseTitle: recover should replay valid WAL entries and retain them until a snapshot succeeds
          anchorSymbol: wal
          assertedBehavior: 临时WAL重放后pending=2，显式flush确认才移除文件；onPersist为空fixture
          assertionExcerpt: expect(wal.pendingCount).toBe(2);
          scenarioKind: recovery
      - id: V3-E5
        from: wal
        to: snapshot
        label: flush等待onPersist
        kind: call
        source:
          path: src/infrastructure/vector/AsyncPersistence.ts
          symbol: AsyncPersistence
          excerpt: await this.#onPersist();
        test:
          relation: indirect
          path: test/VectorPersistence.test.ts
          caseTitle: recover should replay valid WAL entries and retain them until a snapshot succeeds
          anchorSymbol: wal
          assertedBehavior: 临时WAL重放后pending=2，显式flush确认才移除文件；onPersist为空fixture
          assertionExcerpt: expect(wal.pendingCount).toBe(2);
          scenarioKind: recovery
      - id: V3-E6
        from: snapshot
        to: confirm
        label: 成功且无新pending才清WAL
        kind: state
        source:
          path: src/infrastructure/vector/AsyncPersistence.ts
          symbol: AsyncPersistence
          excerpt: this.#clearWal();
        test:
          relation: indirect
          path: test/VectorPersistence.test.ts
          caseTitle: recover should replay valid WAL entries and retain them until a snapshot succeeds
          anchorSymbol: wal
          assertedBehavior: 临时WAL重放后pending=2，显式flush确认才移除文件；onPersist为空fixture
          assertionExcerpt: expect(wal.pendingCount).toBe(2);
          scenarioKind: recovery
      - id: V3-E7
        from: snapshot
        to: retain
        label: 失败批次恢复到队首
        kind: recovery
        source:
          path: src/infrastructure/vector/AsyncPersistence.ts
          symbol: AsyncPersistence
          excerpt: this.#pendingOps.unshift(...ops);
        test:
          relation: indirect
          path: test/VectorPersistence.test.ts
          caseTitle: rejects flush and retains WAL when the HNSW snapshot cannot be written
          anchorSymbol: store
          assertedBehavior: 真实HNSW临时目录以EISDIR阻止snapshot，显式flush拒绝并保留WAL，移除故障后重开可读
          assertionExcerpt: "await expect(store.flush()).rejects.toMatchObject({ code: 'EISDIR' });"
          scenarioKind: recovery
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
dependencyGuide:
  title: 新向量写入后，谁决定它可见？
  lead: 从 SyncCoordinator 追到版本构建与区域索引。索引端口只约定如何读写向量，当前版本由切换流程决定。
  authority: RecipeVectorGeneration 构建候选版本，区域索引负责分块与写入。核实候选后再比对旧版本并切换，读取方按当前版本选择可见数据。
  failure: 构建异常后重新读取当前版本。局部写入不能证明切换成功。文件索引另有写前日志，持久化失败的批次回到队首等待处理。
  proof: [vector-generation-visibility/VG-05, vector-generation-visibility/VG-06, vector-generation-visibility/VG-08, r3-file-index-and-wal/V3-E7]
  files:
    src/service/vector/RecipeVectorGeneration.ts: [service, 构建并核验版本, main]
    src/service/vector/RecipeRegionVectorIndex.ts: [service, 建立区域索引, main]
    src/service/vector/VectorIndexPorts.ts: [contract, 规定索引读写, main]
    src/service/vector/SyncCoordinator.ts: [entry, 协调同步, entry]
    src/infrastructure/vector/HnswVectorAdapter.ts: [store, 存取向量, more]
    src/vector.ts: [entry, 导出向量能力, more]
    src/shared/PathGuard.ts: [shared, 校验文件路径, more]
    src/shared/WeightedRrfAccumulator.ts: [shared, 合并排名, more]
    src/infrastructure/vector/VectorMetadataFilter.ts: [shared, 过滤向量元数据, more]
dependencySelection:
  - src/service/vector/RecipeVectorGeneration.ts
  - src/service/vector/RecipeRegionVectorIndex.ts
  - src/service/vector/VectorIndexPorts.ts
  - src/service/vector/SyncCoordinator.ts
  - src/infrastructure/vector/HnswVectorAdapter.ts
  - src/vector.ts
  - src/shared/PathGuard.ts
  - src/shared/WeightedRrfAccumulator.ts
  - src/infrastructure/vector/VectorMetadataFilter.ts
  - src/shared/concurrency.ts
sourceFingerprint: 3561453418ae0d20ceb56a758d77601c1f70481276df01bdab6a2d43da8ac486
contextFingerprint: 1fc33bcf92fdc3c7b044408a7d2b41eea07e620e92dcfde023d6d40686b852df
moduleDetails:
  - name: 文件扫描、hash增量与清理授权
    entry:
      path: src/infrastructure/vector/IndexingPipeline.ts
      symbol: IndexingPipeline
      excerpt: const chunks = chunk(
    input: 扫描目录、chunking、force/clear/dryRun、注入vectorStore与provider
    output: scanned/chunked/skipped/embedded/upserted/errors计数
    calls: "#scanInputs；hashContent；chunk；BatchEmbedder.embedAll；vectorStore.batchUpsert/remove"
    sideEffects: 写owned chunks；仅完整扫描与确证ENOENT后删过时owned块
    limits: dryRun仍可分块/enrich/embed；扫描没看到文件不等于已删除；清理失败单项计error。
    id: M12-01
    aliases:
      - 文件扫描hash增量与清理授权
    graphRefs: []
    failureRefs:
      - V3-SCAN
    apiRefs:
      - .
      - ./vector
  - name: 语义/固定窗口分块
    entry:
      path: src/infrastructure/vector/Chunker.ts
      symbol: chunk
      excerpt: return chunkFixed(content, metadata, maxChunkTokens, overlapTokens);
    input: 源码、语言、metadata、token与overlap预算
    output: 带source身份和chunkIndex的分块
    calls: chunkByAST；chunkBySection；chunkFixed
    sideEffects: 纯内存投影
    limits: AST不可用会fallback fixed；降级可得到文本块但不证明语义边界完整。
    id: M12-02
    aliases:
      - 语义固定窗口分块
    graphRefs: []
    failureRefs:
      - V3-AST
    apiRefs:
      - .
      - ./vector
  - name: 有背压的文档embedding
    entry:
      path: src/infrastructure/vector/BatchEmbedder.ts
      symbol: BatchEmbedder
      excerpt: const limit = createLimit(this.#maxConcurrency);
    input: id/content集合、provider能力/容量hint
    output: id→vector Map，可小于输入数
    calls: embedDocuments；createLimit；#embedBatch
    sideEffects: 外部provider请求；失败可逐条重试
    limits: 无provider返回空Map；批次/单条失败不能用零向量伪造完整语义索引。
    id: M12-03
    aliases:
      - 有背压的文档embedding
    graphRefs: []
    failureRefs:
      - V3-EMBED
    apiRefs:
      - .
      - ./vector
  - name: HNSW适配、dirty与显式flush
    entry:
      path: src/infrastructure/vector/HnswVectorAdapter.ts
      symbol: HnswVectorAdapter
      excerpt: await this.#wal.flush();
    input: 向量条目/metadata、存储位置、flush配置
    output: 可查索引；flush返回落盘完成或reject
    calls: HnswIndex.addPoint/removePoint；AsyncPersistence.appendWal/flush；BinaryPersistence
    sideEffects: 内存图和内容先更新，再记WAL与调度持久化
    limits: 当前adapter不是WAL先于内存变更的原子协议；空vector会移除旧ANN向量，保留关键词记录。
    id: M12-04
    aliases:
      - hnsw适配dirty与显式flush
    graphRefs: []
    failureRefs: []
    apiRefs:
      - .
      - ./vector
  - name: WAL批次与重放确认
    entry:
      path: src/infrastructure/vector/AsyncPersistence.ts
      symbol: AsyncPersistence
      excerpt: await this.#onPersist();
    input: WAL操作、onPersist/onReplay回调
    output: pendingCount、replayed/skipped与flush结果
    calls: crc32；appendFileSync；onReplay；onPersist；#clearWal
    sideEffects: WAL磁盘append、快照后删/重写WAL、后台重试timer
    limits: recover只恢复内存；坏CRC跳过不可自愈；destroy仅停timer，不负责flush。
    id: M12-05
    aliases:
      - wal批次与重放确认
    graphRefs: []
    failureRefs:
      - V3-WAL-CORRUPT
      - V3-SNAPSHOT
      - V3-WAL-APPEND
    apiRefs:
      - .
      - ./vector
  - name: 二进制快照原子替换
    entry:
      path: src/infrastructure/vector/BinaryPersistence.ts
      symbol: BinaryPersistence
      excerpt: commitSnapshot(temporaryPath, filePath, wz);
    input: HNSW/quantizer/content/metadata snapshot
    output: ASVEC字节与磁盘快照
    calls: encode；prepareSnapshotMode；commitSnapshot；discardTemporarySnapshot
    sideEffects: 同目录temp文件与rename，失败清temp再抛错
    limits: 结构校验不能恢复丢失的WAL条目；不要把rename实验等同断电持久保证。
    id: M12-06
    aliases:
      - 二进制快照原子替换
    graphRefs: []
    failureRefs: []
    apiRefs:
      - .
      - ./vector
failureModes:
  - id: V3-SCAN
    trigger: 扫描目录/源文件读取失败
    remainingState: 已存在owned chunks保留；部分新chunk可能仍被写入
    automaticAction: cleanupSafe=false，计错误，禁止本轮stale清理
    explicitRecovery: 修复目录/读取权限后显式重新run；确认原文件删除再清理
    stopCondition: 不完整扫描停止删除，不必停止所有成功文件的更新
    source:
      path: src/infrastructure/vector/IndexingPipeline.ts
      symbol: IndexingPipeline
      excerpt: Logger.getInstance().warn('[IndexingPipeline] cleanup skipped after incomplete scan/read', {
    test:
      relation: indirect
      path: test/VectorPipeline.test.ts
      caseTitle: retains owned chunks when a scan or source read fails instead of inferring deletion
      anchorSymbol: pipeline
      assertedBehavior: 真实临时文件与JsonVectorAdapter，加受控read故障；不完整扫描留旧chunk，修复后才删
      assertionExcerpt: expect(await store.getById(ownedId)).not.toBeNull();
      scenarioKind: recovery
    aliases:
      - v3-scan--扫描目录源文件读取失败
    moduleRefs:
      - M12-01
    graphRefs: []
    apiRefs:
      - .
      - ./vector
  - id: V3-AST
    trigger: AST不支持该语言或未产出块
    remainingState: 原始文本仍在，语义块未建立
    automaticAction: 退回fixed分块，pipeline可继续
    explicitRecovery: 需要语义精度时宿主先修grammar/语言配置后force重建
    stopCondition: fallback不是解析成功证明
    source:
      path: src/infrastructure/vector/Chunker.ts
      symbol: chunk
      excerpt: return chunkFixed(content, metadata, maxChunkTokens, overlapTokens);
    test:
      relation: direct
      path: test/VectorPipeline.test.ts
      caseTitle: "explicit ast strategy: falls back to fixed when language unsupported"
      anchorSymbol: chunk
      assertedBehavior: 未知语言明确退为多块fixed文本
      assertionExcerpt: expect(result.length).toBeGreaterThan(1);
      scenarioKind: fallback
    aliases:
      - v3-ast--ast不支持该语言或未产出块
    moduleRefs:
      - M12-02
    graphRefs: []
    apiRefs:
      - .
      - ./vector
  - id: V3-EMBED
    trigger: 整批embedding请求失败
    remainingState: 未失败条目可保留vector，其余只剩文本/metadata
    automaticAction: BatchEmbedder逐条尝试；仍失败者不入vectorMap，pipeline可写vector=[]
    explicitRecovery: provider恢复后显式force重建或对应权威维护，不能等普通搜索自动补齐
    stopCondition: 无向量条目不能宣称dense可召回
    source:
      path: src/infrastructure/vector/BatchEmbedder.ts
      symbol: BatchEmbedder
      excerpt: const vec = await this.#embeddingPort!.embedDocuments([item.content.slice(0, 8000)]);
    test:
      relation: none
      reason: 本次未为批失败→逐条失败→真实store空vector整链选择case；不借mock批量成功测试充数。
    aliases:
      - v3-embed--整批embedding请求失败
    moduleRefs:
      - M12-03
    graphRefs: []
    apiRefs:
      - .
      - ./vector
  - id: V3-WAL-CORRUPT
    trigger: WAL行缺分隔符、CRC错误、JSON/replay异常
    remainingState: 有效行可重放；坏行对应未入快照操作可能不可恢复
    automaticAction: 逐行skipped++，继续有效行，等待快照确认
    explicitRecovery: 保留诊断；由权威源码/Recipe重建缺失索引，无法靠坏CRC自动找回原向量
    stopCondition: replayed数量不等于日志全部恢复；坏行无隐式重试
    source:
      path: src/infrastructure/vector/AsyncPersistence.ts
      symbol: AsyncPersistence
      excerpt: if (actualCrc !== expectedCrc) {
    test:
      relation: indirect
      path: test/VectorPersistence.test.ts
      caseTitle: recover should skip corrupted WAL entries
      anchorSymbol: wal
      assertedBehavior: 真实临时WAL文本中CRC错误项被跳过，onReplay为收集fixture，不是磁盘崩溃实验
      assertionExcerpt: expect(result.skipped).toBe(1);
      scenarioKind: recovery
    aliases:
      - v3-wal-corrupt--wal行缺分隔符crc错误jsonreplay异常
    moduleRefs:
      - M12-05
    graphRefs: []
    apiRefs:
      - .
      - ./vector
  - id: V3-SNAPSHOT
    trigger: HNSW snapshot写入失败
    remainingState: dirty/原WAL及pending批次保留，原快照仍为旧版本
    automaticAction: 显式flush reject；后台失败记录warn并按间隔重新调度
    explicitRecovery: 修复磁盘路径/权限后显式flush并重开检查；关闭前必须等待该结果
    stopCondition: 未flush成功不能称持久完成，destroy不替代flush
    source:
      path: src/infrastructure/vector/AsyncPersistence.ts
      symbol: AsyncPersistence
      excerpt: this.#pendingOps.unshift(...ops);
    test:
      relation: indirect
      path: test/VectorPersistence.test.ts
      caseTitle: rejects flush and retains WAL when the HNSW snapshot cannot be written
      anchorSymbol: store
      assertedBehavior: 真实HNSW临时目录以EISDIR阻止snapshot，显式flush拒绝并保留WAL，移除故障后重开可读
      assertionExcerpt: "await expect(store.flush()).rejects.toMatchObject({ code: 'EISDIR' });"
      scenarioKind: recovery
    aliases:
      - v3-snapshot--hnsw-snapshot写入失败
    moduleRefs:
      - M12-05
    graphRefs: []
    apiRefs:
      - .
      - ./vector
  - id: V3-WAL-APPEND
    trigger: WAL序列化或append失败
    remainingState: 操作可已在内存生效，pending保留；缺可重放日志
    automaticAction: warn并请求完整快照；不回滚内存
    explicitRecovery: 尽快修复磁盘并显式flush核对；进程在快照前崩溃时不能保证恢复缺失操作
    stopCondition: 日志缺失的操作无自动恢复凭据，不能声称已durable
    source:
      path: src/infrastructure/vector/AsyncPersistence.ts
      symbol: AsyncPersistence
      excerpt: Logger.getInstance().warn('[AsyncPersistence] WAL append failed; snapshot required', {
    test:
      relation: none
      reason: 本次未见真实append失败到进程重开完整case；仅源码确认降级，不能当作崩溃验证。
    aliases:
      - v3-wal-append--wal序列化或append失败
    moduleRefs:
      - M12-05
    graphRefs: []
    apiRefs:
      - .
      - ./vector
---

重建时，新向量先写入独立存储。读者仍然查询当前可见的一代。只有校验新存储并切换成功，后续查询才会读到新内容。

两个任务可能同时开始重建。较慢的任务即使最后写完，也需要确认当前入口仍指向它开始时看到的那一代。

<!-- atlas:decision -->

## 新索引已建好，为什么还可能切换失败？

假设两个任务都读到旧代 A。任务甲先完成，把入口从 A 切换到 B。任务乙随后完成，手里的预期版本仍然是 A。乙调用 `activate(next, previous.generationId)` 时要比较当前入口，不能直接让自己的结果覆盖 B。返回失败后再读一次当前路由，才能说明读者实际看见哪一代。[切换条件](#e-vector-generation-visibility--VG-06)

回退也需要当前入口。若目标已是当前代，方法直接返回成功。没有活动代时直接返回失败。其余情况先打开目标代，再用刚读取的活动身份申请切换。打开目标存储和成功切换必须分开判断。

文件向量的异步持久化还有独立的确认点。开始保存快照时先取走待写批次，失败时把该批放回队首。成功期间若又有新操作，只把剩余部分写回日志，不能把新操作一起清掉。[日志确认条件](#e-r3-file-index-and-wal--V3-E6) · [写入失败后重新打开](../../evidence/README.md#V04)

<!-- atlas:detail -->

## 两条索引与公开端口

`@alembic/core/vector`提供文件分块索引、Recipe region投影、向量存储与代际管理。文件通路由IndexingPipeline扫描、Chunker按AST/section/fixed分块、sourceHash判断增量、BatchEmbedder批处理后写入store。Recipe通路以canonical retrieval document set为身份来源，RecipeRegionVectorIndex产生region chunks和检索元数据。query与document embedding端口区分用途；provider适配层报告对称或非对称能力，Core不负责宿主模型安装或API密钥管理。

## 影子构建与可见性

`RecipeVectorGenerationManager.buildAndActivate`先读当前route，再按provider、model、dimension、projection/schema和corpusFingerprint生成manifest。相同manifest也要重新inspection且存在ready清单，才能返回already-active。其他情况创建shadow并先写building清单，以完整authoritative corpus调用region同步；仅当同步completed、实际IDs/metadata/hash/dimension检查healthy后写ready，再调用router.activate(next, expectedPreviousGenerationId)。这个compare-and-swap是可见性切换点，创建shadow不是发布成功。

失败会记录errors、尝试写failed清单并清理shadow，本次失败不主动切换active；错误结果重新读取当前route，没有并发外部切换时仍是旧代际。回滚也是显式调用，不能靠失败结果假定宿主已回滚。Main的KnowledgeRetrievalModule实际把同一storage注入factory/router，另用GenerationRoutingVectorStore负责外层读取路由；这些是宿主接线，与Core的确定性状态检查分工。

## 增量维护、删除与恢复边界

region子集刷新不能删除未列入子集的Recipe；删除全量孤儿需要显式authoritative Recipe IDs。活知识的旧chunk要等replacement写后读回成功再删除。VectorLifecycleCoordinator按事件排队，终态删除不依赖embedding在线，flush/destroy等待清理。普通检索只用reader，不在读取路径隐式重建region。

HNSW存原始向量与图，SQ8用于粗排，最终候选仍用原向量余弦重排；ASVEC快照与CRC32 WAL提供持久恢复。显式flush失败应传播并保留dirty/WAL，兼容destroy和旧JSON后端的best-effort路径承诺较弱。IndexingPipeline只在完整扫描和确证消失时删旧块；dryRun限制store写入，但前序分块/enrichment/embedding仍可能执行。此页对manager边引用内存router测试，不把它冒充磁盘崩溃或宿主路由端到端测试；2026-10-22内容复核未重跑产品测试；0.2的V04与0.3的V07独立运行范围见[证据记录](../../evidence/README.md)。这些样本没有调用外部embedding服务。

## 视图与术语

本页手工图描述已核对的关系与关键分叉；F1 也承担所列调用范围的业务纵切（V0）阅读，不能推出未画出的宿主自动调度。F0 文件依赖精选由同页选择集和 TypeScript 导入图生成，不是运行时轨迹。S0/R0 只描述正文指定的 owner、状态和恢复前提。公开 API、全部文件及变更影响见阅读器的对应入口。

`source` 为代码来源，`direct` 为直接绑定调用及断言，`indirect` 为经 helper/fixture 或间接行为的断言，`none` 为明确未覆盖。正文中的“宿主”指真实外层装配，不属于 Core 内部运行时。

## 模块协作与恢复边界深化

文件索引与Recipe代际是两条不同写链。文件链的删除权限来自producer marker、扫描完整性和ENOENT确认，不来自“本次列表里没有”。AST fallback、enrichment失败与embedding失败可能继续产生可用文本，但这些结果不能冒充完整语义向量。HNSW适配器当前先修改内存再append WAL；AsyncPersistence的文件头设计描述不能替代调用顺序。recover逐行CRC检查，仅把有效日志投射回内存并加入pending，真正确认点是onPersist成功之后清理该批WAL；快照进行时新增的操作保留供下一批。后台持久化失败会按间隔重试，显式flush则拒绝并要求调用方处理。坏CRC、无可重放append及进程终止前未确认的内存状态并非自动可恢复。现有EISDIR测试是真实文件系统失败与重开验证，onReplay/onPersist收集fixture则仅证明WAL协议，不混称真实断电/磁盘崩溃证据。

<!-- atlas:generated:start -->

<a id="case-12-1"></a>

## 情境对照 · 新一代向量现在可见吗？

| 条件 | 结果 | 如何理解 | 依据 |
| --- | --- | --- | --- |
| 只完成了写入 | 还需核实实际存储 | 同步调用完成后要检查存储内容，不能只看 completed 字段。 | [VG-04](#e-vector-generation-visibility--VG-04) |
| 验证通过并切换成功 | 读者可以使用新一代 | 激活时比较之前的代际身份，让并发任务无法用过时的预期覆盖新入口。 | [VG-06](#e-vector-generation-visibility--VG-06) |
| 构建失败 | 重新读取当前可见代际 | 失败后以路由器实际返回的 active 为准。并发切换可能已经发生。 | [VG-08](#e-vector-generation-visibility--VG-08) |

## 功能单元与调用接缝

各单元按真实入口拆分职责；门面暴露、内部调用和宿主装配是不同关系。关联图提供相邻阅读上下文，故障产生位置以条目源码为准。

<a id="m-M12-01" class="stable-anchor"></a>
<a id="文件扫描hash增量与清理授权" class="stable-anchor"></a>

### 文件扫描、hash增量与清理授权

入口：`src/infrastructure/vector/IndexingPipeline.ts#IndexingPipeline`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | 扫描目录、chunking、force/clear/dryRun、注入vectorStore与provider |
| 输出 | scanned/chunked/skipped/embedded/upserted/errors计数 |
| 后续调用 / 绑定 | #scanInputs；hashContent；chunk；BatchEmbedder.embedAll；vectorStore.batchUpsert/remove |
| 状态与副作用 | 写owned chunks；仅完整扫描与确证ENOENT后删过时owned块 |
| 能力边界 | dryRun仍可分块/enrich/embed；扫描没看到文件不等于已删除；清理失败单项计error。 |

关联：[V3-SCAN · 扫描目录/源文件读取失败](README.md#f-V3-SCAN) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/vector](../../data/public-api.json)

<a id="m-M12-02" class="stable-anchor"></a>
<a id="语义固定窗口分块" class="stable-anchor"></a>

### 语义/固定窗口分块

入口：`src/infrastructure/vector/Chunker.ts#chunk`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | 源码、语言、metadata、token与overlap预算 |
| 输出 | 带source身份和chunkIndex的分块 |
| 后续调用 / 绑定 | chunkByAST；chunkBySection；chunkFixed |
| 状态与副作用 | 纯内存投影 |
| 能力边界 | AST不可用会fallback fixed；降级可得到文本块但不证明语义边界完整。 |

关联：[V3-AST · AST不支持该语言或未产出块](README.md#f-V3-AST) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/vector](../../data/public-api.json)

<a id="m-M12-03" class="stable-anchor"></a>
<a id="有背压的文档embedding" class="stable-anchor"></a>

### 有背压的文档embedding

入口：`src/infrastructure/vector/BatchEmbedder.ts#BatchEmbedder`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | id/content集合、provider能力/容量hint |
| 输出 | id→vector Map，可小于输入数 |
| 后续调用 / 绑定 | embedDocuments；createLimit；#embedBatch |
| 状态与副作用 | 外部provider请求；失败可逐条重试 |
| 能力边界 | 无provider返回空Map；批次/单条失败不能用零向量伪造完整语义索引。 |

关联：[V3-EMBED · 整批embedding请求失败](README.md#f-V3-EMBED) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/vector](../../data/public-api.json)

<a id="m-M12-04" class="stable-anchor"></a>
<a id="hnsw适配dirty与显式flush" class="stable-anchor"></a>

### HNSW适配、dirty与显式flush

入口：`src/infrastructure/vector/HnswVectorAdapter.ts#HnswVectorAdapter`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | 向量条目/metadata、存储位置、flush配置 |
| 输出 | 可查索引；flush返回落盘完成或reject |
| 后续调用 / 绑定 | HnswIndex.addPoint/removePoint；AsyncPersistence.appendWal/flush；BinaryPersistence |
| 状态与副作用 | 内存图和内容先更新，再记WAL与调度持久化 |
| 能力边界 | 当前adapter不是WAL先于内存变更的原子协议；空vector会移除旧ANN向量，保留关键词记录。 |

关联：未声明跨项关联 · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/vector](../../data/public-api.json)

<a id="m-M12-05" class="stable-anchor"></a>
<a id="wal批次与重放确认" class="stable-anchor"></a>

### WAL批次与重放确认

入口：`src/infrastructure/vector/AsyncPersistence.ts#AsyncPersistence`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | WAL操作、onPersist/onReplay回调 |
| 输出 | pendingCount、replayed/skipped与flush结果 |
| 后续调用 / 绑定 | crc32；appendFileSync；onReplay；onPersist；#clearWal |
| 状态与副作用 | WAL磁盘append、快照后删/重写WAL、后台重试timer |
| 能力边界 | recover只恢复内存；坏CRC跳过不可自愈；destroy仅停timer，不负责flush。 |

关联：[V3-WAL-CORRUPT · WAL行缺分隔符、CRC错误、JSON/replay异常](README.md#f-V3-WAL-CORRUPT) · [V3-SNAPSHOT · HNSW snapshot写入失败](README.md#f-V3-SNAPSHOT) · [V3-WAL-APPEND · WAL序列化或append失败](README.md#f-V3-WAL-APPEND) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/vector](../../data/public-api.json)

<a id="m-M12-06" class="stable-anchor"></a>
<a id="二进制快照原子替换" class="stable-anchor"></a>

### 二进制快照原子替换

入口：`src/infrastructure/vector/BinaryPersistence.ts#BinaryPersistence`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | HNSW/quantizer/content/metadata snapshot |
| 输出 | ASVEC字节与磁盘快照 |
| 后续调用 / 绑定 | encode；prepareSnapshotMode；commitSnapshot；discardTemporarySnapshot |
| 状态与副作用 | 同目录temp文件与rename，失败清temp再抛错 |
| 能力边界 | 结构校验不能恢复丢失的WAL条目；不要把rename实验等同断电持久保证。 |

关联：未声明跨项关联 · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/vector](../../data/public-api.json)


## 生成的图与逐边依据

此区域由同页结构化图模型生成；请修改 frontmatter，再显式运行 `npm run inventory:write`，不要单独修改表格或 Mermaid。

<a id="graph-vector-generation-visibility"></a>

### 切换前检查什么

图 ID：`vector-generation-visibility` · S0 · 同步完成后检查实际向量存储。激活时再比较旧代际身份，避免较慢的任务覆盖已经切换的新入口。

```mermaid
flowchart TD
accTitle: 切换前检查什么
accDescr: 同步完成后检查实际向量存储。激活时再比较旧代际身份，避免较慢的任务覆盖已经切换的新入口。
n0["重建向量索引"]
n1["当前可见版本"]
n2["独立构建空间"]
n3["同步全部知识片段"]
n4["检查真实存储"]
n5["新版本就绪"]
n6["切换读取入口"]
n7["标记失败并清理"]
n0 e0@-->|"先读原版本"| n1
n0 e1@-->|"开始构建"| n2
n2 e2@-->|"写入新版本"| n3
n3 e3@-->|"同步返回"| n4
n4 e4@-->|"核实通过"| n5
n5 e5@-->|"比对旧版本再切换"| n6
n0 e6@-->|"构建异常"| n7
n7 e7@-->|"重读当前版本"| n1
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
class n2 store
class n7 error
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-vector-generation-visibility--VG-01"></a>VG-01 | 先读原版本 | `src/service/vector/RecipeVectorGeneration.ts#RecipeVectorGenerationManager` | direct | activates only a fully verified shadow generation and can atomically roll back |  |
| <a id="e-vector-generation-visibility--VG-02"></a>VG-02 | 开始构建 | `src/service/vector/RecipeVectorGeneration.ts#RecipeVectorGenerationManager` | direct | activates only a fully verified shadow generation and can atomically roll back |  |
| <a id="e-vector-generation-visibility--VG-03"></a>VG-03 | 写入新版本 | `src/service/vector/RecipeVectorGeneration.ts#RecipeVectorGenerationManager` | direct | activates only a fully verified shadow generation and can atomically roll back | [J01 · 需要 dense 检索时单独确认向量路由可见](../../journeys/j01.md#J01-07) |
| <a id="e-vector-generation-visibility--VG-04"></a>VG-04 | 同步返回 | `src/service/vector/RecipeVectorGeneration.ts#RecipeVectorGenerationManager` | direct | activates only a fully verified shadow generation and can atomically roll back | [J01 · 需要 dense 检索时单独确认向量路由可见](../../journeys/j01.md#J01-07) |
| <a id="e-vector-generation-visibility--VG-05"></a>VG-05 | 核实通过 | `src/service/vector/RecipeVectorGeneration.ts#RecipeVectorGenerationManager` | direct | activates only a fully verified shadow generation and can atomically roll back | [J01 · 需要 dense 检索时单独确认向量路由可见](../../journeys/j01.md#J01-07) |
| <a id="e-vector-generation-visibility--VG-06"></a>VG-06 | 比对旧版本再切换 | `src/service/vector/RecipeVectorGeneration.ts#RecipeVectorGenerationManager` | direct | activates only a fully verified shadow generation and can atomically roll back | [J01 · 需要 dense 检索时单独确认向量路由可见](../../journeys/j01.md#J01-07) |
| <a id="e-vector-generation-visibility--VG-07"></a>VG-07 | 构建异常 | `src/service/vector/RecipeVectorGeneration.ts#RecipeVectorGenerationManager` | direct | leaves the old generation queryable when shadow embedding fails |  |
| <a id="e-vector-generation-visibility--VG-08"></a>VG-08 | 重读当前版本 | `src/service/vector/RecipeVectorGeneration.ts#RecipeVectorGenerationManager` | direct | leaves the old generation queryable when shadow embedding fails | [J01 · 需要 dense 检索时单独确认向量路由可见](../../journeys/j01.md#J01-07) |

<a id="graph-r3-file-index-and-wal"></a>

### 中途崩溃后从哪里继续

图 ID：`r3-file-index-and-wal` · R0 · 文件分块后批量写入，变更另有日志。持久化成功且没有新待写内容时才清理日志，失败的批次回到队首。

```mermaid
flowchart TD
accTitle: 中途崩溃后从哪里继续
accDescr: 文件分块后批量写入，变更另有日志。持久化成功且没有新待写内容时才清理日志，失败的批次回到队首。
n0["IndexingPipeline"]
n1["分块+embedding"]
n2["VectorStore/HNSW"]
n3["WAL与pending批次"]
n4["有效日志重放到内存"]
n5["onPersist完整快照"]
n6["清理已确认WAL"]
n7["失败保留/安排重试"]
n0 e0@-->|"按源码与配置分块"| n1
n0 e1@-->|"非dryRun批量写入"| n2
n2 e2@-->|"adapter变更后追加日志"| n3
n3 e3@-->|"CRC有效后调用onReplay"| n4
n3 e4@-->|"flush等待onPersist"| n5
n5 e5@-->|"成功且无新pending才清WAL"| n6
n5 e6@-->|"失败批次恢复到队首"| n7
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
class n2 store
class n3 store
class n7 error
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-r3-file-index-and-wal--V3-E1"></a>V3-E1 | 按源码与配置分块 | `src/infrastructure/vector/IndexingPipeline.ts#IndexingPipeline` | none | 图为源码链，AST fallback另有专门断言。 |  |
| <a id="e-r3-file-index-and-wal--V3-E2"></a>V3-E2 | 非dryRun批量写入 | `src/infrastructure/vector/IndexingPipeline.ts#IndexingPipeline` | indirect | retains owned chunks when a scan or source read fails instead of inferring deletion |  |
| <a id="e-r3-file-index-and-wal--V3-E3"></a>V3-E3 | adapter变更后追加日志 | `src/infrastructure/vector/HnswVectorAdapter.ts#HnswVectorAdapter` | indirect | rejects flush and retains WAL when the HNSW snapshot cannot be written |  |
| <a id="e-r3-file-index-and-wal--V3-E4"></a>V3-E4 | CRC有效后调用onReplay | `src/infrastructure/vector/AsyncPersistence.ts#AsyncPersistence` | indirect | recover should replay valid WAL entries and retain them until a snapshot succeeds |  |
| <a id="e-r3-file-index-and-wal--V3-E5"></a>V3-E5 | flush等待onPersist | `src/infrastructure/vector/AsyncPersistence.ts#AsyncPersistence` | indirect | recover should replay valid WAL entries and retain them until a snapshot succeeds |  |
| <a id="e-r3-file-index-and-wal--V3-E6"></a>V3-E6 | 成功且无新pending才清WAL | `src/infrastructure/vector/AsyncPersistence.ts#AsyncPersistence` | indirect | recover should replay valid WAL entries and retain them until a snapshot succeeds |  |
| <a id="e-r3-file-index-and-wal--V3-E7"></a>V3-E7 | 失败批次恢复到队首 | `src/infrastructure/vector/AsyncPersistence.ts#AsyncPersistence` | indirect | rejects flush and retains WAL when the HNSW snapshot cannot be written |  |

<a id="graph-dependencies-12"></a>

### 文件依赖精选 · 静态关系

图 ID：`dependencies-12` · F0 · 显式选择集内的实际导入；类型边不代表运行调用，动态未知保留在全量索引。

**新向量写入后，谁决定它可见？**

从 SyncCoordinator 追到版本构建与区域索引。索引端口只约定如何读写向量，当前版本由切换流程决定。

RecipeVectorGeneration 构建候选版本，区域索引负责分块与写入。核实候选后再比对旧版本并切换，读取方按当前版本选择可见数据。

构建异常后重新读取当前版本。局部写入不能证明切换成功。文件索引另有写前日志，持久化失败的批次回到队首等待处理。

[VG-05](#e-vector-generation-visibility--VG-05) · [VG-06](#e-vector-generation-visibility--VG-06) · [VG-08](#e-vector-generation-visibility--VG-08) · [V3-E7](#e-r3-file-index-and-wal--V3-E7)

```mermaid
flowchart TD
accTitle: 文件依赖精选 · 静态关系
accDescr: 显式选择集内的实际导入；类型边不代表运行调用，动态未知保留在全量索引。
n0["vector/RecipeVectorGeneration.ts"]
n1["vector/RecipeRegionVectorIndex.ts"]
n2["vector/VectorIndexPorts.ts"]
n3["vector/SyncCoordinator.ts"]
n4["vector/HnswVectorAdapter.ts"]
n5["src/vector.ts"]
n6["shared/PathGuard.ts"]
n7["shared/WeightedRrfAccumulator.ts"]
n8["vector/VectorMetadataFilter.ts"]
n4 e0@-->|"值导入"| n6
n4 e1@-->|"值导入"| n7
n4 e2@-->|"值导入"| n8
n1 e3@-->|"类型导入"| n2
n0 e4@-->|"混合导入"| n1
n0 e5@-->|"类型导入"| n2
n3 e6@-->|"混合导入"| n1
n3 e7@-->|"混合导入"| n0
n3 e8@-->|"类型导入"| n2
n5 e9@-->|"值导入"| n4
n5 e10@-->|"再导出"| n4
n5 e11@-->|"类型再导出"| n1
n5 e12@-->|"再导出"| n1
n5 e13@-->|"再导出"| n0
n5 e14@-->|"类型再导出"| n3
n5 e15@-->|"再导出"| n3
n5 e16@-->|"类型再导出"| n2
n5 e17@-->|"再导出"| n2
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
| <a id="e-dependencies-12--dep-12-0"></a>dep-12-0 | 值导入 | `src/infrastructure/vector/HnswVectorAdapter.ts:20 → src/shared/PathGuard.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-12--dep-12-1"></a>dep-12-1 | 值导入 | `src/infrastructure/vector/HnswVectorAdapter.ts:21 → src/shared/WeightedRrfAccumulator.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-12--dep-12-2"></a>dep-12-2 | 值导入 | `src/infrastructure/vector/HnswVectorAdapter.ts:28 → src/infrastructure/vector/VectorMetadataFilter.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-12--dep-12-3"></a>dep-12-3 | 类型导入 | `src/service/vector/RecipeRegionVectorIndex.ts:9 → src/service/vector/VectorIndexPorts.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-12--dep-12-4"></a>dep-12-4 | 混合导入 | `src/service/vector/RecipeVectorGeneration.ts:6 → src/service/vector/RecipeRegionVectorIndex.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-12--dep-12-5"></a>dep-12-5 | 类型导入 | `src/service/vector/RecipeVectorGeneration.ts:14 → src/service/vector/VectorIndexPorts.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-12--dep-12-6"></a>dep-12-6 | 混合导入 | `src/service/vector/SyncCoordinator.ts:24 → src/service/vector/RecipeRegionVectorIndex.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-12--dep-12-7"></a>dep-12-7 | 混合导入 | `src/service/vector/SyncCoordinator.ts:30 → src/service/vector/RecipeVectorGeneration.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-12--dep-12-8"></a>dep-12-8 | 类型导入 | `src/service/vector/SyncCoordinator.ts:35 → src/service/vector/VectorIndexPorts.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-12--dep-12-9"></a>dep-12-9 | 值导入 | `src/vector.ts:1 → src/infrastructure/vector/HnswVectorAdapter.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-12--dep-12-10"></a>dep-12-10 | 再导出 | `src/vector.ts:32 → src/infrastructure/vector/HnswVectorAdapter.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-12--dep-12-11"></a>dep-12-11 | 类型再导出 | `src/vector.ts:56 → src/service/vector/RecipeRegionVectorIndex.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-12--dep-12-12"></a>dep-12-12 | 再导出 | `src/vector.ts:74 → src/service/vector/RecipeRegionVectorIndex.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-12--dep-12-13"></a>dep-12-13 | 再导出 | `src/vector.ts:84 → src/service/vector/RecipeVectorGeneration.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-12--dep-12-14"></a>dep-12-14 | 类型再导出 | `src/vector.ts:85 → src/service/vector/SyncCoordinator.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-12--dep-12-15"></a>dep-12-15 | 再导出 | `src/vector.ts:90 → src/service/vector/SyncCoordinator.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-12--dep-12-16"></a>dep-12-16 | 类型再导出 | `src/vector.ts:94 → src/service/vector/VectorIndexPorts.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-12--dep-12-17"></a>dep-12-17 | 再导出 | `src/vector.ts:103 → src/service/vector/VectorIndexPorts.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |

## 失败后的状态与恢复责任

先检查已落盘状态，再决定恢复。自动动作只描述代码已执行的分支；显式恢复不能据提示文字推断为自动调用。

<a id="f-V3-SCAN" class="stable-anchor"></a>
<a id="v3-scan--扫描目录源文件读取失败" class="stable-anchor"></a>

### V3-SCAN · 扫描目录/源文件读取失败

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 已存在owned chunks保留；部分新chunk可能仍被写入 |
| Core自动做什么 | cleanupSafe=false，计错误，禁止本轮stale清理 |
| 谁显式恢复 | 修复目录/读取权限后显式重新run；确认原文件删除再清理 |
| 必须停止的条件 | 不完整扫描停止删除，不必停止所有成功文件的更新 |
| 源码定位 | `src/infrastructure/vector/IndexingPipeline.ts#IndexingPipeline` |

```ts
Logger.getInstance().warn('[IndexingPipeline] cleanup skipped after incomplete scan/read', {
```

关联：[文件扫描、hash增量与清理授权](README.md#m-M12-01) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/vector](../../data/public-api.json)

断言关系：**indirect**。`test/VectorPipeline.test.ts` · `retains owned chunks when a scan or source read fails instead of inferring deletion`

真实临时文件与JsonVectorAdapter，加受控read故障；不完整扫描留旧chunk，修复后才删（recovery）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(await store.getById(ownedId)).not.toBeNull();
```

<a id="f-V3-AST" class="stable-anchor"></a>
<a id="v3-ast--ast不支持该语言或未产出块" class="stable-anchor"></a>

### V3-AST · AST不支持该语言或未产出块

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 原始文本仍在，语义块未建立 |
| Core自动做什么 | 退回fixed分块，pipeline可继续 |
| 谁显式恢复 | 需要语义精度时宿主先修grammar/语言配置后force重建 |
| 必须停止的条件 | fallback不是解析成功证明 |
| 源码定位 | `src/infrastructure/vector/Chunker.ts#chunk` |

```ts
return chunkFixed(content, metadata, maxChunkTokens, overlapTokens);
```

关联：[语义/固定窗口分块](README.md#m-M12-02) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/vector](../../data/public-api.json)

断言关系：**direct**。`test/VectorPipeline.test.ts` · `explicit ast strategy: falls back to fixed when language unsupported`

未知语言明确退为多块fixed文本（fallback）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(result.length).toBeGreaterThan(1);
```

<a id="f-V3-EMBED" class="stable-anchor"></a>
<a id="v3-embed--整批embedding请求失败" class="stable-anchor"></a>

### V3-EMBED · 整批embedding请求失败

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 未失败条目可保留vector，其余只剩文本/metadata |
| Core自动做什么 | BatchEmbedder逐条尝试；仍失败者不入vectorMap，pipeline可写vector=[] |
| 谁显式恢复 | provider恢复后显式force重建或对应权威维护，不能等普通搜索自动补齐 |
| 必须停止的条件 | 无向量条目不能宣称dense可召回 |
| 源码定位 | `src/infrastructure/vector/BatchEmbedder.ts#BatchEmbedder` |

```ts
const vec = await this.#embeddingPort!.embedDocuments([item.content.slice(0, 8000)]);
```

关联：[有背压的文档embedding](README.md#m-M12-03) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/vector](../../data/public-api.json)

断言关系：**none**。本次未为批失败→逐条失败→真实store空vector整链选择case；不借mock批量成功测试充数。

<a id="f-V3-WAL-CORRUPT" class="stable-anchor"></a>
<a id="v3-wal-corrupt--wal行缺分隔符crc错误jsonreplay异常" class="stable-anchor"></a>

### V3-WAL-CORRUPT · WAL行缺分隔符、CRC错误、JSON/replay异常

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 有效行可重放；坏行对应未入快照操作可能不可恢复 |
| Core自动做什么 | 逐行skipped++，继续有效行，等待快照确认 |
| 谁显式恢复 | 保留诊断；由权威源码/Recipe重建缺失索引，无法靠坏CRC自动找回原向量 |
| 必须停止的条件 | replayed数量不等于日志全部恢复；坏行无隐式重试 |
| 源码定位 | `src/infrastructure/vector/AsyncPersistence.ts#AsyncPersistence` |

```ts
if (actualCrc !== expectedCrc) {
```

关联：[WAL批次与重放确认](README.md#m-M12-05) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/vector](../../data/public-api.json)

断言关系：**indirect**。`test/VectorPersistence.test.ts` · `recover should skip corrupted WAL entries`

真实临时WAL文本中CRC错误项被跳过，onReplay为收集fixture，不是磁盘崩溃实验（recovery）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(result.skipped).toBe(1);
```

<a id="f-V3-SNAPSHOT" class="stable-anchor"></a>
<a id="v3-snapshot--hnsw-snapshot写入失败" class="stable-anchor"></a>

### V3-SNAPSHOT · HNSW snapshot写入失败

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | dirty/原WAL及pending批次保留，原快照仍为旧版本 |
| Core自动做什么 | 显式flush reject；后台失败记录warn并按间隔重新调度 |
| 谁显式恢复 | 修复磁盘路径/权限后显式flush并重开检查；关闭前必须等待该结果 |
| 必须停止的条件 | 未flush成功不能称持久完成，destroy不替代flush |
| 源码定位 | `src/infrastructure/vector/AsyncPersistence.ts#AsyncPersistence` |

```ts
this.#pendingOps.unshift(...ops);
```

关联：[WAL批次与重放确认](README.md#m-M12-05) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/vector](../../data/public-api.json)

断言关系：**indirect**。`test/VectorPersistence.test.ts` · `rejects flush and retains WAL when the HNSW snapshot cannot be written`

真实HNSW临时目录以EISDIR阻止snapshot，显式flush拒绝并保留WAL，移除故障后重开可读（recovery）。这里只定位断言；实际运行范围见独立运行证据。

```ts
await expect(store.flush()).rejects.toMatchObject({ code: 'EISDIR' });
```

<a id="f-V3-WAL-APPEND" class="stable-anchor"></a>
<a id="v3-wal-append--wal序列化或append失败" class="stable-anchor"></a>

### V3-WAL-APPEND · WAL序列化或append失败

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 操作可已在内存生效，pending保留；缺可重放日志 |
| Core自动做什么 | warn并请求完整快照；不回滚内存 |
| 谁显式恢复 | 尽快修复磁盘并显式flush核对；进程在快照前崩溃时不能保证恢复缺失操作 |
| 必须停止的条件 | 日志缺失的操作无自动恢复凭据，不能声称已durable |
| 源码定位 | `src/infrastructure/vector/AsyncPersistence.ts#AsyncPersistence` |

```ts
Logger.getInstance().warn('[AsyncPersistence] WAL append failed; snapshot required', {
```

关联：[WAL批次与重放确认](README.md#m-M12-05) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/vector](../../data/public-api.json)

断言关系：**none**。本次未见真实append失败到进程重开完整case；仅源码确认降级，不能当作崩溃验证。


<!-- atlas:generated:end -->
