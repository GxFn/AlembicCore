---
topicId: "14"
title: 知识维护与提案
question: 提案显示已执行，正文一定更新了吗？
compare:
  - id: case-14-2
    title: 提案处理完，超时时间真的变了吗？
    choices:
      - when: 正文修改成功
        result: 条目进入暂存，记录改动字段
        why: 补丁成功且状态转换完成后，执行器记录修改过的字段。此时新的约定还要经过暂存期。
        edge: proposal-update-and-failure/PR-09
      - when: 普通更新没有改动
        result: 仍可能显示已执行
        why: 普通更新允许跳过补丁。回到已发布状态后，提案处理结束，但超时时间可以保持原样。
        edge: proposal-update-and-failure/PR-06
      - when: 合并没有改动
        result: 合并提案被拒绝
        why: 合并的目的就是改变正文。没有可用修改时，目标条目恢复已发布状态，提案会记为拒绝。
        edge: proposal-update-and-failure/PR-08
      - when: 写入补丁时抛错
        result: 先读回正文，再判断改动
        why: "执行器捕获异常后返回空结果，普通更新可能继续走跳过分支。抛错前也可能已有部分写入。按条目 ID 核对文件和数据库，不能只看提案状态。"
        edge: proposal-update-and-failure/PR-04
  - id: case-14-1
    title: 暂存条目的下一步是什么？
    choices:
      - when: 晋级条件未满足
        result: 继续等待
        why: 条目留在等待集合，仍需满足对应的时间和检索条件。
        edge: r3-staging-two-phase-effects/L3-E1
      - when: 复核失败且已到期
        result: 尝试回退
        why: 按明确的复核失败结果走回退流程。要以实际状态转换结果为准。
        edge: r3-staging-two-phase-effects/L3-E3
      - when: 没有复核结论
        result: 符合条件时仍可尝试晋级
        why: 已到期且允许自动处理时，只有明确的失败结论才会触发回退。没有结论的条目仍需通过状态转换和检索检查。
        edge: r3-staging-two-phase-effects/L3-E4
      - when: 发布信息写入失败
        result: 检查已经保存的状态
        why: 前一步的状态变更不会随这次失败自动撤回。先读回状态，再处理缺失的发布信息。
        edge: r3-staging-two-phase-effects/L3-E7
  - id: case-14-3
    title: 比较池里有 31 条记录，顾问会看几条？
    choices:
      - when: 普通入口，未指定分类
        result: 读取 31 条，比较 30 条
        why: 仓储先返回四种可计数状态的全部记录，顾问在内存中截取前 30 条。此路径没有指定 SQL 排序。
        edge: comparison-pool/POOL-06
      - when: 严格入口，传入 31 条
        result: 比较全部 31 条
        why: 顾问使用调用方给出的集合，不再重新读取普通仓储。这个实验不单独证明语料来源合法。
        edge: comparison-pool/POOL-09
      - when: 普通查询失败
        result: 不等于库中没有相似记录
        why: 告警后数据库比较集合为空。没有会话补充且内容分足够时，仍可能建议新建。
        edge: comparison-pool/POOL-10
  - id: case-14-4
    title: 待定提案已放了 15 天，为什么还没过期？
    choices:
      - when: 名额为 1
        result: 待定项本轮没有被处理
        why: 一条尚未到期的观察记录占满名额。执行器跳过它，待定清理只能取零条。
        edge: proposal-budget/SWEEP-05
      - when: 名额为 2
        result: 本例的待定项被标为过期
        why: 同一时刻仍有一条观察记录。多出来的一个名额让待定清理读到了这条超过 14 天的记录。
        edge: proposal-budget/SWEEP-07
sourcePaths:
  - src/domain/evolution/EvolutionPolicy.ts
  - src/domain/knowledge/Lifecycle.ts
  - src/domain/similarity/RecipeSimilarity.ts
  - src/repository/evolution/GitDiffCheckpointRepository.ts
  - src/repository/evolution/LifecycleEventRepository.ts
  - src/repository/evolution/ProposalRepository.ts
  - src/repository/evolution/WarningRepository.ts
  - src/repository/evolution/index.ts
  - src/repository/knowledge/KnowledgeRepositoryImpl.ts
  - src/service/knowledge/RecipeProductionGateway.ts
  - src/service/knowledge/persistKnowledgeUpdate.ts
  - src/service/sustain/ConsolidationAdvisor.ts
  - src/service/sustain/ContentImpactAnalyzer.ts
  - src/service/sustain/ContentPatcher.ts
  - src/service/sustain/DecayDetector.ts
  - src/service/sustain/EnhancementSuggester.ts
  - src/service/sustain/GitDiffCheckpointService.ts
  - src/service/sustain/LifecycleStateMachine.ts
  - src/service/sustain/ProposalExecutor.ts
  - src/service/sustain/ProposalGateway.ts
  - src/service/sustain/RecipeImpactPlanner.ts
  - src/service/sustain/RedundancyAnalyzer.ts
  - src/service/sustain/StagingManager.ts
  - src/service/sustain/index.ts
  - src/shared/diffParser.ts
  - src/shared/gitBlob.ts
testPaths:
  - alembic-core-architecture-atlas/probes/decision-paths.test.ts
  - test/KnowledgeProductizationLifecycle.test.ts
  - test/LifecycleStateMachineTimeouts.test.ts
  - test/ProposalExecutorBounding.test.ts
  - test/StagingManager.test.ts
  - test/support/knowledge-runtime.ts
  - test/unit/ContentPatcher.test.ts
