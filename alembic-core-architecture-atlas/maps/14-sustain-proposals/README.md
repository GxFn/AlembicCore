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
sourcePaths:
  - src/domain/evolution/EvolutionPolicy.ts
  - src/repository/evolution/GitDiffCheckpointRepository.ts
  - src/repository/evolution/LifecycleEventRepository.ts
  - src/repository/evolution/ProposalRepository.ts
  - src/repository/evolution/WarningRepository.ts
  - src/repository/evolution/index.ts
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
  - test/KnowledgeProductizationLifecycle.test.ts
  - test/LifecycleStateMachineTimeouts.test.ts
  - test/ProposalExecutorBounding.test.ts
  - test/StagingManager.test.ts
  - test/unit/ContentPatcher.test.ts
consumerRefs:
  - repository: Alembic
    path: lib/injection/modules/KnowledgeEvolutionModule.ts
    excerpt: return new ProposalExecutor(knowledgeRepo, proposalRepo, lifecycle, contentPatcher, edgeRepo);
    meaning: 真实宿主连接proposal仓储、生命周期、补丁执行和知识边仓储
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
          relation: none
          reason: R09的文件持久化异常被吞掉是已复现缺陷；既有产品case未覆盖此路径，不能用普通no-op测试当作异常成功证据。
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
          relation: none
          reason: R09的文件持久化异常被吞掉是已复现缺陷；既有产品case未覆盖此路径，不能用普通no-op测试当作异常成功证据。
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
          relation: none
          reason: R09的文件持久化异常被吞掉是已复现缺陷；既有产品case未覆盖此路径，不能用普通no-op测试当作异常成功证据。
      - id: PR-07
        from: patcher
        to: active
        label: 没有可用的修改
        kind: state
        source:
          path: src/service/sustain/ProposalExecutor.ts
          symbol: ProposalExecutor
          excerpt: "const nextState = patchResult?.success ? 'staging' : 'active';"
        test: &a1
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
        test: *a1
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
          relation: none
          reason: 无同case失败注入；根据await后无catch/rollback的调用链声明边界。
      - id: L3-E8
        from: fail
        to: transition
        label: "没有完成回退"
        kind: call
        source:
          path: src/service/sustain/StagingManager.ts
          symbol: StagingManager
          excerpt: const promoted = await this.#promote(entry);
        test:
          relation: none
          reason: 回退若返回 false 而非抛错，循环仍会尝试晋级，最终结果由当前状态与发布条件决定。
configPaths:
  - package.json
  - tsconfig.json
  - config/layer-contract.json
  - config/public-api-boundary.json
truthKind: current-code
baselineCommit: 84fa5b47a656e1fc4b0f93a069fc6ecd964f8cc5
reviewDepth: L3
reviewedAt: 2026-12-12
reviewOrigin: plans/review-2026-12-12/ledger.md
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
sourceFingerprint: b262c03ab3f50b53fca07f4e5188422fd055031677aebd84e0d5b031af27df0b
contextFingerprint: 17466bf0d6ca15c896d61dbc15cb9b1732c58d09021e91e983f54d004d175d58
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
    graphRefs: []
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
    graphRefs: []
    failureRefs: []
    apiRefs:
      - .
      - ./evolution
      - ./sustain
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
    trigger: active转移已成功，后续staging-publish-metadata写失败
    remainingState: lifecycle可能已active且审计/signal已发，publish metadata未完成或发生文件/DB分歧
    automaticAction: 错误上抛，无反向rollback到staging
    explicitRecovery: 宿主重读lifecycle与文件/DB，按失败类型sync/补写元数据；单纯再次扫staging可能不再选中此条目
    stopCondition: 不得把promoted列表缺项解释为active从未发生
    source:
      path: src/service/sustain/StagingManager.ts
      symbol: StagingManager
      excerpt: "'staging-publish-metadata'"
    test:
      relation: none
      reason: 未见该第二段失败的精确集成case；正常promotion测试不能证明两段原子。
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
---