consumerRefs:
  - repository: Alembic
    path: lib/injection/modules/KnowledgeEvolutionModule.ts
    excerpt: return new ProposalExecutor(knowledgeRepo, proposalRepo, lifecycle, contentPatcher, edgeRepo);
    meaning: 真实宿主连接proposal仓储、生命周期、补丁执行和知识边仓储
  - repository: Alembic
    path: lib/recipe-pipeline/sustain/evolution/EvolutionMaintenanceSweep.ts
    excerpt: const staging = await stagingManager.checkAndPromote(this.#cap);
    meaning: 主应用一轮按暂存、超时、提案、衰退的次序驱动，各自传入同一个数值上限。每个驱动有独立错误记录。
  - repository: AlembicPlugin
    path: lib/host-runtime/mcp/host/staging-access-sweep.ts
    excerpt: const executionResult = await proposalExecutor.checkAndExecute(cap);
    meaning: 插件依次驱动四项维护，前四项在同一 try 内。前项抛出时不会接着调用后项，已完成的写入也不会因此自动撤回。
  - repository: AlembicPlugin
    path: lib/injection/modules/KnowledgeModule.ts
    excerpt: proposalExecutor.subscribeToSignals(signalBus);
    meaning: 插件装配时另行订阅信号。观察中的更新可由信号触发评估，无须等待下一次例行扫描。
risks:
  - R09：ContentPatcher/FileWriteError被#tryApplyPatch吞成null，普通update最终executed但正文没有成功更新。
  - 正文提交和source-ref桥表重建是先后两段；桥失败可能留下已更新正文。
  - 生命周期审计记录失败仅warn，返回event不能作为耐久审计成功凭据。
diagrams:
  - id: proposal-update-and-failure
    title: 一次更新会走向哪里？
    viewType: R0
    description: 先把条目标为演化中，再尝试补丁。成功写入后申请转为暂存。没有可用补丁时申请恢复已发布状态。两条路径都要等状态转换成功，才能继续记录提案结果。
    nodes:
      - id: executor
        label: 普通更新或合并
        role: coordinator
        path: src/service/sustain/ProposalExecutor.ts
        symbol: ProposalExecutor
      - id: evolving
        label: 演化中
        role: state
      - id: patcher
        label: 尝试修改正文
        role: service
        path: src/service/sustain/ContentPatcher.ts
        symbol: ContentPatcher
      - id: staging
        label: 进入暂存
        role: state
      - id: "null"
        label: 记录异常
        role: failure
      - id: active
        label: 恢复已发布状态
        role: state
      - id: done
        label: 提案已执行
        role: persistence
      - id: refused
        label: 合并被拒绝
        role: failure
    edges:
      - id: PR-01
        from: executor
        to: evolving
        label: 允许更新
        kind: call
        source:
          path: src/service/sustain/ProposalExecutor.ts
          symbol: ProposalExecutor
          excerpt: "targetState: 'evolving',"
        test:
          relation: indirect
          path: test/ProposalExecutorBounding.test.ts
          caseTitle: cap 模式不破坏正常流转：合格 update（有 usage）经 transition 执行
          anchorSymbol: executor
          assertedBehavior: 真实executor.checkAndExecute读取合格提案，经状态机后标executed；本case允许active/staging而非断言补丁成功
          assertionExcerpt: expect(proposalRepo.findById('ep-usage')?.status).toBe('executed');
          scenarioKind: positive
      - id: PR-02
        from: evolving
        to: patcher
        label: 状态转换后
        kind: call
        source:
          path: src/service/sustain/ProposalExecutor.ts
          symbol: ProposalExecutor
          excerpt: return await this.#contentPatcher.applyProposal(proposal, patchSource);
        test:
          relation: none
          reason: 边的调用由源码确认；当前选取的executor正例允许no-op，不能冒充已成功执行具体patch断言。
      - id: PR-03
        from: patcher
        to: staging
        label: 修改成功
        kind: state
        source:
          path: src/service/sustain/ProposalExecutor.ts
          symbol: ProposalExecutor
          excerpt: "const nextState = patchResult?.success ? 'staging' : 'active';"
        test:
          relation: none
          reason: 源码明确选择分支；本图未指定assert staging且核对内容的同一executor集成case。
      - id: PR-04
        from: patcher
        to: "null"
        label: 修改抛错
        kind: recovery
        source:
          path: src/service/sustain/ProposalExecutor.ts
          symbol: ProposalExecutor
          excerpt: "`[ProposalExecutor] ContentPatcher failed for proposal ${proposal.id}: ${err instanceof Error ? err.message : String(err)}`"
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: records executed for a failed ordinary content write while the old clause survives
          anchorSymbol: executor
          assertionExcerpt: |-
            expect(observed).toEqual({
                    refused: 1,
                    executed: 1,
                    decision: 'executed',
                    actualState: 'active',
                    dbKeptOld: true,
                    fileKeptOld: true,
                  });
          assertedBehavior: 普通提案的正文写入被拒绝后仍显示已执行，文件和数据库都保留旧条款。
          scenarioKind: risk-observed
      - id: PR-05
        from: "null"
        to: active
        label: 未取得成功结果
        kind: state
        source:
          path: src/service/sustain/ProposalExecutor.ts
          symbol: ProposalExecutor
          excerpt: "const nextState = patchResult?.success ? 'staging' : 'active';"
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: records executed for a failed ordinary content write while the old clause survives
          anchorSymbol: executor
          assertionExcerpt: |-
            expect(observed).toEqual({
                    refused: 1,
                    executed: 1,
                    decision: 'executed',
                    actualState: 'active',
                    dbKeptOld: true,
                    fileKeptOld: true,
                  });
          assertedBehavior: 普通提案的正文写入被拒绝后仍显示已执行，文件和数据库都保留旧条款。
          scenarioKind: risk-observed
      - id: PR-06
        from: active
        to: done
        label: 普通更新允许跳过
        kind: state
        source:
          path: src/service/sustain/ProposalExecutor.ts
          symbol: ProposalExecutor
          excerpt: this.#repo.markExecuted(proposal.id, 'patch skipped, reverted to active');
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: records executed for a failed ordinary content write while the old clause survives
          anchorSymbol: executor
          assertionExcerpt: |-
            expect(observed).toEqual({
                    refused: 1,
                    executed: 1,
                    decision: 'executed',
                    actualState: 'active',
                    dbKeptOld: true,
                    fileKeptOld: true,
                  });
          assertedBehavior: 普通提案的正文写入被拒绝后仍显示已执行，文件和数据库都保留旧条款。
          scenarioKind: risk-observed
      - id: PR-07
        from: patcher
        to: active
        label: 没有可用的修改
        kind: state
        source:
          path: src/service/sustain/ProposalExecutor.ts
          symbol: ProposalExecutor
          excerpt: "const nextState = patchResult?.success ? 'staging' : 'active';"
        test:
          relation: indirect
          path: test/ProposalExecutorBounding.test.ts
          caseTitle: "U5 #3 退伪成功：consolidation 提案空 suggestedChanges → rejected（非 executed+reverted）"
          anchorSymbol: executor
          assertedBehavior: 没有可用补丁时，合并提案被拒绝，目标条目回到已发布状态。
          assertionExcerpt: expect(proposalRepo.findById('ep-merge-empty')?.status).toBe('rejected');
          scenarioKind: negative
      - id: PR-08
        from: active
        to: refused
        label: 合并必须有改动
        kind: state
        source:
          path: src/service/sustain/ProposalExecutor.ts
          symbol: ProposalExecutor
          excerpt: "'no applicable merge patch (empty/unstructured suggestedChanges)'"
        test:
          relation: indirect
          path: test/ProposalExecutorBounding.test.ts
          caseTitle: "U5 #3 退伪成功：consolidation 提案空 suggestedChanges → rejected（非 executed+reverted）"
          anchorSymbol: executor
          assertedBehavior: 没有可用补丁时，合并提案被拒绝，目标条目回到已发布状态。
          assertionExcerpt: expect(proposalRepo.findById('ep-merge-empty')?.status).toBe('rejected');
          scenarioKind: negative
      - id: PR-09
        from: staging
        to: done
        label: 记录已修改的字段
        kind: state
        source:
          path: src/service/sustain/ProposalExecutor.ts
          symbol: ProposalExecutor
          excerpt: this.#repo.markExecuted(proposal.id, `patched=[${patchResult.fieldsPatched.join(',')}]`);
        test:
          relation: none
          reason: 此分支依据提案执行器中的具体写入语句，普通更新用例没有单独断言字段清单。
  - id: r3-staging-two-phase-effects
    title: 暂存期结束后，发布还差哪一步？
    description: 到期并允许自动晋级的条目才进入复核分支。状态先保存，发布人和发布时间随后写入。第二次写入失败，第一次变更仍保留。
    viewType: R0
    nodes:
      - id: sweep
        label: 检查暂存条目
        role: boundary
      - id: waiting
        label: 继续等待
        role: state
      - id: fail
        label: 复核未通过
        role: failure
      - id: pending
        label: 退回待审核
        role: state
      - id: transition
        label: 检查发布条件
        role: service
      - id: active
        label: 状态已保存
        role: persistence
      - id: metadata
        label: 写发布人与时间
        role: effect
      - id: partial
        label: 核对已保存的状态
        role: failure
    edges:
      - id: L3-E1
        from: sweep
        to: waiting
        label: 不符合晋级条件
        kind: state
        source:
          path: src/service/sustain/StagingManager.ts
          symbol: StagingManager
          excerpt: result.waiting.push(entry);
        test:
          relation: indirect
          path: test/StagingManager.test.ts
          caseTitle: promotes only due auto-approvable staging recipes through lifecycle events
          anchorSymbol: stagingManager
          assertedBehavior: 真实临时仓储+状态机核对到期自动晋级、publish metadata及事件；未断言中间持久化失败
          assertionExcerpt: expect(promoted?.publishedBy).toBe('StagingManager');
          scenarioKind: positive
      - id: L3-E2
        from: sweep
        to: fail
        label: 到期且允许自动处理
        kind: state
        source:
          path: src/service/sustain/StagingManager.ts
          symbol: StagingManager
          excerpt: if (entry.reviewOutcome === 'fail') {
        test:
          relation: indirect
          path: test/StagingManager.test.ts
          caseTitle: review outcome fail rolls a due auto-approvable entry back to pending instead of promoting
          anchorSymbol: stagingManager
          assertedBehavior: 同case登记fail/pass，fail到期回pending，pass和缺复核按兼容路径到active
          assertionExcerpt: expect(result.rolledBack.map((entry) => entry.id)).toEqual([failing.id]);
          scenarioKind: recovery
      - id: L3-E3
        from: fail
        to: pending
        label: 回退成功
        kind: call
        source:
          path: src/service/sustain/StagingManager.ts
          symbol: StagingManager
          excerpt: const rolled = await this.rollback(
        test:
          relation: indirect
          path: test/StagingManager.test.ts
          caseTitle: review outcome fail rolls a due auto-approvable entry back to pending instead of promoting
          anchorSymbol: stagingManager
          assertedBehavior: 同case登记fail/pass，fail到期回pending，pass和缺复核按兼容路径到active
          assertionExcerpt: expect(result.rolledBack.map((entry) => entry.id)).toEqual([failing.id]);
          scenarioKind: recovery
      - id: L3-E4
        from: sweep
        to: transition
        label: 允许尝试晋级
        kind: call
        source:
          path: src/service/sustain/StagingManager.ts
          symbol: StagingManager
          excerpt: const transition = await this.#lifecycle.transition({
        test:
          relation: indirect
          path: test/StagingManager.test.ts
          caseTitle: promotes only due auto-approvable staging recipes through lifecycle events
          anchorSymbol: stagingManager
          assertedBehavior: 真实临时仓储+状态机核对到期自动晋级、publish metadata及事件；未断言中间持久化失败
          assertionExcerpt: expect(promoted?.publishedBy).toBe('StagingManager');
          scenarioKind: positive
      - id: L3-E5
        from: transition
        to: active
        label: 状态转换成功
        kind: call
        source:
          path: src/service/sustain/LifecycleStateMachine.ts
          symbol: LifecycleStateMachine
          excerpt: "'lifecycle-transition'"
        test:
          relation: indirect
          path: test/KnowledgeProductizationLifecycle.test.ts
          caseTitle: does not mutate the DB or emit a transition when the real durable write fails
          anchorSymbol: lifecycle
          assertedBehavior: 真实rename失败阻止DB与event变化，区别成功状态后的其他失败
          assertionExcerpt: expect(eventRepo.getHistory(entry.id)).toEqual([]);
          scenarioKind: negative
      - id: L3-E6
        from: active
        to: metadata
        label: 另一次写入
        kind: state
        source:
          path: src/service/sustain/StagingManager.ts
          symbol: StagingManager
          excerpt: "'staging-publish-metadata'"
        test:
          relation: indirect
          path: test/StagingManager.test.ts
          caseTitle: promotes only due auto-approvable staging recipes through lifecycle events
          anchorSymbol: stagingManager
          assertedBehavior: 真实临时仓储+状态机核对到期自动晋级、publish metadata及事件；未断言中间持久化失败
          assertionExcerpt: expect(promoted?.publishedBy).toBe('StagingManager');
          scenarioKind: positive
      - id: L3-E7
        from: metadata
        to: partial
        label: 写入失败
        kind: recovery
        source:
          path: src/service/sustain/StagingManager.ts
          symbol: StagingManager
          excerpt: "'staging-publish-metadata'"
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: keeps active after a rejected metadata write and the next staging pass cannot repair it
          anchorSymbol: staging
          assertionExcerpt: |-
            expect(observed).toEqual({
                    refused: 1,
                    state: 'active',
                    publisher: null,
                    events: 1,
                    nextPromoted: 0,
                    nextWaiting: 0,
                  });
          assertedBehavior: 状态已写为 active 后，发布信息写入遭拒。下一次暂存扫描不再选中该条目。
          scenarioKind: risk-observed
      - id: L3-E8
        from: fail
        to: transition
        label: 没有完成回退
        kind: call
        source:
          path: src/service/sustain/StagingManager.ts
          symbol: StagingManager
          excerpt: const promoted = await this.#promote(entry);
        test:
          relation: none
          reason: 回退若返回 false 而非抛错，循环仍会尝试晋级，最终结果由当前状态与发布条件决定。
  - id: comparison-pool
    title: 一条新约定究竟和谁比较？
    description: 普通分析会从仓储取样。严格准入由调用方交给顾问已核对的完整集合。两条路线共用评分逻辑，但查询失败与集合不合法会产生不同结果。
    viewType: F1
    nodes:
      - id: comparison-pool-n0
        label: 普通候选
        role: entry
      - id: comparison-pool-n1
        label: 加载可比较的条目
        role: service
      - id: comparison-pool-n2
        label: 按分类查询
        role: store
      - id: comparison-pool-n3
        label: 从四种状态补充
        role: store
      - id: comparison-pool-n4
        label: 最多比较30条
        role: state
      - id: comparison-pool-n5
        label: 已检查的完整集合
        role: boundary
      - id: comparison-pool-n6
        label: 校验条目身份
        role: service
      - id: comparison-pool-n7
        label: 评估价值与重叠
        role: coordinator
      - id: comparison-pool-n8
        label: 记录告警并返回空集合
        role: failure
      - id: comparison-pool-n9
        label: 拒绝本次准入
        role: failure
    edges:
      - id: POOL-01
        from: comparison-pool-n0
        to: comparison-pool-n1
        label: 先读已有知识
        kind: call
        source:
          path: src/service/sustain/ConsolidationAdvisor.ts
          symbol: ConsolidationAdvisor
          excerpt: const dbRelated = await this.#loadRelatedRecipes(candidate);
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: counts pending for ordinary comparison but excludes decaying
          anchorSymbol: advisor
          assertionExcerpt: expect(compared).toEqual(['active', 'evolving', 'pending', 'staging']);
          assertedBehavior: 普通比较能看见待审核、暂存、已发布和演化中条目。
          scenarioKind: observed-boundary
      - id: POOL-02
        from: comparison-pool-n1
        to: comparison-pool-n2
        label: 指定分类
        kind: call
        source:
          path: src/service/sustain/ConsolidationAdvisor.ts
          symbol: ConsolidationAdvisor
          excerpt: const entries = await this.#knowledgeRepo.findAllByLifecyclesAndCategory(
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: counts pending for ordinary comparison but excludes decaying
          anchorSymbol: advisor
          assertionExcerpt: expect(compared).toEqual(['active', 'evolving', 'pending', 'staging']);
          assertedBehavior: 普通比较能看见待审核、暂存、已发布和演化中条目。
          scenarioKind: observed-boundary
      - id: POOL-03
        from: comparison-pool-n2
        to: comparison-pool-n3
        label: 前缀补充后仍不足20条
        kind: call
        source:
          path: src/service/sustain/ConsolidationAdvisor.ts
          symbol: ConsolidationAdvisor
          excerpt: if (results.length < CROSS_DOMAIN_THRESHOLD)
        test:
          relation: none
          reason: 阈值为代码分支，六状态实验只验证比较范围。
      - id: POOL-04
        from: comparison-pool-n1
        to: comparison-pool-n3
        label: 未指定分类
        kind: call
        source:
          path: src/service/sustain/ConsolidationAdvisor.ts
          symbol: ConsolidationAdvisor
          excerpt: const entries = await this.#knowledgeRepo.findAllByLifecycles(COUNTABLE_LIFECYCLES);
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: bounds ordinary scoring after reading all rows and checks the full supplied corpus separately
          anchorSymbol: advisor
          assertionExcerpt: |-
            expect({ loaded, ordinary, strict, additionalReads }).toEqual({
                    loaded: 31,
                    ordinary: 30,
                    strict: 31,
                    additionalReads: 0,
                  });
          assertedBehavior: 无分类时数据库返回 31 条，普通路径比较 30 条，完整集合比较 31 条且不再查询仓储。
          scenarioKind: observed-boundary
      - id: POOL-05
        from: comparison-pool-n2
        to: comparison-pool-n4
        label: 已有足够候选
        kind: data
        source:
          path: src/service/sustain/ConsolidationAdvisor.ts
          symbol: ConsolidationAdvisor
          excerpt: const results = entries.map(toSummary);
        test:
          relation: none
          reason: 此箭头描述分类查询路径，前缀补充也受剩余名额限制。
      - id: POOL-06
        from: comparison-pool-n3
        to: comparison-pool-n4
        label: 截取或补足
        kind: data
        source:
          path: src/service/sustain/ConsolidationAdvisor.ts
          symbol: ConsolidationAdvisor
          excerpt: return entries.slice(0, MAX_CANDIDATES_PER_ANALYSIS).map(toSummary);
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: bounds ordinary scoring after reading all rows and checks the full supplied corpus separately
          anchorSymbol: advisor
          assertionExcerpt: |-
            expect({ loaded, ordinary, strict, additionalReads }).toEqual({
                    loaded: 31,
                    ordinary: 30,
                    strict: 31,
                    additionalReads: 0,
                  });
          assertedBehavior: 无分类时数据库返回 31 条，普通路径比较 30 条，完整集合比较 31 条且不再查询仓储。
          scenarioKind: observed-boundary
      - id: POOL-07
        from: comparison-pool-n4
        to: comparison-pool-n7
        label: 送入普通比较集
        kind: call
        source:
          path: src/service/sustain/ConsolidationAdvisor.ts
          symbol: ConsolidationAdvisor
          excerpt: return this.#analyzeAgainstRelated(candidate, substanceScore, related);
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: bounds ordinary scoring after reading all rows and checks the full supplied corpus separately
          anchorSymbol: advisor
          assertionExcerpt: |-
            expect({ loaded, ordinary, strict, additionalReads }).toEqual({
                    loaded: 31,
                    ordinary: 30,
                    strict: 31,
                    additionalReads: 0,
                  });
          assertedBehavior: 无分类时数据库返回 31 条，普通路径比较 30 条，完整集合比较 31 条且不再查询仓储。
          scenarioKind: observed-boundary
      - id: POOL-08
        from: comparison-pool-n5
        to: comparison-pool-n6
        label: 按已接受集合逐项映射
        kind: binding
        source:
          path: src/service/knowledge/RecipeProductionGateway.ts
          symbol: resolveStrictAdmissionAdvice
          excerpt: corpus.entries.map(strictAcceptedEntryForAdvisor)
        test:
          relation: none
          reason: 对应严格准入流程的真实网关分支。
      - id: POOL-09
        from: comparison-pool-n6
        to: comparison-pool-n7
        label: 直接比较全部输入
        kind: call
        source:
          path: src/service/sustain/ConsolidationAdvisor.ts
          symbol: ConsolidationAdvisor
          excerpt: return this.#analyzeAgainstRelated(candidate, this.#assessSubstance(candidate), [
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: bounds ordinary scoring after reading all rows and checks the full supplied corpus separately
          anchorSymbol: advisor
          assertionExcerpt: |-
            expect({ loaded, ordinary, strict, additionalReads }).toEqual({
                    loaded: 31,
                    ordinary: 30,
                    strict: 31,
                    additionalReads: 0,
                  });
          assertedBehavior: 无分类时数据库返回 31 条，普通路径比较 30 条，完整集合比较 31 条且不再查询仓储。
          scenarioKind: observed-boundary
      - id: POOL-10
        from: comparison-pool-n1
        to: comparison-pool-n8
        label: 仓储读取抛错
        kind: recovery
        source:
          path: src/service/sustain/ConsolidationAdvisor.ts
          symbol: ConsolidationAdvisor
          excerpt: "ConsolidationAdvisor: failed to load recipes:"
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: distinguishes failed ordinary lookup from invalid supplied corpus
          anchorSymbol: advisor
          assertionExcerpt: expect(outcome.action).toBe('create');
          assertedBehavior: 普通读取出错时仍可能建议新建，传入重复身份的完整集合则被拒绝。
          scenarioKind: risk-observed
      - id: POOL-11
        from: comparison-pool-n8
        to: comparison-pool-n7
        label: 仍评估候选本身
        kind: data
        source:
          path: src/service/sustain/ConsolidationAdvisor.ts
          symbol: ConsolidationAdvisor
          excerpt: if (related.length === 0) {
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: distinguishes failed ordinary lookup from invalid supplied corpus
          anchorSymbol: advisor
          assertionExcerpt: expect(outcome.action).toBe('create');
          assertedBehavior: 普通读取出错时仍可能建议新建，传入重复身份的完整集合则被拒绝。
          scenarioKind: risk-observed
      - id: POOL-12
        from: comparison-pool-n6
        to: comparison-pool-n9
        label: 空身份或重复ID
        kind: boundary
        source:
          path: src/service/sustain/ConsolidationAdvisor.ts
          symbol: ConsolidationAdvisor
          excerpt: throw new Error('STRICT_CONSOLIDATION_CORPUS_INVALID');
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: distinguishes failed ordinary lookup from invalid supplied corpus
          anchorSymbol: advisor
          assertionExcerpt: expect(outcome.action).toBe('create');
          assertedBehavior: 普通读取出错时仍可能建议新建，传入重复身份的完整集合则被拒绝。
          scenarioKind: risk-observed
  - id: proposal-budget
    title: 为什么待定提案没有被清理？
    description: 给 checkAndExecute 传入上限时，观察中的提案先占用扫描名额。剩下的名额才用于检查待定提案。读到一条和执行一条是两个计数。
    viewType: F1
    nodes:
      - id: proposal-budget-n0
        label: 本轮扫描上限
        role: entry
      - id: proposal-budget-n1
        label: 先取观察中的提案
        role: store
      - id: proposal-budget-n2
        label: 检查是否可评估
        role: service
      - id: proposal-budget-n3
        label: 跳过或继续等待
        role: state
      - id: proposal-budget-n4
        label: 评估提案
        role: service
      - id: proposal-budget-n5
        label: 按读回行数扣减
        role: coordinator
      - id: proposal-budget-n6
        label: 查询待定提案
        role: store
      - id: proposal-budget-n7
        label: 标记过期
        role: state
    edges:
      - id: SWEEP-01
        from: proposal-budget-n0
        to: proposal-budget-n1
        label: 按提案时间从早到晚
        kind: call
        source:
          path: src/service/sustain/ProposalExecutor.ts
          symbol: ProposalExecutor
          excerpt: "this.#repo.find({ status: 'observing', limit: remaining, oldestFirst: true });"
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: charges an unripe observing row against the pending expiry budget
          anchorSymbol: executor
          assertionExcerpt: |-
            expect(observed).toEqual({
                    skipped: 1,
                    firstExpired: 0,
                    afterOne: 'pending',
                    secondExpired: 1,
                    afterTwo: 'expired',
                  });
          assertedBehavior: 未到观察期的提案也会耗用扫描额度，额度扩大后才处理旧待定提案。
          scenarioKind: observed-boundary
      - id: SWEEP-02
        from: proposal-budget-n1
        to: proposal-budget-n2
        label: 逐条检查
        kind: call
        source:
          path: src/service/sustain/ProposalExecutor.ts
          symbol: ProposalExecutor
          excerpt: for (const proposal of observing) {
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: charges an unripe observing row against the pending expiry budget
          anchorSymbol: executor
          assertionExcerpt: |-
            expect(observed).toEqual({
                    skipped: 1,
                    firstExpired: 0,
                    afterOne: 'pending',
                    secondExpired: 1,
                    afterTwo: 'expired',
                  });
          assertedBehavior: 未到观察期的提案也会耗用扫描额度，额度扩大后才处理旧待定提案。
          scenarioKind: observed-boundary
      - id: SWEEP-03
        from: proposal-budget-n2
        to: proposal-budget-n3
        label: 观察期还没结束
        kind: state
        source:
          path: src/service/sustain/ProposalExecutor.ts
          symbol: ProposalExecutor
          excerpt: if (Date.now() - proposal.proposedAt < windowMs) {
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: charges an unripe observing row against the pending expiry budget
          anchorSymbol: executor
          assertionExcerpt: |-
            expect(observed).toEqual({
                    skipped: 1,
                    firstExpired: 0,
                    afterOne: 'pending',
                    secondExpired: 1,
                    afterTwo: 'expired',
                  });
          assertedBehavior: 未到观察期的提案也会耗用扫描额度，额度扩大后才处理旧待定提案。
          scenarioKind: observed-boundary
      - id: SWEEP-04
        from: proposal-budget-n2
        to: proposal-budget-n4
        label: 通过时间检查
        kind: call
        source:
          path: src/service/sustain/ProposalExecutor.ts
          symbol: ProposalExecutor
          excerpt: await this.#processExpiredProposal(proposal, result);
        test:
          relation: none
          reason: 观察期结束后继续评估，尚未承诺执行。
      - id: SWEEP-05
        from: proposal-budget-n1
        to: proposal-budget-n5
        label: 整批返回数含跳过项
        kind: data
        source:
          path: src/service/sustain/ProposalExecutor.ts
          symbol: ProposalExecutor
          excerpt: remaining -= observing.length;
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: charges an unripe observing row against the pending expiry budget
          anchorSymbol: executor
          assertionExcerpt: |-
            expect(observed).toEqual({
                    skipped: 1,
                    firstExpired: 0,
                    afterOne: 'pending',
                    secondExpired: 1,
                    afterTwo: 'expired',
                  });
          assertedBehavior: 未到观察期的提案也会耗用扫描额度，额度扩大后才处理旧待定提案。
          scenarioKind: observed-boundary
      - id: SWEEP-06
        from: proposal-budget-n5
        to: proposal-budget-n6
        label: 用剩余名额扫描
        kind: call
        source:
          path: src/service/sustain/ProposalExecutor.ts
          symbol: ProposalExecutor
          excerpt: "this.#repo.find({ status: 'pending', limit, oldestFirst: true });"
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: charges an unripe observing row against the pending expiry budget
          anchorSymbol: executor
          assertionExcerpt: |-
            expect(observed).toEqual({
                    skipped: 1,
                    firstExpired: 0,
                    afterOne: 'pending',
                    secondExpired: 1,
                    afterTwo: 'expired',
                  });
          assertedBehavior: 未到观察期的提案也会耗用扫描额度，额度扩大后才处理旧待定提案。
          scenarioKind: observed-boundary
      - id: SWEEP-07
        from: proposal-budget-n6
        to: proposal-budget-n7
        label: 超过14天
        kind: transition
        source:
          path: src/domain/evolution/EvolutionPolicy.ts
          symbol: EvolutionPolicy
          excerpt: return now - proposedAt > PENDING_EXPIRY_DAYS * 24 * 60 * 60 * 1000;
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: charges an unripe observing row against the pending expiry budget
          anchorSymbol: executor
          assertionExcerpt: |-
            expect(observed).toEqual({
                    skipped: 1,
                    firstExpired: 0,
                    afterOne: 'pending',
                    secondExpired: 1,
                    afterTwo: 'expired',
                  });
          assertedBehavior: 未到观察期的提案也会耗用扫描额度，额度扩大后才处理旧待定提案。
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
    refusedTest:
      path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
      symbol: records executed for a failed ordinary content write while the old clause survives
      start: 274
      end: 304
      match: "dbKeptOld: true"
      relation: indirect
    applyGate:
      path: src/service/sustain/ProposalExecutor.ts
      symbol: ProposalExecutor
      start: 466
      end: 475
      match: evolving
    applyResult:
      path: src/service/sustain/ProposalExecutor.ts
      symbol: ProposalExecutor
      start: 485
      end: 497
      match: patchResult?.success
    trap:
      path: src/service/sustain/ProposalExecutor.ts
      symbol: ProposalExecutor
      start: 769
      end: 776
      match: return null
    applyWrite:
      path: src/service/knowledge/persistKnowledgeUpdate.ts
      symbol: persistKnowledgeUpdate
      start: 36
      end: 48
      match: commitKnowledgeWrite
    endPatched:
      path: src/service/sustain/ProposalExecutor.ts
      symbol: ProposalExecutor
      start: 512
      end: 519
      match: markExecuted
    sourceWrite:
      path: src/service/sustain/ContentPatcher.ts
      symbol: ContentPatcher
      start: 464
      end: 475
      match: deleteByRecipeId
    sourceClear:
      path: src/service/sustain/ContentPatcher.ts
      symbol: ContentPatcher
      start: 462
      end: 466
      match: deleteByRecipeId
    evolve:
      path: src/service/sustain/LifecycleStateMachine.ts
      symbol: LifecycleStateMachine
      start: 194
      end: 208
      match: lifecycle-transition
    scan:
      path: src/service/sustain/StagingManager.ts
      symbol: StagingManager.checkAndPromote
      start: 140
      end: 150
      match: findAllByLifecycles
    review:
      path: src/service/sustain/StagingManager.ts
      symbol: StagingManager
      start: 176
      end: 196
      match: "#promote"
    promote:
      path: src/service/sustain/StagingManager.ts
      symbol: StagingManager
      start: 348
      end: 362
      match: grace-period-expire
    publisher:
      path: src/service/sustain/StagingManager.ts
      symbol: StagingManager
      start: 365
      end: 378
      match: staging-publish-metadata
    stageTest:
      path: test/StagingManager.test.ts
      symbol: promotes only due auto-approvable staging recipes through lifecycle events
      start: 73
      end: 87
      match: publishedBy
      relation: indirect
  groups:
    - id: proposal
      label: 提案执行
      question: 提案已执行，超时真的改成 5 秒了吗？
      subject: 固定同一条已发布的请求约定 K-05，旧条款只要求设置超时。宿主接入文件端口，假定两次状态转换均成功。
      axes:
        - 提案来源
        - 修改内容
        - 故障点
      fields:
        - - file
          - Markdown 条款
          - sourceFile · doClause
          - 旧条款
        - - db
          - 数据库条款
          - knowledge_entries.doClause
          - 旧条款
        - - refs
          - 来源引用
          - recipe_source_refs
          - 未验证
        - - state
          - 条目状态
          - lifecycle
          - active
        - - proposal
          - 提案状态
          - evolution_proposals.status
          - observing
        - - public
          - 对外可见性
          - 宿主按 ID 实读
          - 未验证
      contract: "@alembic/core/sustain · ProposalExecutor 通过构造参数取得补丁服务。手工入口 executeOne(id) 接收提案 ID，返回 executed、rejected、skipped
        清单。未切换公开路由，是否可检索还需查读方。"
      steps:
        PR-01:
          edge: PR-01
          actor: ProposalExecutor
          action: 进入演化
          rule: 更新判定通过，状态机同意从 active 转为 evolving。
          result: 保留旧条款，先保存演化状态。
          changes:
            state: evolving
          source: applyGate
        PR-02:
          edge: PR-02
          actor: ProposalExecutor
          action: 调用补丁
          rule: 第 35 行只导入类型。这里通过注入实例调用 applyProposal。
          result: 调用开始，尚无补丁结果。
          changes: {}
          source: PR-02
        file-refused:
          edge: PR-04
          actor: 文件端口
          action: 拒写新条款
          rule: 只在 doClause 等于新条款时返回 null，状态写入仍可成功。
          result: 正文写入被拒，本次补丁的数据库回调未执行。
          changes:
            file: 拒写 · 保留旧条款
            db: 未写入 · 旧条款
            refs: 未验证
          source: applyWrite
        PR-04:
          edge: PR-04
          actor: ProposalExecutor
          action: 捕获异常
          rule: "补丁抛错时 #tryApplyPatch 记录告警并返回 null。"
          result: 空结果无法说明此前写入是否成立。
          changes: {}
          source: trap
        PR-05:
          edge: PR-05
          actor: 状态机
          action: 恢复已发布
          rule: 无成功补丁，执行器申请 active。这里假定检索就绪检查和持久化均通过。
          result: 状态写回 active，没有回滚正文或重建来源。
          changes:
            state: active · 已恢复
          source: applyResult
        PR-06:
          edge: PR-06
          actor: ProposalExecutor
          action: 登记执行
          rule: 非合并更新允许跳过，恢复成功后调用 markExecuted。
          result: 记录 patch skipped。清单中出现该提案。
          changes:
            proposal: executed
          source: PR-06
        file:
          edge: PR-02
          actor: ContentPatcher
          action: 保存新条款
          rule: 结构化 changes 有效。文件端口先接收合并后的条目。
          result: Markdown 写入 5 秒条款，等待提交条目。
          changes:
            file: 已写入 · 5 秒
          source: applyWrite
        save:
          edge: PR-02
          actor: 知识仓储
          action: 提交条目
          rule: 文件操作返回成功后调用 repository.update。假定读回 ID 匹配。
          result: 数据库条款已改，来源桥表还需单独核对。
          changes:
            db: 已提交 · 5 秒
          source: save
        done:
          edge: PR-03
          actor: ContentPatcher
          action: 补丁返回成功
          rule: 条款写入完成，未遇到后续来源异常。只改正文时仍可能重写来源桥表，旧来源还有保留分支。
          result: 返回字段集合和前后快照。桥表内容未作逐行断言。
          changes:
            refs: 未验证
          source: save
        PR-03:
          edge: PR-03
          actor: 状态机
          action: 转入暂存
          rule: patchResult.success 为真，执行器请求 staging。
          result: 条目进入暂存。公开可见性仍要独立验证。
          changes:
            state: staging · 待复核
          source: applyResult
        PR-09:
          edge: PR-09
          actor: ProposalExecutor
          action: 登记字段
          rule: 状态转换成功后写入 patched 字段清单。
          result: 提案处理结束。未执行公开切换。
          changes:
            proposal: executed
          source: endPatched
        delete:
          edge: PR-02
          actor: 来源仓储
          action: 删除旧引用
          rule: 显式修改 sourceRefs。新来源已随 reasoning.sources 保存，桥表按 ID 先删除旧行。
          result: 旧行已删除，逐条重建尚未完成。
          changes:
            refs: 旧行已删除
          source: sourceClear
        bridge:
          edge: PR-04
          actor: 来源仓储
          action: 写入中断
          rule: 假定旧行删除成功，某次 upsert 抛错。
          result: 桥表可能为空或只有部分新行，条款已写入。
          changes:
            refs: 空或部分新行 · 推导
          source: sourceWrite
        skip:
          edge: PR-07
          actor: ContentPatcher
          action: 跳过空补丁
          rule: 没有 suggestedChanges 时直接返回 skipped，未走正文持久化。
          result: 条款沿用旧值。
          changes:
            file: 未写入 · 旧条款
            db: 未写入 · 旧条款
            refs: 未验证
          source: skip
        PR-07:
          edge: PR-07
          actor: 状态机
          action: 恢复已发布
          rule: 跳过补丁后申请 active，按本组前提转换成功。
          result: 已恢复 active。接下来按提案来源分别处理。
          changes:
            state: active · 已恢复
          source: applyResult
        PR-08:
          edge: PR-08
          actor: ProposalExecutor
          action: 拒绝合并
          rule: source 为 consolidation 且补丁没有实质效果。
          result: 拒绝合并，保留原内容。
          changes:
            proposal: rejected
        bridge-ok:
          edge: PR-03
          actor: 来源仓储
          action: 逐行写入
          rule: 显式更新来源，假定本次全部 upsert 成功。
          result: 桥表已按目标列表写入，补丁返回成功。
          changes:
            refs: 已写入新集合 · 推导
          source: sourceWrite
      cases:
        - id: refused
          title: 文件拒写
          inputs:
            - 普通更新
            - 仅 5 秒条款
            - 文件返回 null
          path:
            - PR-01
            - PR-02
            - file-refused
            - PR-04
            - PR-05
            - PR-06
          final: 提案已执行，文件和库仍是旧条款。
          returned: executed.length = 1
          remains: 状态恢复不等于内容恢复。先排除拒写原因，重新核对原条款再决定是否另提修改。
          route: refused
          against: changed
          recover: PR-05
          assertion: refusedTest
          boundary: V11-C 只在新条款落盘时拒写一次。回读确认 executed、active 和两份旧条款。没有读取来源桥表，也没有验证检索或公开可见性。
        - id: changed
          title: 正常执行
          inputs:
            - 普通更新
            - 仅 5 秒条款
            - 无
          path:
            - PR-01
            - PR-02
            - file
            - save
            - done
            - PR-03
            - PR-09
          final: 两份正文都改为 5 秒，条目进入暂存。
          returned: executed · patched
          remains: 需复核暂存结果。这里不推断发布或检索已经完成。
          route: changed
          against: refused
          boundary: 固定 5 秒为教学推演。相邻单测用另一份正文与来源补丁，显式同步后才核对新正文和来源，不证明此处全链。
        - id: with-refs
          title: 正文和来源成功
          inputs:
            - 普通更新
            - 5 秒条款及来源
            - 无
          path:
            - PR-01
            - PR-02
            - file
            - save
            - delete
            - bridge-ok
            - PR-03
            - PR-09
          final: 正文与来源都已写入，仍需复核暂存条目。
          returned: executed · patched
          remains: 先读回条目中的 reasoning.sources 和来源表，再核对状态。
          against: refs
          assertion: patchTest
          boundary: 相邻单测在显式同步及来源调和后核对新正文和引用；没有在桥表写入刚完成时检查所有字段。
        - id: refs
          title: 来源更新中断
          inputs:
            - 普通更新
            - 5 秒条款及来源
            - 桥表 upsert 抛错
          path:
            - PR-01
            - PR-02
            - file
            - save
            - delete
            - bridge
            - PR-04
            - PR-05
            - PR-06
          final: 两份正文已更新，来源引用可能不全。
          returned: executed · 条件推导
          remains: 先对照 reasoning.sources 和桥表。恢复 active 不会自动重放失败的 upsert。
          route: refs
          against: with-refs
          recover: PR-05
          boundary: 仅源码推导。没有注入来源更新中断的逐项断言。不得用文件拒写的 V11-C 或成功同步用例代替。
        - id: noop
          title: 普通无改动
          inputs:
            - 普通更新
            - 无有效修改
            - 无
          path:
            - PR-01
            - PR-02
            - skip
            - PR-07
            - PR-06
          final: 沿用旧条款，普通更新仍可登记为已执行。
          returned: executed · skipped
          remains: 没有可恢复的新正文，需要提供有效的结构化补丁。
          route: noop
          against: merge
          recover: PR-07
        - id: merge
          title: 合并无改动
          inputs:
            - 合并
            - 无有效修改
            - 无
          path:
            - PR-01
            - PR-02
            - skip
            - PR-07
            - PR-08
          final: 同一条款无改动，合并被拒。
          returned: rejected
          remains: 合并必须产生实质修改。单测核对状态，正文沿用旧值来自跳过逻辑。
          route: merge
          against: noop
          recover: PR-07
    - id: publish
      label: 发布信息
      question: 已经是 active，下一轮会补上发布人吗？
      subject: 固定已到期、允许自动晋级、没有失败复核的暂存条目。状态转换和发布字段分两次保存。这里观察单条维护，独立于严格生产。
      axes:
        - 第二次写入
      fields:
        - - state
          - 条目状态
          - lifecycle
          - staging
        - - by
          - 发布人
          - publishedBy
          - 未设置
        - - time
          - 发布时间
          - publishedAt
          - 未验证
        - - event
          - 状态事件
          - events
          - 本次尚无
        - - next
          - 下轮暂存扫描
          - checkAndPromote
          - 尚未执行
      contract: "@alembic/core/sustain · StagingManager.checkAndPromote 只扫描 staging。状态机完成 active 转换后，再保存 publishedAt、publishedBy 和空的
        stagingDeadline。该扫描不负责修复已经离开 staging 的条目。"
      steps:
        check:
          edge: L3-E2
          actor: 暂存管理器
          action: 选择到期项
          rule: 只扫描暂存集合，按期限、自动标志和复核结果选路。
          result: 条目进入晋级路径。
          changes: {}
          source: scan
        L3-E4:
          edge: L3-E4
          actor: 状态机
          action: 申请晋级
          rule: 存在状态机且允许转到 active。
          result: 本例通过状态校验。
          changes: {}
          source: promote
        L3-E5:
          edge: L3-E5
          actor: 状态机
          action: 保存状态
          rule: 先持久化 lifecycle 和统计信息，再记录状态事件。
          result: 条目已经是 active，发布字段仍待第二次写入。
          changes:
            state: active · 已写入
            event: 已记录 1 次
          source: evolve
        L3-E7:
          edge: L3-E7
          actor: 暂存管理器
          action: 发布信息拒写
          rule: 在 publishedBy 为 StagingManager 时拒绝一次文件写入。
          result: 第二次写入抛错，先前的状态转换不撤销。
          changes:
            by: null · 未写入
            time: 未单独验证
          source: publisher
        rescan:
          edge: L3-E2
          actor: 后续扫描
          action: 只查暂存集合
          rule: 解除故障后再次调用 checkAndPromote。
          result: 已是 active 的条目不在本轮集合，晋级和等待均为零。
          changes:
            next: 排除 · 已非暂存
          source: scan
        L3-E6:
          edge: L3-E6
          actor: 暂存管理器
          action: 保存发布信息
          rule: 第二次写入成功。
          result: 记录发布人、时间并清空暂存期限。
          changes:
            by: StagingManager
            time: 已写入 · 秒级
          source: publisher
      cases:
        - id: metadata
          title: 发布信息拒写
          inputs:
            - 文件拒写
          path:
            - check
            - L3-E4
            - L3-E5
            - L3-E7
            - rescan
          final: 状态保留，发布人为空。重扫没有补上。
          returned: 抛错 · 下轮 promoted = 0
          remains: 需按 ID 独立核对并修复缺失发布信息。重复暂存扫描不会覆盖 active。
          against: ok
          recover: rescan
          assertion: L3-E7
          run: V11-B
          boundary: V11-B 核对 active、publisher 为 null、事件 1 次及下一轮两个计数。没有直接断言发布时间。
        - id: ok
          title: 发布信息成功
          inputs:
            - 正常写入
          path:
            - check
            - L3-E4
            - L3-E5
            - L3-E6
          final: 状态和发布人均已写入，期限清空。
          returned: promoted · 当前条目
          remains: 可以重读 publishedBy 与 publishedAt，两者都不能证明公开路由已切换。
          against: metadata
          assertion: stageTest
          boundary: 暂存管理器用例检查到期自动晋级、active、发布时间和发布人。独立于 V11-B 的故障夹具。
readingLab:
  title: "提案已执行，超时真的改成 5 秒了吗？"
  record: "提案、知识条目和正文分开保存。示例从已发布的旧约定开始，假定状态转换成功，文件端口已接入。"
  contract: "宿主通过 @alembic/core/sustain 给 ProposalExecutor 注入状态机和补丁服务。executeOne 接收提案 ID，返回执行或拒绝清单。要确认正文，仍需按条目 ID 回读。"
  rows: [["提案","待处理","proposalRepo.findById"],["知识条目","active","knowledge_entries.lifecycle"],["Markdown","旧条款","sourceFile 里的条款"],["数据库","旧条款","knowledge_entries.doClause"],["来源引用","原有集合","recipe_source_refs"]]
  citations:
    save:
      path: "src/service/sustain/ContentPatcher.ts"
      symbol: "ContentPatcher.#persistRecipe"
      start: 426
      end: 444
      match: "await persistKnowledgeUpdate("
    bridge:
      path: "src/service/sustain/ContentPatcher.ts"
      symbol: "ContentPatcher.#persistRecipe"
      start: 462
      end: 475
      match: "this.#sourceRefRepo.upsert("
    skip:
      path: "src/service/sustain/ContentPatcher.ts"
      symbol: "ContentPatcher.applyProposal"
      start: 126
      end: 130
      match: "No suggestedChanges in proposal evidence"
    patchTest:
      path: "test/KnowledgeProductizationLifecycle.test.ts"
      symbol: "persists patched content and authoritative reasoning sources through sync and reconciliation"
      start: 296
      end: 308
      match: "expect(refreshed.content.markdown)"
      relation: "direct"
    skipTest:
      path: "test/unit/ContentPatcher.test.ts"
      symbol: "skips when no suggestedChanges in evidence"
      start: 336
      end: 340
      match: "expect(result.skipped).toBe(true)"
      relation: "direct"
    mergeTest:
      path: "test/ProposalExecutorBounding.test.ts"
      symbol: "U5 #3 退伪成功：consolidation 提案空 suggestedChanges → rejected（非 executed+reverted）"
      start: 370
      end: 374
      match: "expect(proposalRepo.findById"
      relation: "indirect"
  routes:
    - id: "refused"
      title: "文件拒写"
      answer: "提案已执行，文件和数据库都还是旧条款。"
      path: [["PR-01","进入演化"],["PR-02","调用补丁"],["PR-04","捕获异常"],["PR-05","恢复已发布"],["PR-06","记录已执行"]]
      values: ["executed · 已执行","active · 已恢复","旧条款","旧条款","未观测"]
      stop: "写入被拒后，执行器恢复 active，并记录跳过补丁。"
      check: "比对同一 ID 的 sourceFile 和 doClause，排除文件拒写原因后再决定是否重提。"
      boundary: "V11-C 只拒绝一次新条款持久化。实验断言提案、状态与两份正文，未查来源表。"
      assertion: "PR-04"
      run: "V11-C"
      compare: "PR-04"
    - id: "changed"
      title: "正文写入成功"
      answer: "补丁和状态转换都成功，条目进入暂存，等待复核。"
      path: [["PR-01","进入演化"],["PR-02","调用补丁"],["save","写入正文"],["PR-03","进入暂存"],["PR-09","记录改动"]]
      values: ["executed · 记录字段","staging · 暂存","5 秒条款","5 秒条款","按补丁核对来源"]
      stop: "写入补丁并成功转到 staging 后，执行器记录改过的字段。"
      check: "先读暂存文件和数据库条款，再读暂存期限。明确修改来源时，还要核对 reasoning.sources 和桥表。"
      boundary: "5 秒是教学值。测试直接验证另一份补丁在同步后保留新正文和来源，未覆盖本例全部执行步骤。"
      assertion: "patchTest"
      compare: "PR-09"
    - id: "noop"
      title: "普通更新无改动"
      answer: "没有可应用的修改，普通更新仍可记为已执行。"
      path: [["PR-01","进入演化"],["PR-02","调用补丁"],["skip","跳过空补丁"],["PR-07","恢复已发布"],["PR-06","记录已执行"]]
      values: ["executed · 跳过补丁","active · 已恢复","旧条款","旧条款","补丁未触及"]
      stop: "缺少 suggestedChanges，补丁服务直接返回 skipped。状态恢复后，执行器写入提案结果。"
      check: "按 ID 查跳过原因。若仍需要 5 秒，先准备结构化修改，不能凭 executed 推断条款已生效。"
      boundary: "单测只直接断言补丁跳过。普通更新的最终标记由执行器源码说明，文件拒写实验属于另一条件。"
      assertion: "skipTest"
      compare: "PR-06"
    - id: "merge"
      title: "合并无改动"
      answer: "合并必须改动内容。没有有效补丁时，提案被拒绝。"
      path: [["PR-01","进入演化"],["PR-02","调用补丁"],["skip","跳过空补丁"],["PR-07","恢复已发布"],["PR-08","拒绝合并"]]
      values: ["rejected · 已拒绝","active · 已恢复","旧条款（推演）","旧条款（推演）","补丁未触及"]
      stop: "状态机先让条目回到 active，执行器再拒绝这份合并。"
      check: "核对合并证据与 suggestedChanges，补齐有效改动后再评审。"
      boundary: "观察期扫描用例核对 rejected 和 active，没有逐字读回两份正文。"
      assertion: "mergeTest"
      compare: "PR-08"
    - id: "refs"
      title: "来源写入中断"
      answer: "正文可能已经变成 5 秒，来源表仍可能缺行。"
      path: [["PR-02","调用补丁"],["save","正文已保存"],["bridge","来源写入中断"],["PR-04","捕获异常"],["PR-05","恢复已发布"],["PR-06","记已执行"]]
      values: ["executed（条件成立时）","active · 假定恢复成功","5 秒（已写）","5 秒（已提交）","空或仅部分新行"]
      stop: "假定普通更新显式修改来源。条目保存、旧引用删除都已成功，随后某次 upsert 抛错。执行器取得空结果并尝试恢复 active。"
      check: "分别读回 Markdown、doClause、reasoning.sources 和桥表，先找出缺失来源。不要用再次写正文代替核对来源。"
      boundary: "仅源码推演。未注入来源写入故障，V11-C 和正常同步用例都不能证明这个分支的最终库值。"
dependencyGuide:
  title: 谁受理提案，谁改正文？
  lead: 网关受理提案，执行器处理已存提案。两者都依赖状态机，执行器另从宿主取得正文补丁服务。
  authority: 从 ProposalExecutor 读更新分支。ContentPatcher 处理正文，LifecycleStateMachine 校验并持久化状态。ConsolidationAdvisor 取候选、算相似度，只给出建议。网关与执行器通过提案记录交接，图上没有直接导入线。
  failure: 补丁抛错时执行器可把结果视为空。普通更新可能恢复已发布并记为已执行，合并无改动则拒绝。先按条目 ID 读回正文与状态，再决定是否重试。
  proof: [proposal-update-and-failure/PR-02, proposal-update-and-failure/PR-04, proposal-update-and-failure/PR-08, comparison-pool/POOL-02]
  files:
    src/service/sustain/ProposalExecutor.ts: [entry, 执行提案, entry]
    src/service/sustain/LifecycleStateMachine.ts: [store, 校验并写入状态, main]
    src/service/sustain/ContentPatcher.ts: [store, 应用正文补丁, main]
    src/service/sustain/ProposalGateway.ts: [entry, 受理提案, main]
    src/service/sustain/StagingManager.ts: [store, 处理暂存到期, more]
    src/service/sustain/RecipeImpactPlanner.ts: [service, 评估影响范围, main]
    src/service/sustain/ConsolidationAdvisor.ts: [service, 给出融合建议, main]
    src/domain/knowledge/Lifecycle.ts: [domain, 生命周期规则, main]
    src/domain/similarity/RecipeSimilarity.ts: [domain, 计算相似度, main]
    src/infrastructure/logging/Logger.ts: [shared, 记录日志, more]
dependencySelection:
  - src/service/sustain/ProposalExecutor.ts
  - src/service/sustain/LifecycleStateMachine.ts
  - src/service/sustain/ContentPatcher.ts
  - src/service/sustain/ProposalGateway.ts
  - src/service/sustain/StagingManager.ts
  - src/service/sustain/RecipeImpactPlanner.ts
  - src/service/sustain/ConsolidationAdvisor.ts
  - src/domain/knowledge/Lifecycle.ts
  - src/domain/similarity/RecipeSimilarity.ts
  - src/infrastructure/logging/Logger.ts
sourceFingerprint: d0c716ef307f0066f1375848622142b9da1ef2611d14d9b1155c6b823cc6b494
contextFingerprint: 9a71474aad58e128e2cbf3a8064f657760f3d58a998581a9c01655ab8494e26f
moduleDetails:
  - name: 生命周期合法转移与readiness
    entry:
      path: src/service/sustain/LifecycleStateMachine.ts
      symbol: LifecycleStateMachine
      excerpt: if (!isValidTransition(fromState, targetState)) {
    input: recipeId/targetState/trigger/evidence
    output: success/fromState/toState/event或错误详情
    calls: knowledgeRepo.findById；isValidTransition；retrievalReadinessEvaluator；persistKnowledgeUpdate
    sideEffects: 状态与时钟文件优先提交；之后审计event/发signal
    limits: 活跃readiness失败不回退直接updateLifecycle；事件对象返回不证明eventRepo已写成功。
    id: M14-01
    aliases:
      - 生命周期合法转移与readiness
    graphRefs:
      - r3-staging-two-phase-effects
    failureRefs:
      - L3-ILLEGAL
      - L3-READINESS
      - L3-AUDIT
    apiRefs:
      - .
      - ./evolution
      - ./sustain
  - name: staging进入与复核记录
    entry:
      path: src/service/sustain/StagingManager.ts
      symbol: StagingManager
      excerpt: "'staging-review'"
    input: pending条目/grace，或staging条目的pass/fail/reviewer/notes
    output: enter/recordReview布尔结果与可读复核队列
    calls: persistKnowledgeUpdate；getStagingReviewSync；listReviewQueue
    sideEffects: deadline与stats.stagingReview持久化、lifecycle信号
    limits: Core只登记宿主结论；不自行读代码证明断言。队列limit先施加再过滤已review项。
    id: M14-02
    aliases:
      - staging进入与复核记录
    graphRefs: []
    failureRefs: []
    apiRefs:
      - .
      - ./evolution
      - ./sustain
  - name: 到期晋级与发布元数据
    entry:
      path: src/service/sustain/StagingManager.ts
      symbol: StagingManager
      excerpt: const transition = await this.#lifecycle.transition({
    input: 到期autoApprovable条目及可选lifecycle端口
    output: promoted/rolledBack/waiting集合
    calls: rollback；#promote；LifecycleStateMachine.transition；persistKnowledgeUpdate
    sideEffects: 先转active，再单独写publishedAt/publishedBy/清deadline
    limits: 两段写入非原子；未配置状态机只能waiting；缺复核仍遵循既有自动晋级兼容语义。
    id: M14-03
    aliases:
      - 到期晋级与发布元数据
    graphRefs:
      - r3-staging-two-phase-effects
    failureRefs:
      - L3-REVIEW-FAIL
      - L3-NO-EXECUTOR
      - L3-PUBLISH-METADATA
    apiRefs:
      - .
      - ./evolution
      - ./sustain
  - name: 中间态timeout扫描
    entry:
      path: src/service/sustain/LifecycleStateMachine.ts
      symbol: LifecycleStateMachine
      excerpt: const entries = await this.#knowledgeRepo.findAllByLifecycles([state], remaining);
    input: 可选cap与当前时间
    output: checked与timedOut列表
    calls: findAllByLifecycles；transition
    sideEffects: evolving超7天尝试active；pending/decaying超30天尝试deprecated
    limits: 按扫描行数而非成功转移数消耗共享cap；staging不在该路径；不会自行调度下一tick。
    id: M14-04
    aliases:
      - 中间态timeout扫描
    graphRefs:
      - proposal-budget
    failureRefs:
      - L3-CAP
    apiRefs:
      - .
      - ./evolution
      - ./sustain
  - name: 提案补丁与维护恢复边界
    entry:
      path: src/service/sustain/ProposalExecutor.ts
      symbol: ProposalExecutor
      excerpt: return await this.#contentPatcher.applyProposal(proposal, patchSource);
    input: proposal与metrics/策略
    output: executed/rejected/expired/skipped
    calls: "#gateUpdate；lifecycle.transition；ContentPatcher.applyProposal"
    sideEffects: 修改知识、proposal状态与关系
    limits: 保留R09：#tryApplyPatch吞异常返回null，普通update可能回active并executed；新生命周期图不能覆盖这个已知问题。
    id: M14-05
    aliases:
      - 提案补丁与维护恢复边界
    graphRefs:
      - proposal-update-and-failure
    failureRefs:
      - F14-PATCH-REFUSED
    apiRefs:
      - .
      - ./evolution
      - ./sustain
  - id: M14-06
    name: 比较集与融合建议
    entry:
      path: src/service/sustain/ConsolidationAdvisor.ts
      symbol: ConsolidationAdvisor
      excerpt: const dbRelated = await this.#loadRelatedRecipes(candidate);
    input: 普通候选、可选会话条目，或调用方已经检查的完整集合
    output: 新建、合并、重组或内容不足的建议，可能要求语义复核
    calls: 普通入口读取仓储并按 ID 合并。严格入口校验输入。两者共用内容评估和相似度计算。
    sideEffects: 普通入口读取已有条目。顾问本身不落库，也不执行合并。
    limits: 30 是普通路径的比较规模。无分类时先读库再截取。严格集合不套用这个限制。
    graphRefs:
      - comparison-pool
    failureRefs:
      - F14-POOL-READ
    apiRefs:
      - ./evolution
    aliases: []
  - id: M14-07
    name: 观察期与过期清理共享预算
    entry:
      path: src/service/sustain/ProposalExecutor.ts
      symbol: ProposalExecutor
      excerpt: "this.#repo.find({ status: 'observing', limit: remaining, oldestFirst: true });"
    input: 可选 cap、提案状态、提案创建时间与风险等级
    output: 分别返回已执行、拒绝、过期以及跳过的提案
    calls: 先读取观察中记录，再把本轮剩余名额传给待定清理。
    sideEffects: 可能调用知识状态机、修改正文、记录提案结局或标记过期。
    limits: 本轮扫描名额不是保证完成的任务数。人工入口和订阅信号另有执行条件。
    graphRefs:
      - proposal-budget
    failureRefs:
      - F14-PROPOSAL-BUDGET
    apiRefs:
      - ./evolution
    aliases: []
failureModes:
  - id: L3-ILLEGAL
    trigger: 实体不存在或from→to不在六态表
    remainingState: 原持久状态不变
    automaticAction: 返回success=false与错误，不写新状态
    explicitRecovery: 宿主重读当前状态并选择合法迁移；不得直接改DB绕过
    stopCondition: 停止本次transition，非自动重试
    source:
      path: src/service/sustain/LifecycleStateMachine.ts
      symbol: LifecycleStateMachine
      excerpt: "error: `Invalid transition: ${fromState} → ${targetState}`,"
    test:
      relation: none
      reason: 本次未绑定该负例的精确case，不借其他状态正例替代。
    aliases:
      - l3-illegal--实体不存在或fromto不在六态表
    moduleRefs:
      - M14-01
    graphRefs:
      - r3-staging-two-phase-effects
    apiRefs:
      - .
      - ./evolution
      - ./sustain
  - id: L3-READINESS
    trigger: 非guard知识转active时readiness.ready=false
    remainingState: 候选/中间态仍保留
    automaticAction: 返回失败与readiness详情
    explicitRecovery: 补齐retrievalProfile/来源等实际违反项后显式重试transition/publish
    stopCondition: 不发布、不fallback直接updateLifecycle
    source:
      path: src/service/sustain/LifecycleStateMachine.ts
      symbol: LifecycleStateMachine
      excerpt: "error: 'Recipe retrieval readiness blocks active transition',"
    test:
      relation: none
      reason: 该分支源码确定；本次未选择覆盖全部readiness缺项的同一case。
    aliases:
      - l3-readiness--非guard知识转active时readinessreadyfalse
    moduleRefs:
      - M14-01
    graphRefs:
      - r3-staging-two-phase-effects
    apiRefs:
      - .
      - ./evolution
      - ./sustain
  - id: L3-REVIEW-FAIL
    trigger: 到期autoApprovable条目有fail复核
    remainingState: review记录仍在；成功rollback后lifecycle=pending、deadline清空
    automaticAction: 尝试rollback；成功记rolledBack
    explicitRecovery: 宿主修正内容/来源、重新复核并按合法路径进入staging
    stopCondition: fail不能视为pass；若rollback自身抛错本轮中断；当前false返回会继续后续promote分支，不能泛化为无条件fail-closed
    source:
      path: src/service/sustain/StagingManager.ts
      symbol: StagingManager
      excerpt: if (entry.reviewOutcome === 'fail') {
    test:
      relation: indirect
      path: test/StagingManager.test.ts
      caseTitle: review outcome fail rolls a due auto-approvable entry back to pending instead of promoting
      anchorSymbol: stagingManager
      assertedBehavior: 同case登记fail/pass，fail到期回pending，pass和缺复核按兼容路径到active
      assertionExcerpt: expect(result.rolledBack.map((entry) => entry.id)).toEqual([failing.id]);
      scenarioKind: recovery
    aliases:
      - l3-review-fail--到期autoapprovable条目有fail复核
    moduleRefs:
      - M14-03
    graphRefs:
      - r3-staging-two-phase-effects
    apiRefs:
      - .
      - ./evolution
      - ./sustain
  - id: L3-NO-EXECUTOR
    trigger: 到期候选但未注入lifecycle，或transition返回success=false
    remainingState: 条目不由#promote写成active，保持waiting（以真实重读为准）
    automaticAction: warn并return false，checkAndPromote把它放waiting
    explicitRecovery: 配置真实状态机/解决拒绝原因后由宿主再次checkAndPromote
    stopCondition: 没有隐式直写active兼容fallback
    source:
      path: src/service/sustain/StagingManager.ts
      symbol: StagingManager
      excerpt: if (!this.#lifecycle) {
    test:
      relation: none
      reason: 本次未定位缺lifecycle的具体负例case。
    aliases:
      - l3-no-executor--到期候选但未注入lifecycle或transition返回successfalse
    moduleRefs:
      - M14-03
    graphRefs:
      - r3-staging-two-phase-effects
    apiRefs:
      - .
      - ./evolution
      - ./sustain
  - id: L3-PUBLISH-METADATA
    trigger: 状态已转为 active，第二次保存发布人、时间与暂存期限时被拒绝
    remainingState: 第一次状态写入和已记录的事件仍在。探针中 publishedBy 仍为空，下一轮暂存扫描已找不到这条记录。
    automaticAction: 错误上抛，无反向rollback到staging
    explicitRecovery: 按原条目 ID 比对 Markdown 与数据库，分开检查 lifecycle、publishedBy、publishedAt 和 stagingDeadline。交给调用方决定怎样补齐发布信息。
    stopCondition: 不能把重跑暂存扫描当作修复。若第二次文件操作已经完成而数据库失败，还需先按分歧详情处理索引。
    source:
      path: src/service/sustain/StagingManager.ts
      symbol: StagingManager
      excerpt: "'staging-publish-metadata'"
    test:
      relation: indirect
      path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
      caseTitle: keeps active after a rejected metadata write and the next staging pass cannot repair it
      anchorSymbol: staging
      assertionExcerpt: |-
        expect(observed).toEqual({
                refused: 1,
                state: 'active',
                publisher: null,
                events: 1,
                nextPromoted: 0,
                nextWaiting: 0,
              });
      assertedBehavior: 状态已写为 active 后，发布信息写入遭拒。下一次暂存扫描不再选中该条目。
      scenarioKind: risk-observed
    aliases:
      - l3-publish-metadata--active转移已成功后续staging-publish-metadata写失败
    moduleRefs:
      - M14-03
    graphRefs:
      - r3-staging-two-phase-effects
    apiRefs:
      - .
      - ./evolution
      - ./sustain
  - id: L3-AUDIT
    trigger: 状态持久化后eventRepo.record失败
    remainingState: 状态已变；返回event对象可能没有耐久审计记录
    automaticAction: warn后继续signal并返回success
    explicitRecovery: 宿主检查审计库与历史缺口；无自动事件重放保证
    stopCondition: 不能据event对象断言审计已落盘
    source:
      path: src/service/sustain/LifecycleStateMachine.ts
      symbol: LifecycleStateMachine
      excerpt: "`[LifecycleStateMachine] Failed to record transition event (table may not exist)`"
    test:
      relation: none
      reason: 未绑定审计写失败case；源码明确容错，与状态写失败不同。
    aliases:
      - l3-audit--状态持久化后eventreporecord失败
    moduleRefs:
      - M14-01
    graphRefs: []
    apiRefs:
      - .
      - ./evolution
      - ./sustain
  - id: L3-CAP
    trigger: timeout的共享remaining预算耗尽
    remainingState: 剩余中间态仍存在；已处理状态不回滚
    automaticAction: break后续状态扫描，返回本tick统计
    explicitRecovery: 宿主安排后续显式tick；先理解waiting/未到期项是否持续占窗口
    stopCondition: cap是本轮停止条件，不证明积压全部排空
    source:
      path: src/service/sustain/LifecycleStateMachine.ts
      symbol: LifecycleStateMachine
      excerpt: if (remaining !== undefined && remaining <= 0) {
    test:
      relation: indirect
      path: test/LifecycleStateMachineTimeouts.test.ts
      caseTitle: cap：预算跨 timeout 状态共享，总扫描+迁移 ≤cap（evolving 先、pending 后）
      anchorSymbol: lifecycle
      assertedBehavior: checkTimeouts(3)跨状态消费扫描预算，未处理pending继续保留
      assertionExcerpt: expect((await knowledgeRepo.findById(p2.id))?.lifecycle).toBe('pending');
      scenarioKind: budget
    aliases:
      - l3-cap--timeout的共享remaining预算耗尽
    moduleRefs:
      - M14-04
    graphRefs: []
    apiRefs:
      - .
      - ./evolution
      - ./sustain
  - id: F14-POOL-READ
    trigger: 普通融合比较时，仓储查询抛出异常
    remainingState: 没有得到本次数据库的比较集合。现有知识仍在。
    automaticAction: 记录告警并返回空集合。可选会话条目仍能补入。内容足够且没有其他条目时，仍可能给出新建建议。
    explicitRecovery: 核对仓储读取日志，恢复读取后用相同候选再次比较。另查网关是否已经受理过候选。
    stopCondition: 不能把空比较集合当作库中没有相似知识的证明。
    source:
      path: src/service/sustain/ConsolidationAdvisor.ts
      symbol: ConsolidationAdvisor
      excerpt: "ConsolidationAdvisor: failed to load recipes:"
    test:
      relation: indirect
      path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
      caseTitle: distinguishes failed ordinary lookup from invalid supplied corpus
      anchorSymbol: advisor
      assertionExcerpt: expect(outcome.action).toBe('create');
      assertedBehavior: 普通读取出错时仍可能建议新建，传入重复身份的完整集合则被拒绝。
      scenarioKind: risk-observed
    moduleRefs:
      - M14-06
    graphRefs:
      - comparison-pool
    apiRefs:
      - ./evolution
    aliases: []
  - id: F14-PROPOSAL-BUDGET
    trigger: 观察中的记录填满本轮名额，但都未满足执行条件
    remainingState: 待定提案仍在库中，甚至可能已超过过期期限。
    automaticAction: 按观察记录的返回行数扣减，待定清理只读取剩余名额。
    explicitRecovery: 查看跳过原因和本轮 cap，再对照待定状态与 proposedAt。后续扫描必须实际获得剩余名额。
    stopCondition: 不能由 expired 为空推断没有到期项，也不能保证相同名额下下一轮就能处理。
    source:
      path: src/service/sustain/ProposalExecutor.ts
      symbol: ProposalExecutor
      excerpt: remaining -= observing.length;
    test:
      relation: indirect
      path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
      caseTitle: charges an unripe observing row against the pending expiry budget
      anchorSymbol: executor
      assertionExcerpt: |-
        expect(observed).toEqual({
                skipped: 1,
                firstExpired: 0,
                afterOne: 'pending',
                secondExpired: 1,
                afterTwo: 'expired',
              });
      assertedBehavior: 未到观察期的提案也会耗用扫描额度，额度扩大后才处理旧待定提案。
      scenarioKind: observed-boundary
    moduleRefs:
      - M14-07
    graphRefs:
      - proposal-budget
    apiRefs:
      - ./evolution
    aliases: []
  - id: F14-PATCH-REFUSED
    trigger: 普通更新写入新条款时被文件端口拒绝
    remainingState: 受控实验中旧文件、旧条款与数据库保持一致，条目回到 active，提案却显示 executed。
    automaticAction: 补丁异常被捕获并返回 null。恢复 active 成功后，普通更新按跳过补丁记为已执行。
    explicitRecovery: 按提案 ID 查处理原因，再按条目 ID 对照文件、数据库和目标字段。先确认哪些写入已发生，不能仅依赖 executed。
    stopCondition: 不要把捕获所有补丁异常都理解为完全没有副作用。数据库失败、引用维护失败与本例的文件拒绝不同。
    source:
      path: src/service/sustain/ProposalExecutor.ts
      symbol: ProposalExecutor
      excerpt: "`[ProposalExecutor] ContentPatcher failed for proposal ${proposal.id}: ${err instanceof Error ? err.message : String(err)}`"
    test:
      relation: indirect
      path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
      caseTitle: records executed for a failed ordinary content write while the old clause survives
      anchorSymbol: executor
      assertionExcerpt: |-
        expect(observed).toEqual({
                refused: 1,
                executed: 1,
                decision: 'executed',
                actualState: 'active',
                dbKeptOld: true,
                fileKeptOld: true,
              });
      assertedBehavior: 普通提案的正文写入被拒绝后仍显示已执行，文件和数据库都保留旧条款。
      scenarioKind: risk-observed
    moduleRefs:
      - M14-05
    graphRefs:
      - proposal-update-and-failure
    apiRefs:
      - ./evolution
    aliases: []
dependencyNotes:
  - from: src/service/sustain/ConsolidationAdvisor.ts
    to: src/domain/knowledge/Lifecycle.ts
    binding: COUNTABLE_LIFECYCLES
    title: 为什么尚未发布的约定也可能挡住新建？
    text: 普通融合顾问用这个常量限定仓储查询。范围包含 pending、staging、active、evolving。待审核条目可以参与相似度判断，衰退和弃用条目不在这次数据库取样中。严格入口另用传入的完整集合。
    edge: comparison-pool/POOL-02
  - from: src/service/sustain/ConsolidationAdvisor.ts
    to: src/domain/similarity/RecipeSimilarity.ts
    binding: RecipeSimilarity
    title: 哪部分会参与评分？
    text: 同一行声明中，RecipeSimilarity 是普通导入，另外三项显式标为类型。已有条目的评分调用 compute，批内两两比较则另走候选相似度函数。两处阈值的含义不同。
    edge: comparison-pool/POOL-07
  - from: src/service/sustain/LifecycleStateMachine.ts
    to: src/domain/knowledge/Lifecycle.ts
    binding: isValidTransition
    title: 允许从演化中回到已发布，就一定能恢复吗？
    text: 转换表只核对方向。目标是 active 时，普通条目还要通过检索就绪检查，随后还要成功持久化。
    edge: r3-staging-two-phase-effects/L3-E5
  - from: src/service/sustain/ProposalExecutor.ts
    to: src/service/sustain/ContentPatcher.ts
    binding: ContentPatcher
    title: 为什么类型导入旁边仍有真实调用？
    text: 执行器通过构造参数取得补丁服务。这个 import 只说明类型，运行时由宿主装配实例，真实调用发生在 this.#contentPatcher.applyProposal。
    edge: proposal-update-and-failure/PR-02
  - from: src/service/sustain/ProposalExecutor.ts
    to: src/service/sustain/LifecycleStateMachine.ts
    binding: LifecycleStateMachine
    title: 状态变化发生在哪里？
    text: 状态机由宿主传入。更新提案先请求演化，再根据补丁结果申请暂存或恢复。仅看文件依赖无法判断转换是否成功。
    edge: proposal-update-and-failure/PR-01
---

不一定。比如有人提议把“设置超时”改成“设置 5 秒超时”。提案的处理结果、知识条目的状态和文件里的文字分别保存。即使提案已执行，正文仍可能是旧版本。

先看实际保存的文字，再看条目当前状态，最后核对提案的处理记录。普通更新允许没有内容变化，合并提案却必须真的产生修改。

<!-- atlas:decision -->

## 为什么“可计数”“可检查”和“已发布”是三件事？

你从 [COUNTABLE_LIFECYCLES 的导入](#e-dependencies-14--dep-14-0) 看到的是普通融合顾问的选取范围。表中四列依次对应这个常量、规则加载使用的 `GUARD_LIFECYCLES`、条目方法 `isCandidate` 和 `PUBLISHED_LIFECYCLES`。每列回答不同的问题。

| 状态 | 融合取样 | 规则范围 | 候选 | 发布集合 |
| --- | --- | --- | --- | --- |
| pending 待审核 | 是 | 否 | 是 | 否 |
| staging 暂存 | 是 | 是 | 是 | 是 |
| active 已发布 | 是 | 是 | 否 | 是 |
| evolving 演化中 | 是 | 是 | 否 | 否 |
| decaying 衰退观察 | 否 | 是 | 否 | 否 |
| deprecated 已弃用 | 否 | 否 | 否 | 否 |

暂存同时出现在候选集合和名为“已发布”的常量里。文件目录使用 `isCandidate`，判断正式状态则直接核对 `lifecycle === 'active'`。检索投影另按当前记录过滤。本轮实验中，待审核的 a 也参与排名。[比较池实验](../../evidence/README.md#case-V10-A) · [规则实验](../../evidence/README.md#case-V12-C) · [排名实验](../../evidence/README.md#case-V12-A)

### 从一个导入追到四处读取

有分类时先查同类，最多 30 条。若不足 5 条且触发词前缀长度至少为 3，再按前缀补入其他分类的条目。此时仍不足 20 条才查四种状态的全库，补到最多 30 条。没有分类时，先读出全部符合生命周期条件的条目，再取前 30 条。后者没有显式 SQL 排序，不能称为“最近 30 条”或“最相似 30 条”。

普通入口收到会话记录时，数据库记录排在前面，再按 ID 合并并截取。若仓储查询报错，顾问记录告警并以空集合继续。严格入口则从调用方接收完整集合，检查 ID 非空、不重复且标题非空。受控实验中，31 条记录在普通入口只参与 30 次评分，在严格入口全部参与，后者没有追加仓储查询。[比较规模](../../evidence/README.md#case-V10-B) · [异常分支](../../evidence/README.md#case-V10-C)

### 相似分数怎样影响提案

内容实质分低于 0.30 时先给出内容不足建议。内容合格后，比较器按标题 15%、条款 25%、代码 15%、正文 30%、规则 15% 合并分数。正文可使用词项相似度与已提供向量相似度中的较大者。顾问自身不向模型请求向量。

| 分数或数量 | 建议及分支 |
| --- | --- |
| 至少两条达到 0.65 | 建议重组，列出重叠目标 |
| 恰好一条达到 0.65 | 建议合并。生成的补丁仍可能为空 |
| 没有高重叠，最高分落在 [0.40, 0.65) | 没有新增维度时建议合并。有新增维度时再看字段证据，可能同时返回新建和待语义复核 |
| 最高分低于 0.40，或没有相关条目 | 在内容合格前提下建议新建 |

普通网关先记录待复核信息，再依据 action 选路。严格准入收到待语义复核的非终态建议时拒绝继续。即便建议合并，真正改动也取决于提案执行结果。[补丁写入被拒但提案已执行](../../evidence/README.md#case-V11-C)

### 三种扫描分别消耗什么

| 入口 | 时间和次序 | 计数时的陷阱 |
| --- | --- | --- |
| `checkAndPromote` | 按暂存截止时间和自动晋级标记判断。有上限时，仓储按创建时间升序取前 N 条 | 截止时间和取数顺序是两个字段。没有截止时间的条目也可能占位 |
| `checkTimeouts` | 依次检查 evolving、decaying、pending。前者超过 7 天回 active，后两者超过 30 天转 deprecated | 按各状态返回的行数扣减，使用严格大于。staging 没有超时目标，交给上一行处理 |
| `checkAndExecute` | 有上限时先按 proposedAt 升序读 observing，再用剩余名额处理 pending。待定提案要超过 14 天才过期 | 提案 pending 和知识 pending 是不同对象。前一组只要被读到，就占用本轮名额 |

状态年龄优先用专属时钟。缺少时回退到 `updatedAt`，小于 10¹² 的值按秒换算，缺失时年龄为零。手工执行提案不经过例行扫描的观察期检查，信号评估也有独立入口。普通自动更新要求误报率低于 0.4 且有使用记录。合并和漂移修复免使用量要求，仍检查误报率。人工更新仍要经过状态转换与补丁逻辑。

主应用和插件都按暂存、超时、提案、衰退的顺序驱动，各自传入同一数值上限。各驱动之间没有共用一个递减计数器。主应用分段记录错误，插件前四步共用一个异常处理范围。参见[提案扫描](#m-M14-07)、[观察名额](../../evidence/README.md#case-V11-A)、[7 天临界点](../../evidence/README.md#case-V11-D)和[发布信息写入失败](../../evidence/README.md#case-V11-B)。

<!-- atlas:detail -->

## 一项维护工作，三类记录

| 记录 | 它回答什么 | 怎样核实 |
| --- | --- | --- |
| 提案 | 这次请求如何处理？ | 查看执行、拒绝和跳过原因 |
| 知识条目 | 现在处于哪一阶段？ | 读回状态和暂存期限 |
| 正文 | 超时值真的变了吗？ | 打开同一条目的 Markdown 并对照数据库记录 |

## 为什么回退也要看结果

复核失败后，管理器会尝试把条目退回待审核。回退成功就结束本次处理。如果条目已不存在或已离开暂存状态，回退会返回 false，循环仍会尝试晋级。状态机还会检查当前状态和检索条件，尝试晋级并不保证发布。

## 提案之后还要看什么

正文和理由先通过知识服务保存，来源引用随后更新。若第二步失败，正文可能已经改变。检查提案时要分别核对修改的字段、条目状态和来源引用。

<!-- atlas:generated:start -->

<a id="case-14-2"></a>

## 情境对照 · 提案处理完，超时时间真的变了吗？

| 条件 | 结果 | 如何理解 | 依据 |
| --- | --- | --- | --- |
| 正文修改成功 | 条目进入暂存，记录改动字段 | 补丁成功且状态转换完成后，执行器记录修改过的字段。此时新的约定还要经过暂存期。 | [PR-09](#e-proposal-update-and-failure--PR-09) |
| 普通更新没有改动 | 仍可能显示已执行 | 普通更新允许跳过补丁。回到已发布状态后，提案处理结束，但超时时间可以保持原样。 | [PR-06](#e-proposal-update-and-failure--PR-06) |
| 合并没有改动 | 合并提案被拒绝 | 合并的目的就是改变正文。没有可用修改时，目标条目恢复已发布状态，提案会记为拒绝。 | [PR-08](#e-proposal-update-and-failure--PR-08) |
| 写入补丁时抛错 | 先读回正文，再判断改动 | 执行器捕获异常后返回空结果，普通更新可能继续走跳过分支。抛错前也可能已有部分写入。按条目 ID 核对文件和数据库，不能只看提案状态。 | [PR-04](#e-proposal-update-and-failure--PR-04) |

<a id="case-14-1"></a>

## 情境对照 · 暂存条目的下一步是什么？

| 条件 | 结果 | 如何理解 | 依据 |
| --- | --- | --- | --- |
| 晋级条件未满足 | 继续等待 | 条目留在等待集合，仍需满足对应的时间和检索条件。 | [L3-E1](#e-r3-staging-two-phase-effects--L3-E1) |
| 复核失败且已到期 | 尝试回退 | 按明确的复核失败结果走回退流程。要以实际状态转换结果为准。 | [L3-E3](#e-r3-staging-two-phase-effects--L3-E3) |
| 没有复核结论 | 符合条件时仍可尝试晋级 | 已到期且允许自动处理时，只有明确的失败结论才会触发回退。没有结论的条目仍需通过状态转换和检索检查。 | [L3-E4](#e-r3-staging-two-phase-effects--L3-E4) |
| 发布信息写入失败 | 检查已经保存的状态 | 前一步的状态变更不会随这次失败自动撤回。先读回状态，再处理缺失的发布信息。 | [L3-E7](#e-r3-staging-two-phase-effects--L3-E7) |

<a id="case-14-3"></a>

## 情境对照 · 比较池里有 31 条记录，顾问会看几条？

| 条件 | 结果 | 如何理解 | 依据 |
| --- | --- | --- | --- |
| 普通入口，未指定分类 | 读取 31 条，比较 30 条 | 仓储先返回四种可计数状态的全部记录，顾问在内存中截取前 30 条。此路径没有指定 SQL 排序。 | [POOL-06](#e-comparison-pool--POOL-06) |
| 严格入口，传入 31 条 | 比较全部 31 条 | 顾问使用调用方给出的集合，不再重新读取普通仓储。这个实验不单独证明语料来源合法。 | [POOL-09](#e-comparison-pool--POOL-09) |
| 普通查询失败 | 不等于库中没有相似记录 | 告警后数据库比较集合为空。没有会话补充且内容分足够时，仍可能建议新建。 | [POOL-10](#e-comparison-pool--POOL-10) |

<a id="case-14-4"></a>

## 情境对照 · 待定提案已放了 15 天，为什么还没过期？

| 条件 | 结果 | 如何理解 | 依据 |
| --- | --- | --- | --- |
| 名额为 1 | 待定项本轮没有被处理 | 一条尚未到期的观察记录占满名额。执行器跳过它，待定清理只能取零条。 | [SWEEP-05](#e-proposal-budget--SWEEP-05) |
| 名额为 2 | 本例的待定项被标为过期 | 同一时刻仍有一条观察记录。多出来的一个名额让待定清理读到了这条超过 14 天的记录。 | [SWEEP-07](#e-proposal-budget--SWEEP-07) |

## 业务推演 · 提案已执行，超时真的改成 5 秒了吗？

固定同一条已发布的请求约定 K-05，旧条款只要求设置超时。宿主接入文件端口，假定两次状态转换均成功。

@alembic/core/sustain · ProposalExecutor 通过构造参数取得补丁服务。手工入口 executeOne(id) 接收提案 ID，返回 executed、rejected、skipped 清单。未切换公开路由，是否可检索还需查读方。

| 情境 | 改变的输入 | 步骤与原图 | 结束时可确认 | 还需核对 |
| --- | --- | --- | --- | --- |
| 文件拒写 | 提案来源 · 普通更新，修改内容 · 仅 5 秒条款，故障点 · 文件返回 null | [进入演化](#e-proposal-update-and-failure--PR-01) → [调用补丁](#e-proposal-update-and-failure--PR-02) → [拒写新条款](#e-proposal-update-and-failure--PR-04) → [捕获异常](#e-proposal-update-and-failure--PR-04) → [恢复已发布](#e-proposal-update-and-failure--PR-05) → [登记执行](#e-proposal-update-and-failure--PR-06) | 提案已执行，文件和库仍是旧条款。 executed.length = 1 | 状态恢复不等于内容恢复。先排除拒写原因，重新核对原条款再决定是否另提修改。 |
| 正常执行 | 提案来源 · 普通更新，修改内容 · 仅 5 秒条款，故障点 · 无 | [进入演化](#e-proposal-update-and-failure--PR-01) → [调用补丁](#e-proposal-update-and-failure--PR-02) → [保存新条款](#e-proposal-update-and-failure--PR-02) → [提交条目](#e-proposal-update-and-failure--PR-02) → [补丁返回成功](#e-proposal-update-and-failure--PR-03) → [转入暂存](#e-proposal-update-and-failure--PR-03) → [登记字段](#e-proposal-update-and-failure--PR-09) | 两份正文都改为 5 秒，条目进入暂存。 executed · patched | 需复核暂存结果。这里不推断发布或检索已经完成。 |
| 正文和来源成功 | 提案来源 · 普通更新，修改内容 · 5 秒条款及来源，故障点 · 无 | [进入演化](#e-proposal-update-and-failure--PR-01) → [调用补丁](#e-proposal-update-and-failure--PR-02) → [保存新条款](#e-proposal-update-and-failure--PR-02) → [提交条目](#e-proposal-update-and-failure--PR-02) → [删除旧引用](#e-proposal-update-and-failure--PR-02) → [逐行写入](#e-proposal-update-and-failure--PR-03) → [转入暂存](#e-proposal-update-and-failure--PR-03) → [登记字段](#e-proposal-update-and-failure--PR-09) | 正文与来源都已写入，仍需复核暂存条目。 executed · patched | 先读回条目中的 reasoning.sources 和来源表，再核对状态。 |
| 来源更新中断 | 提案来源 · 普通更新，修改内容 · 5 秒条款及来源，故障点 · 桥表 upsert 抛错 | [进入演化](#e-proposal-update-and-failure--PR-01) → [调用补丁](#e-proposal-update-and-failure--PR-02) → [保存新条款](#e-proposal-update-and-failure--PR-02) → [提交条目](#e-proposal-update-and-failure--PR-02) → [删除旧引用](#e-proposal-update-and-failure--PR-02) → [写入中断](#e-proposal-update-and-failure--PR-04) → [捕获异常](#e-proposal-update-and-failure--PR-04) → [恢复已发布](#e-proposal-update-and-failure--PR-05) → [登记执行](#e-proposal-update-and-failure--PR-06) | 两份正文已更新，来源引用可能不全。 executed · 条件推导 | 先对照 reasoning.sources 和桥表。恢复 active 不会自动重放失败的 upsert。 |
| 普通无改动 | 提案来源 · 普通更新，修改内容 · 无有效修改，故障点 · 无 | [进入演化](#e-proposal-update-and-failure--PR-01) → [调用补丁](#e-proposal-update-and-failure--PR-02) → [跳过空补丁](#e-proposal-update-and-failure--PR-07) → [恢复已发布](#e-proposal-update-and-failure--PR-07) → [登记执行](#e-proposal-update-and-failure--PR-06) | 沿用旧条款，普通更新仍可登记为已执行。 executed · skipped | 没有可恢复的新正文，需要提供有效的结构化补丁。 |
| 合并无改动 | 提案来源 · 合并，修改内容 · 无有效修改，故障点 · 无 | [进入演化](#e-proposal-update-and-failure--PR-01) → [调用补丁](#e-proposal-update-and-failure--PR-02) → [跳过空补丁](#e-proposal-update-and-failure--PR-07) → [恢复已发布](#e-proposal-update-and-failure--PR-07) → [拒绝合并](#e-proposal-update-and-failure--PR-08) | 同一条款无改动，合并被拒。 rejected | 合并必须产生实质修改。单测核对状态，正文沿用旧值来自跳过逻辑。 |

## 业务推演 · 已经是 active，下一轮会补上发布人吗？

固定已到期、允许自动晋级、没有失败复核的暂存条目。状态转换和发布字段分两次保存。这里观察单条维护，独立于严格生产。

@alembic/core/sustain · StagingManager.checkAndPromote 只扫描 staging。状态机完成 active 转换后，再保存 publishedAt、publishedBy 和空的 stagingDeadline。该扫描不负责修复已经离开 staging 的条目。

| 情境 | 改变的输入 | 步骤与原图 | 结束时可确认 | 还需核对 |
| --- | --- | --- | --- | --- |
| 发布信息拒写 | 第二次写入 · 文件拒写 | [选择到期项](#e-r3-staging-two-phase-effects--L3-E2) → [申请晋级](#e-r3-staging-two-phase-effects--L3-E4) → [保存状态](#e-r3-staging-two-phase-effects--L3-E5) → [发布信息拒写](#e-r3-staging-two-phase-effects--L3-E7) → [只查暂存集合](#e-r3-staging-two-phase-effects--L3-E2) | 状态保留，发布人为空。重扫没有补上。 抛错 · 下轮 promoted = 0 | 需按 ID 独立核对并修复缺失发布信息。重复暂存扫描不会覆盖 active。 |
| 发布信息成功 | 第二次写入 · 正常写入 | [选择到期项](#e-r3-staging-two-phase-effects--L3-E2) → [申请晋级](#e-r3-staging-two-phase-effects--L3-E4) → [保存状态](#e-r3-staging-two-phase-effects--L3-E5) → [保存发布信息](#e-r3-staging-two-phase-effects--L3-E6) | 状态和发布人均已写入，期限清空。 promoted · 当前条目 | 可以重读 publishedBy 与 publishedAt，两者都不能证明公开路由已切换。 |

## 5 秒超时约定 · 提案已执行，超时真的改成 5 秒了吗？

提案、知识条目和正文分开保存。示例从已发布的旧约定开始，假定状态转换成功，文件端口已接入。

宿主通过 @alembic/core/sustain 给 ProposalExecutor 注入状态机和补丁服务。executeOne 接收提案 ID，返回执行或拒绝清单。要确认正文，仍需按条目 ID 回读。

### 文件拒写

提案已执行，文件和数据库都还是旧条款。

[进入演化](#e-proposal-update-and-failure--PR-01) → [调用补丁](#e-proposal-update-and-failure--PR-02) → [捕获异常](#e-proposal-update-and-failure--PR-04) → [恢复已发布](#e-proposal-update-and-failure--PR-05) → [记录已执行](#e-proposal-update-and-failure--PR-06)

| 核对对象 | 此前或输入 | 当前结果 | 回读位置 |
| --- | --- | --- | --- |
| 提案 | 待处理 | executed · 已执行 | proposalRepo.findById |
| 知识条目 | active | active · 已恢复 | knowledge_entries.lifecycle |
| Markdown | 旧条款 | 旧条款 | sourceFile 里的条款 |
| 数据库 | 旧条款 | 旧条款 | knowledge_entries.doClause |
| 来源引用 | 原有集合 | 未观测 | recipe_source_refs |

写入被拒后，执行器恢复 active，并记录跳过补丁。 比对同一 ID 的 sourceFile 和 doClause，排除文件拒写原因后再决定是否重提。

V11-C 只拒绝一次新条款持久化。实验断言提案、状态与两份正文，未查来源表。 [V11-C](../../evidence/README.md#case-V11-C)

### 正文写入成功

补丁和状态转换都成功，条目进入暂存，等待复核。

[进入演化](#e-proposal-update-and-failure--PR-01) → [调用补丁](#e-proposal-update-and-failure--PR-02) → 写入正文 (`src/service/sustain/ContentPatcher.ts:426-444`) → [进入暂存](#e-proposal-update-and-failure--PR-03) → [记录改动](#e-proposal-update-and-failure--PR-09)

| 核对对象 | 此前或输入 | 当前结果 | 回读位置 |
| --- | --- | --- | --- |
| 提案 | 待处理 | executed · 记录字段 | proposalRepo.findById |
| 知识条目 | active | staging · 暂存 | knowledge_entries.lifecycle |
| Markdown | 旧条款 | 5 秒条款 | sourceFile 里的条款 |
| 数据库 | 旧条款 | 5 秒条款 | knowledge_entries.doClause |
| 来源引用 | 原有集合 | 按补丁核对来源 | recipe_source_refs |

写入补丁并成功转到 staging 后，执行器记录改过的字段。 先读暂存文件和数据库条款，再读暂存期限。明确修改来源时，还要核对 reasoning.sources 和桥表。

5 秒是教学值。测试直接验证另一份补丁在同步后保留新正文和来源，未覆盖本例全部执行步骤。

### 普通更新无改动

没有可应用的修改，普通更新仍可记为已执行。

[进入演化](#e-proposal-update-and-failure--PR-01) → [调用补丁](#e-proposal-update-and-failure--PR-02) → 跳过空补丁 (`src/service/sustain/ContentPatcher.ts:126-130`) → [恢复已发布](#e-proposal-update-and-failure--PR-07) → [记录已执行](#e-proposal-update-and-failure--PR-06)

| 核对对象 | 此前或输入 | 当前结果 | 回读位置 |
| --- | --- | --- | --- |
| 提案 | 待处理 | executed · 跳过补丁 | proposalRepo.findById |
| 知识条目 | active | active · 已恢复 | knowledge_entries.lifecycle |
| Markdown | 旧条款 | 旧条款 | sourceFile 里的条款 |
| 数据库 | 旧条款 | 旧条款 | knowledge_entries.doClause |
| 来源引用 | 原有集合 | 补丁未触及 | recipe_source_refs |

缺少 suggestedChanges，补丁服务直接返回 skipped。状态恢复后，执行器写入提案结果。 按 ID 查跳过原因。若仍需要 5 秒，先准备结构化修改，不能凭 executed 推断条款已生效。

单测只直接断言补丁跳过。普通更新的最终标记由执行器源码说明，文件拒写实验属于另一条件。

### 合并无改动

合并必须改动内容。没有有效补丁时，提案被拒绝。

[进入演化](#e-proposal-update-and-failure--PR-01) → [调用补丁](#e-proposal-update-and-failure--PR-02) → 跳过空补丁 (`src/service/sustain/ContentPatcher.ts:126-130`) → [恢复已发布](#e-proposal-update-and-failure--PR-07) → [拒绝合并](#e-proposal-update-and-failure--PR-08)

| 核对对象 | 此前或输入 | 当前结果 | 回读位置 |
| --- | --- | --- | --- |
| 提案 | 待处理 | rejected · 已拒绝 | proposalRepo.findById |
| 知识条目 | active | active · 已恢复 | knowledge_entries.lifecycle |
| Markdown | 旧条款 | 旧条款（推演） | sourceFile 里的条款 |
| 数据库 | 旧条款 | 旧条款（推演） | knowledge_entries.doClause |
| 来源引用 | 原有集合 | 补丁未触及 | recipe_source_refs |

状态机先让条目回到 active，执行器再拒绝这份合并。 核对合并证据与 suggestedChanges，补齐有效改动后再评审。

观察期扫描用例核对 rejected 和 active，没有逐字读回两份正文。

### 来源写入中断

正文可能已经变成 5 秒，来源表仍可能缺行。

[调用补丁](#e-proposal-update-and-failure--PR-02) → 正文已保存 (`src/service/sustain/ContentPatcher.ts:426-444`) → 来源写入中断 (`src/service/sustain/ContentPatcher.ts:462-475`) → [捕获异常](#e-proposal-update-and-failure--PR-04) → [恢复已发布](#e-proposal-update-and-failure--PR-05) → [记已执行](#e-proposal-update-and-failure--PR-06)

| 核对对象 | 此前或输入 | 当前结果 | 回读位置 |
| --- | --- | --- | --- |
| 提案 | 待处理 | executed（条件成立时） | proposalRepo.findById |
| 知识条目 | active | active · 假定恢复成功 | knowledge_entries.lifecycle |
| Markdown | 旧条款 | 5 秒（已写） | sourceFile 里的条款 |
| 数据库 | 旧条款 | 5 秒（已提交） | knowledge_entries.doClause |
| 来源引用 | 原有集合 | 空或仅部分新行 | recipe_source_refs |

假定普通更新显式修改来源。条目保存、旧引用删除都已成功，随后某次 upsert 抛错。执行器取得空结果并尝试恢复 active。 分别读回 Markdown、doClause、reasoning.sources 和桥表，先找出缺失来源。不要用再次写正文代替核对来源。

仅源码推演。未注入来源写入故障，V11-C 和正常同步用例都不能证明这个分支的最终库值。

## 功能单元与调用接缝

各单元按真实入口拆分职责；门面暴露、内部调用和宿主装配是不同关系。关联图提供相邻阅读上下文，故障产生位置以条目源码为准。

<a id="m-M14-01" class="stable-anchor"></a>
<a id="生命周期合法转移与readiness" class="stable-anchor"></a>

### 生命周期合法转移与readiness

入口：`src/service/sustain/LifecycleStateMachine.ts#LifecycleStateMachine`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | recipeId/targetState/trigger/evidence |
| 输出 | success/fromState/toState/event或错误详情 |
| 后续调用 / 绑定 | knowledgeRepo.findById；isValidTransition；retrievalReadinessEvaluator；persistKnowledgeUpdate |
| 状态与副作用 | 状态与时钟文件优先提交；之后审计event/发signal |
| 能力边界 | 活跃readiness失败不回退直接updateLifecycle；事件对象返回不证明eventRepo已写成功。 |

关联：[暂存期结束后，发布还差哪一步？](README.md#graph-r3-staging-two-phase-effects) · [L3-ILLEGAL · 实体不存在或from→to不在六态表](README.md#f-L3-ILLEGAL) · [L3-READINESS · 非guard知识转active时readiness.ready=false](README.md#f-L3-READINESS) · [L3-AUDIT · 状态持久化后eventRepo.record失败](README.md#f-L3-AUDIT) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/evolution](../../data/public-api.json)、[@alembic/core/sustain](../../data/public-api.json)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 显式检查 readiness 并执行合法发布/晋级](../../journeys/j01.md#J01-06)

<a id="m-M14-02" class="stable-anchor"></a>
<a id="staging进入与复核记录" class="stable-anchor"></a>

### staging进入与复核记录

入口：`src/service/sustain/StagingManager.ts#StagingManager`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | pending条目/grace，或staging条目的pass/fail/reviewer/notes |
| 输出 | enter/recordReview布尔结果与可读复核队列 |
| 后续调用 / 绑定 | persistKnowledgeUpdate；getStagingReviewSync；listReviewQueue |
| 状态与副作用 | deadline与stats.stagingReview持久化、lifecycle信号 |
| 能力边界 | Core只登记宿主结论；不自行读代码证明断言。队列limit先施加再过滤已review项。 |

关联：未声明跨项关联 · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/evolution](../../data/public-api.json)、[@alembic/core/sustain](../../data/public-api.json)

<a id="m-M14-03" class="stable-anchor"></a>
<a id="到期晋级与发布元数据" class="stable-anchor"></a>

### 到期晋级与发布元数据

入口：`src/service/sustain/StagingManager.ts#StagingManager`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | 到期autoApprovable条目及可选lifecycle端口 |
| 输出 | promoted/rolledBack/waiting集合 |
| 后续调用 / 绑定 | rollback；#promote；LifecycleStateMachine.transition；persistKnowledgeUpdate |
| 状态与副作用 | 先转active，再单独写publishedAt/publishedBy/清deadline |
| 能力边界 | 两段写入非原子；未配置状态机只能waiting；缺复核仍遵循既有自动晋级兼容语义。 |

关联：[暂存期结束后，发布还差哪一步？](README.md#graph-r3-staging-two-phase-effects) · [L3-REVIEW-FAIL · 到期autoApprovable条目有fail复核](README.md#f-L3-REVIEW-FAIL) · [L3-NO-EXECUTOR · 到期候选但未注入lifecycle，或transition返回success=false](README.md#f-L3-NO-EXECUTOR) · [L3-PUBLISH-METADATA · 状态已转为 active，第二次保存发布人、时间与暂存期限时被拒绝](README.md#f-L3-PUBLISH-METADATA) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/evolution](../../data/public-api.json)、[@alembic/core/sustain](../../data/public-api.json)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 显式检查 readiness 并执行合法发布/晋级](../../journeys/j01.md#J01-06)

相关运行证据

- [V11-B · 状态已写为 active 后，发布信息写入遭拒。下一次暂存扫描不再选中该条目。](../../evidence/README.md#case-V11-B) — 风险观察；所列断言已核验

<a id="m-M14-04" class="stable-anchor"></a>
<a id="中间态timeout扫描" class="stable-anchor"></a>

### 中间态timeout扫描

入口：`src/service/sustain/LifecycleStateMachine.ts#LifecycleStateMachine`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | 可选cap与当前时间 |
| 输出 | checked与timedOut列表 |
| 后续调用 / 绑定 | findAllByLifecycles；transition |
| 状态与副作用 | evolving超7天尝试active；pending/decaying超30天尝试deprecated |
| 能力边界 | 按扫描行数而非成功转移数消耗共享cap；staging不在该路径；不会自行调度下一tick。 |

关联：[为什么待定提案没有被清理？](README.md#graph-proposal-budget) · [L3-CAP · timeout的共享remaining预算耗尽](README.md#f-L3-CAP) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/evolution](../../data/public-api.json)、[@alembic/core/sustain](../../data/public-api.json)

相关运行证据

- [V11-D · 恰好 7 天时演化中的条目未超时，但占用了名额。再过 1 毫秒并扩大预算后，两种状态都发生迁移。](../../evidence/README.md#case-V11-D) — 边界观察；所列断言已核验

<a id="m-M14-05" class="stable-anchor"></a>
<a id="提案补丁与维护恢复边界" class="stable-anchor"></a>

### 提案补丁与维护恢复边界

入口：`src/service/sustain/ProposalExecutor.ts#ProposalExecutor`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | proposal与metrics/策略 |
| 输出 | executed/rejected/expired/skipped |
| 后续调用 / 绑定 | #gateUpdate；lifecycle.transition；ContentPatcher.applyProposal |
| 状态与副作用 | 修改知识、proposal状态与关系 |
| 能力边界 | 保留R09：#tryApplyPatch吞异常返回null，普通update可能回active并executed；新生命周期图不能覆盖这个已知问题。 |

关联：[一次更新会走向哪里？](README.md#graph-proposal-update-and-failure) · [F14-PATCH-REFUSED · 普通更新写入新条款时被文件端口拒绝](README.md#f-F14-PATCH-REFUSED) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/evolution](../../data/public-api.json)、[@alembic/core/sustain](../../data/public-api.json)

相关运行证据

- [V11-C · 普通提案的正文写入被拒绝后仍显示已执行，文件和数据库都保留旧条款。](../../evidence/README.md#case-V11-C) — 风险观察；所列断言已核验

<a id="m-M14-06" class="stable-anchor"></a>


### 比较集与融合建议

入口：`src/service/sustain/ConsolidationAdvisor.ts#ConsolidationAdvisor`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | 普通候选、可选会话条目，或调用方已经检查的完整集合 |
| 输出 | 新建、合并、重组或内容不足的建议，可能要求语义复核 |
| 后续调用 / 绑定 | 普通入口读取仓储并按 ID 合并。严格入口校验输入。两者共用内容评估和相似度计算。 |
| 状态与副作用 | 普通入口读取已有条目。顾问本身不落库，也不执行合并。 |
| 能力边界 | 30 是普通路径的比较规模。无分类时先读库再截取。严格集合不套用这个限制。 |

关联：[一条新约定究竟和谁比较？](README.md#graph-comparison-pool) · [F14-POOL-READ · 普通融合比较时，仓储查询抛出异常](README.md#f-F14-POOL-READ) · 包入口 [@alembic/core/evolution](../../data/public-api.json)

相关运行证据

- [V10-A · 普通比较能看见待审核、暂存、已发布和演化中条目。](../../evidence/README.md#case-V10-A) — 边界观察；所列断言已核验
- [V10-B · 无分类时数据库返回 31 条，普通路径比较 30 条，完整集合比较 31 条且不再查询仓储。](../../evidence/README.md#case-V10-B) — 边界观察；所列断言已核验
- [V10-C · 普通读取出错时仍可能建议新建，传入重复身份的完整集合则被拒绝。](../../evidence/README.md#case-V10-C) — 风险观察；所列断言已核验

<a id="m-M14-07" class="stable-anchor"></a>


### 观察期与过期清理共享预算

入口：`src/service/sustain/ProposalExecutor.ts#ProposalExecutor`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | 可选 cap、提案状态、提案创建时间与风险等级 |
| 输出 | 分别返回已执行、拒绝、过期以及跳过的提案 |
| 后续调用 / 绑定 | 先读取观察中记录，再把本轮剩余名额传给待定清理。 |
| 状态与副作用 | 可能调用知识状态机、修改正文、记录提案结局或标记过期。 |
| 能力边界 | 本轮扫描名额不是保证完成的任务数。人工入口和订阅信号另有执行条件。 |

关联：[为什么待定提案没有被清理？](README.md#graph-proposal-budget) · [F14-PROPOSAL-BUDGET · 观察中的记录填满本轮名额，但都未满足执行条件](README.md#f-F14-PROPOSAL-BUDGET) · 包入口 [@alembic/core/evolution](../../data/public-api.json)

相关运行证据

- [V11-A · 未到观察期的提案也会耗用扫描额度，额度扩大后才处理旧待定提案。](../../evidence/README.md#case-V11-A) — 边界观察；所列断言已核验


## 生成的图与逐边依据

此区域由同页结构化图模型生成；请修改 frontmatter，再显式运行 `npm run inventory:write`，不要单独修改表格或 Mermaid。

<a id="graph-proposal-update-and-failure"></a>

### 一次更新会走向哪里？

图 ID：`proposal-update-and-failure` · R0 · 先把条目标为演化中，再尝试补丁。成功写入后申请转为暂存。没有可用补丁时申请恢复已发布状态。两条路径都要等状态转换成功，才能继续记录提案结果。

```mermaid
flowchart TD
accTitle: 一次更新会走向哪里？
accDescr: 先把条目标为演化中，再尝试补丁。成功写入后申请转为暂存。没有可用补丁时申请恢复已发布状态。两条路径都要等状态转换成功，才能继续记录提案结果。
n0["普通更新或合并"]
n1["演化中"]
n2["尝试修改正文"]
n3["进入暂存"]
n4["记录异常"]
n5["恢复已发布状态"]
n6["提案已执行"]
n7["合并被拒绝"]
n0 e0@-->|"允许更新"| n1
n1 e1@-->|"状态转换后"| n2
n2 e2@-->|"修改成功"| n3
n2 e3@-->|"修改抛错"| n4
n4 e4@-->|"未取得成功结果"| n5
n5 e5@-->|"普通更新允许跳过"| n6
n2 e6@-->|"没有可用的修改"| n5
n5 e7@-->|"合并必须有改动"| n7
n3 e8@-->|"记录已修改的字段"| n6
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
class n4 error
class n6 store
class n7 error
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-proposal-update-and-failure--PR-01"></a>PR-01 | 允许更新 | `src/service/sustain/ProposalExecutor.ts#ProposalExecutor` | indirect | cap 模式不破坏正常流转：合格 update（有 usage）经 transition 执行 |  |
| <a id="e-proposal-update-and-failure--PR-02"></a>PR-02 | 状态转换后 | `src/service/sustain/ProposalExecutor.ts#ProposalExecutor` | none | 边的调用由源码确认；当前选取的executor正例允许no-op，不能冒充已成功执行具体patch断言。 |  |
| <a id="e-proposal-update-and-failure--PR-03"></a>PR-03 | 修改成功 | `src/service/sustain/ProposalExecutor.ts#ProposalExecutor` | none | 源码明确选择分支；本图未指定assert staging且核对内容的同一executor集成case。 |  |
| <a id="e-proposal-update-and-failure--PR-04"></a>PR-04 | 修改抛错 | `src/service/sustain/ProposalExecutor.ts#ProposalExecutor` | indirect | records executed for a failed ordinary content write while the old clause survives |  |
| <a id="e-proposal-update-and-failure--PR-05"></a>PR-05 | 未取得成功结果 | `src/service/sustain/ProposalExecutor.ts#ProposalExecutor` | indirect | records executed for a failed ordinary content write while the old clause survives |  |
| <a id="e-proposal-update-and-failure--PR-06"></a>PR-06 | 普通更新允许跳过 | `src/service/sustain/ProposalExecutor.ts#ProposalExecutor` | indirect | records executed for a failed ordinary content write while the old clause survives |  |
| <a id="e-proposal-update-and-failure--PR-07"></a>PR-07 | 没有可用的修改 | `src/service/sustain/ProposalExecutor.ts#ProposalExecutor` | indirect | U5 #3 退伪成功：consolidation 提案空 suggestedChanges → rejected（非 executed+reverted） |  |
| <a id="e-proposal-update-and-failure--PR-08"></a>PR-08 | 合并必须有改动 | `src/service/sustain/ProposalExecutor.ts#ProposalExecutor` | indirect | U5 #3 退伪成功：consolidation 提案空 suggestedChanges → rejected（非 executed+reverted） |  |
| <a id="e-proposal-update-and-failure--PR-09"></a>PR-09 | 记录已修改的字段 | `src/service/sustain/ProposalExecutor.ts#ProposalExecutor` | none | 此分支依据提案执行器中的具体写入语句，普通更新用例没有单独断言字段清单。 |  |

<a id="graph-r3-staging-two-phase-effects"></a>

### 暂存期结束后，发布还差哪一步？

图 ID：`r3-staging-two-phase-effects` · R0 · 到期并允许自动晋级的条目才进入复核分支。状态先保存，发布人和发布时间随后写入。第二次写入失败，第一次变更仍保留。

```mermaid
flowchart TD
accTitle: 暂存期结束后，发布还差哪一步？
accDescr: 到期并允许自动晋级的条目才进入复核分支。状态先保存，发布人和发布时间随后写入。第二次写入失败，第一次变更仍保留。
n0["检查暂存条目"]
n1["继续等待"]
n2["复核未通过"]
n3["退回待审核"]
n4["检查发布条件"]
n5["状态已保存"]
n6["写发布人与时间"]
n7["核对已保存的状态"]
n0 e0@-->|"不符合晋级条件"| n1
n0 e1@-->|"到期且允许自动处理"| n2
n2 e2@-->|"回退成功"| n3
n0 e3@-->|"允许尝试晋级"| n4
n4 e4@-->|"状态转换成功"| n5
n5 e5@-->|"另一次写入"| n6
n6 e6@-->|"写入失败"| n7
n2 e7@-->|"没有完成回退"| n4
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
class n0 host
class n2 error
class n5 store
class n7 error
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-r3-staging-two-phase-effects--L3-E1"></a>L3-E1 | 不符合晋级条件 | `src/service/sustain/StagingManager.ts#StagingManager` | indirect | promotes only due auto-approvable staging recipes through lifecycle events |  |
| <a id="e-r3-staging-two-phase-effects--L3-E2"></a>L3-E2 | 到期且允许自动处理 | `src/service/sustain/StagingManager.ts#StagingManager` | indirect | review outcome fail rolls a due auto-approvable entry back to pending instead of promoting |  |
| <a id="e-r3-staging-two-phase-effects--L3-E3"></a>L3-E3 | 回退成功 | `src/service/sustain/StagingManager.ts#StagingManager` | indirect | review outcome fail rolls a due auto-approvable entry back to pending instead of promoting |  |
| <a id="e-r3-staging-two-phase-effects--L3-E4"></a>L3-E4 | 允许尝试晋级 | `src/service/sustain/StagingManager.ts#StagingManager` | indirect | promotes only due auto-approvable staging recipes through lifecycle events | [J01 · 显式检查 readiness 并执行合法发布/晋级](../../journeys/j01.md#J01-06) |
| <a id="e-r3-staging-two-phase-effects--L3-E5"></a>L3-E5 | 状态转换成功 | `src/service/sustain/LifecycleStateMachine.ts#LifecycleStateMachine` | indirect | does not mutate the DB or emit a transition when the real durable write fails | [J01 · 显式检查 readiness 并执行合法发布/晋级](../../journeys/j01.md#J01-06) |
| <a id="e-r3-staging-two-phase-effects--L3-E6"></a>L3-E6 | 另一次写入 | `src/service/sustain/StagingManager.ts#StagingManager` | indirect | promotes only due auto-approvable staging recipes through lifecycle events | [J01 · 显式检查 readiness 并执行合法发布/晋级](../../journeys/j01.md#J01-06) |
| <a id="e-r3-staging-two-phase-effects--L3-E7"></a>L3-E7 | 写入失败 | `src/service/sustain/StagingManager.ts#StagingManager` | indirect | keeps active after a rejected metadata write and the next staging pass cannot repair it |  |
| <a id="e-r3-staging-two-phase-effects--L3-E8"></a>L3-E8 | 没有完成回退 | `src/service/sustain/StagingManager.ts#StagingManager` | none | 回退若返回 false 而非抛错，循环仍会尝试晋级，最终结果由当前状态与发布条件决定。 |  |

<a id="graph-comparison-pool"></a>

### 一条新约定究竟和谁比较？

图 ID：`comparison-pool` · F1 · 普通分析会从仓储取样。严格准入由调用方交给顾问已核对的完整集合。两条路线共用评分逻辑，但查询失败与集合不合法会产生不同结果。

```mermaid
flowchart TD
accTitle: 一条新约定究竟和谁比较？
accDescr: 普通分析会从仓储取样。严格准入由调用方交给顾问已核对的完整集合。两条路线共用评分逻辑，但查询失败与集合不合法会产生不同结果。
n0["普通候选"]
n1["加载可比较的条目"]
n2["按分类查询"]
n3["从四种状态补充"]
n4["最多比较30条"]
n5["已检查的完整集合"]
n6["校验条目身份"]
n7["评估价值与重叠"]
n8["记录告警并返回空集合"]
n9["拒绝本次准入"]
n0 e0@-->|"先读已有知识"| n1
n1 e1@-->|"指定分类"| n2
n2 e2@-->|"前缀补充后仍不足20条"| n3
n1 e3@-->|"未指定分类"| n3
n2 e4@-->|"已有足够候选"| n4
n3 e5@-->|"截取或补足"| n4
n4 e6@-->|"送入普通比较集"| n7
n5 e7@-->|"按已接受集合逐项映射"| n6
n6 e8@-->|"直接比较全部输入"| n7
n1 e9@-->|"仓储读取抛错"| n8
n8 e10@-->|"仍评估候选本身"| n7
n6 e11@-->|"空身份或重复ID"| n9
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
class n0 entry
class n2 store
class n3 store
class n5 host
class n8 error
class n9 error
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-comparison-pool--POOL-01"></a>POOL-01 | 先读已有知识 | `src/service/sustain/ConsolidationAdvisor.ts#ConsolidationAdvisor` | indirect | counts pending for ordinary comparison but excludes decaying |  |
| <a id="e-comparison-pool--POOL-02"></a>POOL-02 | 指定分类 | `src/service/sustain/ConsolidationAdvisor.ts#ConsolidationAdvisor` | indirect | counts pending for ordinary comparison but excludes decaying |  |
| <a id="e-comparison-pool--POOL-03"></a>POOL-03 | 前缀补充后仍不足20条 | `src/service/sustain/ConsolidationAdvisor.ts#ConsolidationAdvisor` | none | 阈值为代码分支，六状态实验只验证比较范围。 |  |
| <a id="e-comparison-pool--POOL-04"></a>POOL-04 | 未指定分类 | `src/service/sustain/ConsolidationAdvisor.ts#ConsolidationAdvisor` | indirect | bounds ordinary scoring after reading all rows and checks the full supplied corpus separately |  |
| <a id="e-comparison-pool--POOL-05"></a>POOL-05 | 已有足够候选 | `src/service/sustain/ConsolidationAdvisor.ts#ConsolidationAdvisor` | none | 此箭头描述分类查询路径，前缀补充也受剩余名额限制。 |  |
| <a id="e-comparison-pool--POOL-06"></a>POOL-06 | 截取或补足 | `src/service/sustain/ConsolidationAdvisor.ts#ConsolidationAdvisor` | indirect | bounds ordinary scoring after reading all rows and checks the full supplied corpus separately |  |
| <a id="e-comparison-pool--POOL-07"></a>POOL-07 | 送入普通比较集 | `src/service/sustain/ConsolidationAdvisor.ts#ConsolidationAdvisor` | indirect | bounds ordinary scoring after reading all rows and checks the full supplied corpus separately |  |
| <a id="e-comparison-pool--POOL-08"></a>POOL-08 | 按已接受集合逐项映射 | `src/service/knowledge/RecipeProductionGateway.ts#resolveStrictAdmissionAdvice` | none | 对应严格准入流程的真实网关分支。 |  |
| <a id="e-comparison-pool--POOL-09"></a>POOL-09 | 直接比较全部输入 | `src/service/sustain/ConsolidationAdvisor.ts#ConsolidationAdvisor` | indirect | bounds ordinary scoring after reading all rows and checks the full supplied corpus separately |  |
| <a id="e-comparison-pool--POOL-10"></a>POOL-10 | 仓储读取抛错 | `src/service/sustain/ConsolidationAdvisor.ts#ConsolidationAdvisor` | indirect | distinguishes failed ordinary lookup from invalid supplied corpus |  |
| <a id="e-comparison-pool--POOL-11"></a>POOL-11 | 仍评估候选本身 | `src/service/sustain/ConsolidationAdvisor.ts#ConsolidationAdvisor` | indirect | distinguishes failed ordinary lookup from invalid supplied corpus |  |
| <a id="e-comparison-pool--POOL-12"></a>POOL-12 | 空身份或重复ID | `src/service/sustain/ConsolidationAdvisor.ts#ConsolidationAdvisor` | indirect | distinguishes failed ordinary lookup from invalid supplied corpus |  |

<a id="graph-proposal-budget"></a>

### 为什么待定提案没有被清理？

图 ID：`proposal-budget` · F1 · 给 checkAndExecute 传入上限时，观察中的提案先占用扫描名额。剩下的名额才用于检查待定提案。读到一条和执行一条是两个计数。

```mermaid
flowchart TD
accTitle: 为什么待定提案没有被清理？
accDescr: 给 checkAndExecute 传入上限时，观察中的提案先占用扫描名额。剩下的名额才用于检查待定提案。读到一条和执行一条是两个计数。
n0["本轮扫描上限"]
n1["先取观察中的提案"]
n2["检查是否可评估"]
n3["跳过或继续等待"]
n4["评估提案"]
n5["按读回行数扣减"]
n6["查询待定提案"]
n7["标记过期"]
n0 e0@-->|"按提案时间从早到晚"| n1
n1 e1@-->|"逐条检查"| n2
n2 e2@-->|"观察期还没结束"| n3
n2 e3@-->|"通过时间检查"| n4
n1 e4@-->|"整批返回数含跳过项"| n5
n5 e5@-->|"用剩余名额扫描"| n6
n6 e6@-->|"超过14天"| n7
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
class n0 entry
class n1 store
class n6 store
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-proposal-budget--SWEEP-01"></a>SWEEP-01 | 按提案时间从早到晚 | `src/service/sustain/ProposalExecutor.ts#ProposalExecutor` | indirect | charges an unripe observing row against the pending expiry budget |  |
| <a id="e-proposal-budget--SWEEP-02"></a>SWEEP-02 | 逐条检查 | `src/service/sustain/ProposalExecutor.ts#ProposalExecutor` | indirect | charges an unripe observing row against the pending expiry budget |  |
| <a id="e-proposal-budget--SWEEP-03"></a>SWEEP-03 | 观察期还没结束 | `src/service/sustain/ProposalExecutor.ts#ProposalExecutor` | indirect | charges an unripe observing row against the pending expiry budget |  |
| <a id="e-proposal-budget--SWEEP-04"></a>SWEEP-04 | 通过时间检查 | `src/service/sustain/ProposalExecutor.ts#ProposalExecutor` | none | 观察期结束后继续评估，尚未承诺执行。 |  |
| <a id="e-proposal-budget--SWEEP-05"></a>SWEEP-05 | 整批返回数含跳过项 | `src/service/sustain/ProposalExecutor.ts#ProposalExecutor` | indirect | charges an unripe observing row against the pending expiry budget |  |
| <a id="e-proposal-budget--SWEEP-06"></a>SWEEP-06 | 用剩余名额扫描 | `src/service/sustain/ProposalExecutor.ts#ProposalExecutor` | indirect | charges an unripe observing row against the pending expiry budget |  |
| <a id="e-proposal-budget--SWEEP-07"></a>SWEEP-07 | 超过14天 | `src/domain/evolution/EvolutionPolicy.ts#EvolutionPolicy` | indirect | charges an unripe observing row against the pending expiry budget |  |

<a id="graph-dependencies-14"></a>

### 文件依赖精选 · 静态关系

图 ID：`dependencies-14` · F0 · 显式选择集内的实际导入；类型边不代表运行调用，动态未知保留在全量索引。

**谁受理提案，谁改正文？**

网关受理提案，执行器处理已存提案。两者都依赖状态机，执行器另从宿主取得正文补丁服务。

从 ProposalExecutor 读更新分支。ContentPatcher 处理正文，LifecycleStateMachine 校验并持久化状态。ConsolidationAdvisor 取候选、算相似度，只给出建议。网关与执行器通过提案记录交接，图上没有直接导入线。

补丁抛错时执行器可把结果视为空。普通更新可能恢复已发布并记为已执行，合并无改动则拒绝。先按条目 ID 读回正文与状态，再决定是否重试。

[PR-02](#e-proposal-update-and-failure--PR-02) · [PR-04](#e-proposal-update-and-failure--PR-04) · [PR-08](#e-proposal-update-and-failure--PR-08) · [POOL-02](#e-comparison-pool--POOL-02)

```mermaid
flowchart TD
accTitle: 文件依赖精选 · 静态关系
accDescr: 显式选择集内的实际导入；类型边不代表运行调用，动态未知保留在全量索引。
n0["sustain/ProposalExecutor.ts"]
n1["sustain/LifecycleStateMachine.ts"]
n2["sustain/ContentPatcher.ts"]
n3["sustain/ProposalGateway.ts"]
n4["sustain/StagingManager.ts"]
n5["sustain/RecipeImpactPlanner.ts"]
n6["sustain/ConsolidationAdvisor.ts"]
n7["knowledge/Lifecycle.ts"]
n8["similarity/RecipeSimilarity.ts"]
n9["logging/Logger.ts"]
n6 e0@-->|"值导入"| n7
n6 e1@-->|"混合导入"| n8
n6 e2@-->|"值导入"| n9
n2 e3@-->|"值导入"| n9
n1 e4@-->|"值导入"| n7
n1 e5@-->|"值导入"| n9
n0 e6@-->|"混合导入"| n8
n0 e7@-->|"值导入"| n9
n0 e8@-->|"类型导入"| n2
n0 e9@-->|"类型导入"| n1
n3 e10@-->|"值导入"| n9
n3 e11@-->|"类型导入"| n1
n5 e12@-->|"值导入"| n7
n5 e13@-->|"值导入"| n9
n5 e14@-->|"类型导入"| n3
n4 e15@-->|"值导入"| n9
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
class n9 store
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-dependencies-14--dep-14-0"></a>dep-14-0 | 值导入 | `src/service/sustain/ConsolidationAdvisor.ts:18 → src/domain/knowledge/Lifecycle.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-14--dep-14-1"></a>dep-14-1 | 混合导入 | `src/service/sustain/ConsolidationAdvisor.ts:19 → src/domain/similarity/RecipeSimilarity.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-14--dep-14-2"></a>dep-14-2 | 值导入 | `src/service/sustain/ConsolidationAdvisor.ts:25 → src/infrastructure/logging/Logger.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-14--dep-14-3"></a>dep-14-3 | 值导入 | `src/service/sustain/ContentPatcher.ts:22 → src/infrastructure/logging/Logger.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-14--dep-14-4"></a>dep-14-4 | 值导入 | `src/service/sustain/LifecycleStateMachine.ts:23 → src/domain/knowledge/Lifecycle.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-14--dep-14-5"></a>dep-14-5 | 值导入 | `src/service/sustain/LifecycleStateMachine.ts:24 → src/infrastructure/logging/Logger.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-14--dep-14-6"></a>dep-14-6 | 混合导入 | `src/service/sustain/ProposalExecutor.ts:21 → src/domain/similarity/RecipeSimilarity.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-14--dep-14-7"></a>dep-14-7 | 值导入 | `src/service/sustain/ProposalExecutor.ts:26 → src/infrastructure/logging/Logger.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-14--dep-14-8"></a>dep-14-8 | 类型导入 | `src/service/sustain/ProposalExecutor.ts:35 → src/service/sustain/ContentPatcher.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-14--dep-14-9"></a>dep-14-9 | 类型导入 | `src/service/sustain/ProposalExecutor.ts:36 → src/service/sustain/LifecycleStateMachine.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-14--dep-14-10"></a>dep-14-10 | 值导入 | `src/service/sustain/ProposalGateway.ts:17 → src/infrastructure/logging/Logger.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-14--dep-14-11"></a>dep-14-11 | 类型导入 | `src/service/sustain/ProposalGateway.ts:23 → src/service/sustain/LifecycleStateMachine.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-14--dep-14-12"></a>dep-14-12 | 值导入 | `src/service/sustain/RecipeImpactPlanner.ts:16 → src/domain/knowledge/Lifecycle.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-14--dep-14-13"></a>dep-14-13 | 值导入 | `src/service/sustain/RecipeImpactPlanner.ts:17 → src/infrastructure/logging/Logger.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-14--dep-14-14"></a>dep-14-14 | 类型导入 | `src/service/sustain/RecipeImpactPlanner.ts:27 → src/service/sustain/ProposalGateway.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-14--dep-14-15"></a>dep-14-15 | 值导入 | `src/service/sustain/StagingManager.ts:15 → src/infrastructure/logging/Logger.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |

### 导入与业务判断

**为什么尚未发布的约定也可能挡住新建？**　普通融合顾问用这个常量限定仓储查询。范围包含 pending、staging、active、evolving。待审核条目可以参与相似度判断，衰退和弃用条目不在这次数据库取样中。严格入口另用传入的完整集合。 [导入位置](#e-dependencies-14--dep-14-0) · [业务分支](#e-comparison-pool--POOL-02)

**哪部分会参与评分？**　同一行声明中，RecipeSimilarity 是普通导入，另外三项显式标为类型。已有条目的评分调用 compute，批内两两比较则另走候选相似度函数。两处阈值的含义不同。 [导入位置](#e-dependencies-14--dep-14-1) · [业务分支](#e-comparison-pool--POOL-07)

**允许从演化中回到已发布，就一定能恢复吗？**　转换表只核对方向。目标是 active 时，普通条目还要通过检索就绪检查，随后还要成功持久化。 [导入位置](#e-dependencies-14--dep-14-4) · [业务分支](#e-r3-staging-two-phase-effects--L3-E5)

**为什么类型导入旁边仍有真实调用？**　执行器通过构造参数取得补丁服务。这个 import 只说明类型，运行时由宿主装配实例，真实调用发生在 this.#contentPatcher.applyProposal。 [导入位置](#e-dependencies-14--dep-14-8) · [业务分支](#e-proposal-update-and-failure--PR-02)

**状态变化发生在哪里？**　状态机由宿主传入。更新提案先请求演化，再根据补丁结果申请暂存或恢复。仅看文件依赖无法判断转换是否成功。 [导入位置](#e-dependencies-14--dep-14-9) · [业务分支](#e-proposal-update-and-failure--PR-01)

## 失败后的状态与恢复责任

先检查已落盘状态，再决定恢复。自动动作只描述代码已执行的分支；显式恢复不能据提示文字推断为自动调用。

<a id="f-L3-ILLEGAL" class="stable-anchor"></a>
<a id="l3-illegal--实体不存在或fromto不在六态表" class="stable-anchor"></a>

### L3-ILLEGAL · 实体不存在或from→to不在六态表

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 原持久状态不变 |
| Core自动做什么 | 返回success=false与错误，不写新状态 |
| 谁显式恢复 | 宿主重读当前状态并选择合法迁移；不得直接改DB绕过 |
| 必须停止的条件 | 停止本次transition，非自动重试 |
| 源码定位 | `src/service/sustain/LifecycleStateMachine.ts#LifecycleStateMachine` |

```ts
error: `Invalid transition: ${fromState} → ${targetState}`,
```

关联：[生命周期合法转移与readiness](README.md#m-M14-01) · [暂存期结束后，发布还差哪一步？](README.md#graph-r3-staging-two-phase-effects) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/evolution](../../data/public-api.json)、[@alembic/core/sustain](../../data/public-api.json)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 显式检查 readiness 并执行合法发布/晋级](../../journeys/j01.md#J01-06)

断言关系：**none**。本次未绑定该负例的精确case，不借其他状态正例替代。

<a id="f-L3-READINESS" class="stable-anchor"></a>
<a id="l3-readiness--非guard知识转active时readinessreadyfalse" class="stable-anchor"></a>

### L3-READINESS · 非guard知识转active时readiness.ready=false

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 候选/中间态仍保留 |
| Core自动做什么 | 返回失败与readiness详情 |
| 谁显式恢复 | 补齐retrievalProfile/来源等实际违反项后显式重试transition/publish |
| 必须停止的条件 | 不发布、不fallback直接updateLifecycle |
| 源码定位 | `src/service/sustain/LifecycleStateMachine.ts#LifecycleStateMachine` |

```ts
error: 'Recipe retrieval readiness blocks active transition',
```

关联：[生命周期合法转移与readiness](README.md#m-M14-01) · [暂存期结束后，发布还差哪一步？](README.md#graph-r3-staging-two-phase-effects) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/evolution](../../data/public-api.json)、[@alembic/core/sustain](../../data/public-api.json)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 显式检查 readiness 并执行合法发布/晋级](../../journeys/j01.md#J01-06)

断言关系：**none**。该分支源码确定；本次未选择覆盖全部readiness缺项的同一case。

<a id="f-L3-REVIEW-FAIL" class="stable-anchor"></a>
<a id="l3-review-fail--到期autoapprovable条目有fail复核" class="stable-anchor"></a>

### L3-REVIEW-FAIL · 到期autoApprovable条目有fail复核

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | review记录仍在；成功rollback后lifecycle=pending、deadline清空 |
| Core自动做什么 | 尝试rollback；成功记rolledBack |
| 谁显式恢复 | 宿主修正内容/来源、重新复核并按合法路径进入staging |
| 必须停止的条件 | fail不能视为pass；若rollback自身抛错本轮中断；当前false返回会继续后续promote分支，不能泛化为无条件fail-closed |
| 源码定位 | `src/service/sustain/StagingManager.ts#StagingManager` |

```ts
if (entry.reviewOutcome === 'fail') {
```

关联：[到期晋级与发布元数据](README.md#m-M14-03) · [暂存期结束后，发布还差哪一步？](README.md#graph-r3-staging-two-phase-effects) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/evolution](../../data/public-api.json)、[@alembic/core/sustain](../../data/public-api.json)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 显式检查 readiness 并执行合法发布/晋级](../../journeys/j01.md#J01-06)

断言关系：**indirect**。`test/StagingManager.test.ts` · `review outcome fail rolls a due auto-approvable entry back to pending instead of promoting`

同case登记fail/pass，fail到期回pending，pass和缺复核按兼容路径到active（recovery）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(result.rolledBack.map((entry) => entry.id)).toEqual([failing.id]);
```

<a id="f-L3-NO-EXECUTOR" class="stable-anchor"></a>
<a id="l3-no-executor--到期候选但未注入lifecycle或transition返回successfalse" class="stable-anchor"></a>

### L3-NO-EXECUTOR · 到期候选但未注入lifecycle，或transition返回success=false

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 条目不由#promote写成active，保持waiting（以真实重读为准） |
| Core自动做什么 | warn并return false，checkAndPromote把它放waiting |
| 谁显式恢复 | 配置真实状态机/解决拒绝原因后由宿主再次checkAndPromote |
| 必须停止的条件 | 没有隐式直写active兼容fallback |
| 源码定位 | `src/service/sustain/StagingManager.ts#StagingManager` |

```ts
if (!this.#lifecycle) {
```

关联：[到期晋级与发布元数据](README.md#m-M14-03) · [暂存期结束后，发布还差哪一步？](README.md#graph-r3-staging-two-phase-effects) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/evolution](../../data/public-api.json)、[@alembic/core/sustain](../../data/public-api.json)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 显式检查 readiness 并执行合法发布/晋级](../../journeys/j01.md#J01-06)

断言关系：**none**。本次未定位缺lifecycle的具体负例case。

<a id="f-L3-PUBLISH-METADATA" class="stable-anchor"></a>
<a id="l3-publish-metadata--active转移已成功后续staging-publish-metadata写失败" class="stable-anchor"></a>

### L3-PUBLISH-METADATA · 状态已转为 active，第二次保存发布人、时间与暂存期限时被拒绝

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 第一次状态写入和已记录的事件仍在。探针中 publishedBy 仍为空，下一轮暂存扫描已找不到这条记录。 |
| Core自动做什么 | 错误上抛，无反向rollback到staging |
| 谁显式恢复 | 按原条目 ID 比对 Markdown 与数据库，分开检查 lifecycle、publishedBy、publishedAt 和 stagingDeadline。交给调用方决定怎样补齐发布信息。 |
| 必须停止的条件 | 不能把重跑暂存扫描当作修复。若第二次文件操作已经完成而数据库失败，还需先按分歧详情处理索引。 |
| 源码定位 | `src/service/sustain/StagingManager.ts#StagingManager` |

```ts
'staging-publish-metadata'
```

关联：[到期晋级与发布元数据](README.md#m-M14-03) · [暂存期结束后，发布还差哪一步？](README.md#graph-r3-staging-two-phase-effects) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/evolution](../../data/public-api.json)、[@alembic/core/sustain](../../data/public-api.json)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 显式检查 readiness 并执行合法发布/晋级](../../journeys/j01.md#J01-06)

相关运行证据

- [V11-B · 状态已写为 active 后，发布信息写入遭拒。下一次暂存扫描不再选中该条目。](../../evidence/README.md#case-V11-B) — 风险观察；所列断言已核验

断言关系：**indirect**。`alembic-core-architecture-atlas/probes/decision-paths.test.ts` · `keeps active after a rejected metadata write and the next staging pass cannot repair it`

状态已写为 active 后，发布信息写入遭拒。下一次暂存扫描不再选中该条目。（risk-observed）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(observed).toEqual({
        refused: 1,
        state: 'active',
        publisher: null,
        events: 1,
        nextPromoted: 0,
        nextWaiting: 0,
      });
```

<a id="f-L3-AUDIT" class="stable-anchor"></a>
<a id="l3-audit--状态持久化后eventreporecord失败" class="stable-anchor"></a>

### L3-AUDIT · 状态持久化后eventRepo.record失败

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 状态已变；返回event对象可能没有耐久审计记录 |
| Core自动做什么 | warn后继续signal并返回success |
| 谁显式恢复 | 宿主检查审计库与历史缺口；无自动事件重放保证 |
| 必须停止的条件 | 不能据event对象断言审计已落盘 |
| 源码定位 | `src/service/sustain/LifecycleStateMachine.ts#LifecycleStateMachine` |

```ts
`[LifecycleStateMachine] Failed to record transition event (table may not exist)`
```

关联：[生命周期合法转移与readiness](README.md#m-M14-01) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/evolution](../../data/public-api.json)、[@alembic/core/sustain](../../data/public-api.json)

断言关系：**none**。未绑定审计写失败case；源码明确容错，与状态写失败不同。

<a id="f-L3-CAP" class="stable-anchor"></a>
<a id="l3-cap--timeout的共享remaining预算耗尽" class="stable-anchor"></a>

### L3-CAP · timeout的共享remaining预算耗尽

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 剩余中间态仍存在；已处理状态不回滚 |
| Core自动做什么 | break后续状态扫描，返回本tick统计 |
| 谁显式恢复 | 宿主安排后续显式tick；先理解waiting/未到期项是否持续占窗口 |
| 必须停止的条件 | cap是本轮停止条件，不证明积压全部排空 |
| 源码定位 | `src/service/sustain/LifecycleStateMachine.ts#LifecycleStateMachine` |

```ts
if (remaining !== undefined && remaining <= 0) {
```

关联：[中间态timeout扫描](README.md#m-M14-04) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/evolution](../../data/public-api.json)、[@alembic/core/sustain](../../data/public-api.json)

相关运行证据

- [V11-D · 恰好 7 天时演化中的条目未超时，但占用了名额。再过 1 毫秒并扩大预算后，两种状态都发生迁移。](../../evidence/README.md#case-V11-D) — 边界观察；所列断言已核验

断言关系：**indirect**。`test/LifecycleStateMachineTimeouts.test.ts` · `cap：预算跨 timeout 状态共享，总扫描+迁移 ≤cap（evolving 先、pending 后）`

checkTimeouts(3)跨状态消费扫描预算，未处理pending继续保留（budget）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect((await knowledgeRepo.findById(p2.id))?.lifecycle).toBe('pending');
```

<a id="f-F14-POOL-READ" class="stable-anchor"></a>


### F14-POOL-READ · 普通融合比较时，仓储查询抛出异常

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 没有得到本次数据库的比较集合。现有知识仍在。 |
| Core自动做什么 | 记录告警并返回空集合。可选会话条目仍能补入。内容足够且没有其他条目时，仍可能给出新建建议。 |
| 谁显式恢复 | 核对仓储读取日志，恢复读取后用相同候选再次比较。另查网关是否已经受理过候选。 |
| 必须停止的条件 | 不能把空比较集合当作库中没有相似知识的证明。 |
| 源码定位 | `src/service/sustain/ConsolidationAdvisor.ts#ConsolidationAdvisor` |

```ts
ConsolidationAdvisor: failed to load recipes:
```

关联：[比较集与融合建议](README.md#m-M14-06) · [一条新约定究竟和谁比较？](README.md#graph-comparison-pool) · 包入口 [@alembic/core/evolution](../../data/public-api.json)

相关运行证据

- [V10-C · 普通读取出错时仍可能建议新建，传入重复身份的完整集合则被拒绝。](../../evidence/README.md#case-V10-C) — 风险观察；所列断言已核验

断言关系：**indirect**。`alembic-core-architecture-atlas/probes/decision-paths.test.ts` · `distinguishes failed ordinary lookup from invalid supplied corpus`

普通读取出错时仍可能建议新建，传入重复身份的完整集合则被拒绝。（risk-observed）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(outcome.action).toBe('create');
```

<a id="f-F14-PROPOSAL-BUDGET" class="stable-anchor"></a>


### F14-PROPOSAL-BUDGET · 观察中的记录填满本轮名额，但都未满足执行条件

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 待定提案仍在库中，甚至可能已超过过期期限。 |
| Core自动做什么 | 按观察记录的返回行数扣减，待定清理只读取剩余名额。 |
| 谁显式恢复 | 查看跳过原因和本轮 cap，再对照待定状态与 proposedAt。后续扫描必须实际获得剩余名额。 |
| 必须停止的条件 | 不能由 expired 为空推断没有到期项，也不能保证相同名额下下一轮就能处理。 |
| 源码定位 | `src/service/sustain/ProposalExecutor.ts#ProposalExecutor` |

```ts
remaining -= observing.length;
```

关联：[观察期与过期清理共享预算](README.md#m-M14-07) · [为什么待定提案没有被清理？](README.md#graph-proposal-budget) · 包入口 [@alembic/core/evolution](../../data/public-api.json)

相关运行证据

- [V11-A · 未到观察期的提案也会耗用扫描额度，额度扩大后才处理旧待定提案。](../../evidence/README.md#case-V11-A) — 边界观察；所列断言已核验

断言关系：**indirect**。`alembic-core-architecture-atlas/probes/decision-paths.test.ts` · `charges an unripe observing row against the pending expiry budget`

未到观察期的提案也会耗用扫描额度，额度扩大后才处理旧待定提案。（observed-boundary）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(observed).toEqual({
        skipped: 1,
        firstExpired: 0,
        afterOne: 'pending',
        secondExpired: 1,
        afterTwo: 'expired',
      });
```

<a id="f-F14-PATCH-REFUSED" class="stable-anchor"></a>


### F14-PATCH-REFUSED · 普通更新写入新条款时被文件端口拒绝

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 受控实验中旧文件、旧条款与数据库保持一致，条目回到 active，提案却显示 executed。 |
| Core自动做什么 | 补丁异常被捕获并返回 null。恢复 active 成功后，普通更新按跳过补丁记为已执行。 |
| 谁显式恢复 | 按提案 ID 查处理原因，再按条目 ID 对照文件、数据库和目标字段。先确认哪些写入已发生，不能仅依赖 executed。 |
| 必须停止的条件 | 不要把捕获所有补丁异常都理解为完全没有副作用。数据库失败、引用维护失败与本例的文件拒绝不同。 |
| 源码定位 | `src/service/sustain/ProposalExecutor.ts#ProposalExecutor` |

```ts
`[ProposalExecutor] ContentPatcher failed for proposal ${proposal.id}: ${err instanceof Error ? err.message : String(err)}`
```

关联：[提案补丁与维护恢复边界](README.md#m-M14-05) · [一次更新会走向哪里？](README.md#graph-proposal-update-and-failure) · 包入口 [@alembic/core/evolution](../../data/public-api.json)

相关运行证据

- [V11-C · 普通提案的正文写入被拒绝后仍显示已执行，文件和数据库都保留旧条款。](../../evidence/README.md#case-V11-C) — 风险观察；所列断言已核验

断言关系：**indirect**。`alembic-core-architecture-atlas/probes/decision-paths.test.ts` · `records executed for a failed ordinary content write while the old clause survives`

普通提案的正文写入被拒绝后仍显示已执行，文件和数据库都保留旧条款。（risk-observed）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(observed).toEqual({
        refused: 1,
        executed: 1,
        decision: 'executed',
        actualState: 'active',
        dbKeptOld: true,
        fileKeptOld: true,
      });
```


<!-- atlas:generated:end -->