不一定。比如有人提议把“设置超时”改成“设置 5 秒超时”。提案的处理结果、知识条目的状态和文件里的文字分别保存。即使提案已执行，正文仍可能是旧版本。

先看实际保存的文字，再看条目当前状态，最后核对提案的处理记录。普通更新允许没有内容变化，合并提案却必须真的产生修改。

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

关联：[暂存期结束后，发布还差哪一步？](README.md#graph-r3-staging-two-phase-effects) · [L3-REVIEW-FAIL · 到期autoApprovable条目有fail复核](README.md#f-L3-REVIEW-FAIL) · [L3-NO-EXECUTOR · 到期候选但未注入lifecycle，或transition返回success=false](README.md#f-L3-NO-EXECUTOR) · [L3-PUBLISH-METADATA · active转移已成功，后续staging-publish-metadata写失败](README.md#f-L3-PUBLISH-METADATA) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/evolution](../../data/public-api.json)、[@alembic/core/sustain](../../data/public-api.json)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 显式检查 readiness 并执行合法发布/晋级](../../journeys/j01.md#J01-06)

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

关联：[L3-CAP · timeout的共享remaining预算耗尽](README.md#f-L3-CAP) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/evolution](../../data/public-api.json)、[@alembic/core/sustain](../../data/public-api.json)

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

关联：未声明跨项关联 · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/evolution](../../data/public-api.json)、[@alembic/core/sustain](../../data/public-api.json)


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
| <a id="e-proposal-update-and-failure--PR-04"></a>PR-04 | 修改抛错 | `src/service/sustain/ProposalExecutor.ts#ProposalExecutor` | none | R09的文件持久化异常被吞掉是已复现缺陷；既有产品case未覆盖此路径，不能用普通no-op测试当作异常成功证据。 |  |
| <a id="e-proposal-update-and-failure--PR-05"></a>PR-05 | 未取得成功结果 | `src/service/sustain/ProposalExecutor.ts#ProposalExecutor` | none | R09的文件持久化异常被吞掉是已复现缺陷；既有产品case未覆盖此路径，不能用普通no-op测试当作异常成功证据。 |  |
| <a id="e-proposal-update-and-failure--PR-06"></a>PR-06 | 普通更新允许跳过 | `src/service/sustain/ProposalExecutor.ts#ProposalExecutor` | none | R09的文件持久化异常被吞掉是已复现缺陷；既有产品case未覆盖此路径，不能用普通no-op测试当作异常成功证据。 |  |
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
| <a id="e-r3-staging-two-phase-effects--L3-E7"></a>L3-E7 | 写入失败 | `src/service/sustain/StagingManager.ts#StagingManager` | none | 无同case失败注入；根据await后无catch/rollback的调用链声明边界。 |  |
| <a id="e-r3-staging-two-phase-effects--L3-E8"></a>L3-E8 | 没有完成回退 | `src/service/sustain/StagingManager.ts#StagingManager` | none | 回退若返回 false 而非抛错，循环仍会尝试晋级，最终结果由当前状态与发布条件决定。 |  |

<a id="graph-dependencies-14"></a>

### 文件依赖精选 · 静态关系

图 ID：`dependencies-14` · F0 · 显式选择集内的实际导入；类型边不代表运行调用，动态未知保留在全量索引。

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
n6 e0@-->|"value"| n7
n6 e1@-->|"mixed"| n8
n6 e2@-->|"value"| n9
n2 e3@-->|"value"| n9
n1 e4@-->|"value"| n7
n1 e5@-->|"value"| n9
n0 e6@-->|"mixed"| n8
n0 e7@-->|"value"| n9
n0 e8@-->|"type"| n2
n0 e9@-->|"type"| n1
n3 e10@-->|"value"| n9
n3 e11@-->|"type"| n1
n5 e12@-->|"value"| n7
n5 e13@-->|"value"| n9
n5 e14@-->|"type"| n3
n4 e15@-->|"value"| n9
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
| <a id="e-dependencies-14--dep-14-0"></a>dep-14-0 | value | `src/service/sustain/ConsolidationAdvisor.ts#<module>` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-14--dep-14-1"></a>dep-14-1 | mixed | `src/service/sustain/ConsolidationAdvisor.ts#<module>` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-14--dep-14-2"></a>dep-14-2 | value | `src/service/sustain/ConsolidationAdvisor.ts#<module>` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-14--dep-14-3"></a>dep-14-3 | value | `src/service/sustain/ContentPatcher.ts#<module>` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-14--dep-14-4"></a>dep-14-4 | value | `src/service/sustain/LifecycleStateMachine.ts#<module>` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-14--dep-14-5"></a>dep-14-5 | value | `src/service/sustain/LifecycleStateMachine.ts#<module>` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-14--dep-14-6"></a>dep-14-6 | mixed | `src/service/sustain/ProposalExecutor.ts#<module>` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-14--dep-14-7"></a>dep-14-7 | value | `src/service/sustain/ProposalExecutor.ts#<module>` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-14--dep-14-8"></a>dep-14-8 | type | `src/service/sustain/ProposalExecutor.ts#<module>` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-14--dep-14-9"></a>dep-14-9 | type | `src/service/sustain/ProposalExecutor.ts#<module>` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-14--dep-14-10"></a>dep-14-10 | value | `src/service/sustain/ProposalGateway.ts#<module>` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-14--dep-14-11"></a>dep-14-11 | type | `src/service/sustain/ProposalGateway.ts#<module>` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-14--dep-14-12"></a>dep-14-12 | value | `src/service/sustain/RecipeImpactPlanner.ts#<module>` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-14--dep-14-13"></a>dep-14-13 | value | `src/service/sustain/RecipeImpactPlanner.ts#<module>` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-14--dep-14-14"></a>dep-14-14 | type | `src/service/sustain/RecipeImpactPlanner.ts#<module>` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-14--dep-14-15"></a>dep-14-15 | value | `src/service/sustain/StagingManager.ts#<module>` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |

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

### L3-PUBLISH-METADATA · active转移已成功，后续staging-publish-metadata写失败

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | lifecycle可能已active且审计/signal已发，publish metadata未完成或发生文件/DB分歧 |
| Core自动做什么 | 错误上抛，无反向rollback到staging |
| 谁显式恢复 | 宿主重读lifecycle与文件/DB，按失败类型sync/补写元数据；单纯再次扫staging可能不再选中此条目 |
| 必须停止的条件 | 不得把promoted列表缺项解释为active从未发生 |
| 源码定位 | `src/service/sustain/StagingManager.ts#StagingManager` |

```ts
'staging-publish-metadata'
```

关联：[到期晋级与发布元数据](README.md#m-M14-03) · [暂存期结束后，发布还差哪一步？](README.md#graph-r3-staging-two-phase-effects) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/evolution](../../data/public-api.json)、[@alembic/core/sustain](../../data/public-api.json)

返回业务旅程：[一条约定怎样从候选变成搜索结果？ · 显式检查 readiness 并执行合法发布/晋级](../../journeys/j01.md#J01-06)

断言关系：**none**。未见该第二段失败的精确集成case；正常promotion测试不能证明两段原子。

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

断言关系：**indirect**。`test/LifecycleStateMachineTimeouts.test.ts` · `cap：预算跨 timeout 状态共享，总扫描+迁移 ≤cap（evolving 先、pending 后）`

checkTimeouts(3)跨状态消费扫描预算，未处理pending继续保留（budget）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect((await knowledgeRepo.findById(p2.id))?.lifecycle).toBe('pending');
```


<!-- atlas:generated:end -->
