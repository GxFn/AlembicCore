---
topicId: "13"
title: 规则检查与反馈
question: 零违规，意味着每条规则都检查过吗？
compare:
  - id: case-13-1
    title: 违规列表变短了，能说明什么？
    choices:
      - when: 规则编译失败
        result: 留下未能判断的记录
        why: 无效表达式会被跳过，并登记不确定结果。不能把这次缺席当作修复。
        edge: r3-guard-uncertainty/G3-E2
      - when: 检查器不可用
        result: 实际执行数可能为零
        why: 需要同时看检查器可用性与不确定项，再解释“没有违规”。
        edge: r3-guard-uncertainty/G3-E3
      - when: 上次的违规消失
        result: 产生一条使用反馈
        why: 反馈流程比较两次结果。还应核对规则和检查能力，差集本身无法证明修复原因。
        edge: guard-audit-feedback/GD-06
  - id: case-13-2
    title: 同一条边界约束为什么只在一处出现？
    choices:
      - when: 传入知识仓储
        result: 也能选中边界约束
        why: 对合法状态，仓储允许 kind 为 rule 或 knowledgeType 为 boundary-constraint。仍然要有可执行的 guards。
        edge: guard-source-selection/RULE-03
      - when: 只传入数据库
        result: 按规则类型查询
        why: 兼容读取只查 kind 为 rule。测试中特意把边界约束的 kind 设为 pattern，因而没有被这一入口选中。
        edge: guard-source-selection/RULE-04
      - when: 规则处于衰退观察
        result: 错误级别降为警告
        why: 两条路径都能加载 decaying 中的规则，组装时把 error 改为 warning。
        edge: guard-source-selection/RULE-08
sourcePaths:
  - src/domain/knowledge/Lifecycle.ts
  - src/guard.ts
  - src/repository/guard/GuardViolationRepository.ts
  - src/repository/guard/index.ts
  - src/repository/knowledge/KnowledgeRepositoryImpl.ts
  - src/repository/search/SearchRepoAdapter.ts
  - src/service/guard/EnhancementGuardRules.ts
  - src/service/guard/ExclusionManager.ts
  - src/service/guard/GuardCheckEngine.ts
  - src/service/guard/GuardCodeChecks.ts
  - src/service/guard/GuardCrossFileChecks.ts
  - src/service/guard/GuardFeedbackLoop.ts
  - src/service/guard/GuardPatternUtils.ts
  - src/service/guard/GuardService.ts
  - src/service/guard/RuleLearner.ts
  - src/service/guard/UncertaintyCollector.ts
  - src/service/guard/ViolationsStore.ts
  - src/service/guard/index.ts
testPaths:
  - alembic-core-architecture-atlas/probes/decision-paths.test.ts
  - test/GuardCheckEngine.test.ts
  - test/GuardImmuneSystem.test.ts
  - test/GuardServicePersistence.test.ts
  - test/support/knowledge-runtime.ts
consumerRefs:
  - repository: Alembic
    path: lib/injection/modules/GuardModule.ts
    excerpt: "fileStore: ct.get('knowledgeFileWriter'),"
    meaning: 规则生命周期真实注入知识文件真相端口；引擎另接配置、知识仓储与信号
  - repository: Alembic
    path: lib/injection/modules/GuardModule.ts
    excerpt: "knowledgeRepo: ct.get('knowledgeRepository') as KnowledgeRepository,"
    meaning: 该宿主创建检查引擎时显式传入知识仓储，按仓储的类型条件加载自定义规则。
  - repository: AlembicPlugin
    path: lib/injection/modules/GuardModule.ts
    excerpt: "knowledgeRepo: ct.get('knowledgeRepository') as KnowledgeRepository,"
    meaning: 该宿主创建检查引擎时显式传入知识仓储，按仓储的类型条件加载自定义规则。
risks:
  - R03：auditFiles聚合丢层计数/skip，uncertain结果可能仍显示100% checkCoverage。
  - R04：注入/global RegExp跨行复用未清lastIndex，可交替漏报连续命中。
  - 违规消失到自动usage是启发式反馈；不等于人工验证实际采用修复。
diagrams:
  - id: guard-audit-feedback
    title: "一次检查会经过哪些范围"
    viewType: F1
    description: "先按文件和语言筛选适用规则。批量检查还会处理跨文件问题，最后再把结果交给反馈流程。"
    nodes:
      - id: batch
        label: "批量检查"
        role: service
        path: src/service/guard/GuardCheckEngine.ts
        symbol: GuardCheckEngine
      - id: single
        label: "单个文件"
        role: service
        path: src/service/guard/GuardCheckEngine.ts
        symbol: GuardCheckEngine
      - id: checks
        label: "适用的规则"
        role: service
        path: src/service/guard/GuardCheckEngine.ts
        symbol: GuardCheckEngine
      - id: cross
        label: "跨文件检查"
        role: service
      - id: report
        label: "违规与不确定项"
        role: state
      - id: feedback
        label: "宿主提交反馈"
        role: service
        path: src/service/guard/GuardFeedbackLoop.ts
        symbol: GuardFeedbackLoop
      - id: usage
        label: "记录使用情况"
        role: port
    edges:
      - id: GD-01
        from: batch
        to: single
        label: "逐文件读取"
        kind: call
        source:
          path: src/service/guard/GuardCheckEngine.ts
          symbol: GuardCheckEngine
          excerpt: const result = this.auditFile(filePath, content, { ...options, isTest });
        test:
          relation: indirect
          path: test/GuardCheckEngine.test.ts
          caseTitle: summarizes batch audit and cross-file violations
          anchorSymbol: engine
          assertedBehavior: 通过beforeEach构造的engine.auditFiles调用；结果含四文件与跨文件重复category违规
          assertionExcerpt: expect(result.summary.filesChecked).toBe(4);
          scenarioKind: positive
      - id: GD-02
        from: single
        to: checks
        label: "按语言和范围筛选"
        kind: call
        source:
          path: src/service/guard/GuardCheckEngine.ts
          symbol: GuardCheckEngine
          excerpt: const violations = this.checkCode(code, language, { ...options, filePath });
        test:
          relation: indirect
          path: test/GuardCheckEngine.test.ts
          caseTitle: returns full single-file audit result
          anchorSymbol: engine
          assertedBehavior: 经auditFile调用checkCode，返回违规摘要和未知数组
          assertionExcerpt: expect(result.uncertainResults).toBeInstanceOf(Array);
          scenarioKind: positive
      - id: GD-03
        from: batch
        to: cross
        label: "再看跨文件问题"
        kind: call
        source:
          path: src/service/guard/GuardCheckEngine.ts
          symbol: GuardCheckEngine
          excerpt: const crossFileViolations = runCrossFileChecks(files, {
        test:
          relation: indirect
          path: test/GuardCheckEngine.test.ts
          caseTitle: summarizes batch audit and cross-file violations
          anchorSymbol: engine
          assertedBehavior: 通过beforeEach构造的engine.auditFiles调用；结果含四文件与跨文件重复category违规
          assertionExcerpt: expect(result.summary.filesChecked).toBe(4);
          scenarioKind: positive
      - id: GD-04
        from: batch
        to: report
        label: "汇总结果"
        kind: data
        source:
          path: src/service/guard/GuardCheckEngine.ts
          symbol: GuardCheckEngine
          excerpt: aggregateCollector.addUncertain(u.ruleId, u.message, u.layer, u.reason, u.detail);
        test:
          relation: none
          reason: 已有batch测试只断言报告存在；未对R03反例作产品回归，不能据此声称覆盖率正确。
      - id: GD-05
        from: feedback
        to: report
        label: "比较前后两次报告"
        kind: data
        source:
          path: src/service/guard/GuardFeedbackLoop.ts
          symbol: GuardFeedbackLoop
          excerpt: const previousRuns = this.violationsStore.getRunsByFile(filePath);
        test:
          relation: direct
          path: test/GuardImmuneSystem.test.ts
          caseTitle: auto-confirms Recipe usage when previous violations disappear
          anchorSymbol: GuardFeedbackLoop
          assertedBehavior: case构造loop后调用processFixDetection，消失的违规映射到Recipe使用反馈
          assertionExcerpt: "expect(confirmations).toEqual([{ action: 'insert', recipeId:
            'safe-eval-alternative' }]);"
          scenarioKind: positive
      - id: GD-06
        from: feedback
        to: usage
        label: "识别消失的违规"
        kind: call
        source:
          path: src/service/guard/GuardFeedbackLoop.ts
          symbol: GuardFeedbackLoop
          excerpt: this.feedbackCollector.record('insert', fixRecipeId, {
        test:
          relation: direct
          path: test/GuardImmuneSystem.test.ts
          caseTitle: auto-confirms Recipe usage when previous violations disappear
          anchorSymbol: GuardFeedbackLoop
          assertedBehavior: case构造loop后调用processFixDetection，消失的违规映射到Recipe使用反馈
          assertionExcerpt: "expect(confirmations).toEqual([{ action: 'insert', recipeId:
            'safe-eval-alternative' }]);"
          scenarioKind: positive
  - id: r3-guard-uncertainty
    title: "一次违规消失能说明什么"
    description: "规则编译失败会留下不确定项。反馈流程可以观察到两次报告的差集，但仍需确认检查能力和范围是否相同。"
    viewType: R0
    nodes:
      - id: rules
        label: 筛选后的规则
        role: entry
      - id: regex
        label: regex编译/执行
        role: service
      - id: ast
        label: AST Layer1
        role: service
      - id: unknown
        label: skip + uncertain
        role: state
      - id: report
        label: |-
          能力报告
          R03聚合限制
        role: evidence
      - id: feedback
        label: 历史差集反馈
        role: service
      - id: current
        label: 当前/历史violations集合
        role: evidence
    edges:
      - id: G3-E1
        from: rules
        to: regex
        label: 按规则编译pattern
        kind: call
        source:
          path: src/service/guard/GuardCheckEngine.ts
          symbol: GuardCheckEngine
          excerpt: re = compilePattern(rule.pattern);
        test:
          relation: none
          reason: 源码调用；本图不声明正则全覆盖。
      - id: G3-E2
        from: regex
        to: unknown
        label: 编译失败记unknown
        kind: state
        source:
          path: src/service/guard/GuardCheckEngine.ts
          symbol: GuardCheckEngine
          excerpt: "`Pattern compilation failed: ${rule.pattern}`"
        test:
          relation: none
          reason: 未绑定该分支case。
      - id: G3-E3
        from: ast
        to: unknown
        label: unavailable执行数为0
        kind: state
        source:
          path: src/service/guard/GuardCheckEngine.ts
          symbol: GuardCheckEngine
          excerpt: this._uncertaintyCollector.recordLayerStats('ast', astRules.length, 0);
        test:
          relation: none
          reason: 未绑定该分支case。
      - id: G3-E4
        from: unknown
        to: report
        label: 报告保留uncertain条目
        kind: data
        source:
          path: src/service/guard/UncertaintyCollector.ts
          symbol: UncertaintyCollector
          excerpt: "uncertainResults: [...this.#uncertainResults],"
        test:
          relation: none
          reason: 报告生成与批量统计完整性是不同保证。
      - id: G3-E5
        from: feedback
        to: current
        label: 使用当前/历史违规差集；能力变化需人工判断
        kind: data
        source:
          path: src/service/guard/GuardFeedbackLoop.ts
          symbol: GuardFeedbackLoop
          excerpt: const currentRuleIds = new Set((currentResult.violations || []).map((v) => v.ruleId));
        test:
          relation: indirect
          path: test/GuardImmuneSystem.test.ts
          caseTitle: auto-confirms Recipe usage when previous violations disappear
          anchorSymbol: loop
          assertedBehavior: 真实loop比较history/current，mock反馈收集器收到usage；不是宿主修复采用证明
          assertionExcerpt: "expect(confirmations).toEqual([{ action: 'insert', recipeId:
            'safe-eval-alternative' }]);"
          scenarioKind: positive
  - id: guard-source-selection
    title: 同一数据库，为何加载的规则不同？
    description: 先看引擎构造时有没有注入知识仓储。两条数据库读取路径使用相同的生命周期集合，条目类型条件却有区别。这里讨论的是规则加载，尚未执行匹配。
    viewType: F1
    nodes:
      - id: guard-source-selection-n0
        label: 构造检查引擎
        role: entry
      - id: guard-source-selection-n1
        label: 注入知识仓储
        role: service
      - id: guard-source-selection-n2
        label: 仅提供数据库
        role: service
      - id: guard-source-selection-n3
        label: 规则或边界约束
        role: store
      - id: guard-source-selection-n4
        label: 只取规则
        role: store
      - id: guard-source-selection-n5
        label: 读取约束里的检查项
        role: coordinator
      - id: guard-source-selection-n6
        label: 保留规则级别
        role: state
      - id: guard-source-selection-n7
        label: 错误降为警告
        role: state
    edges:
      - id: RULE-01
        from: guard-source-selection-n0
        to: guard-source-selection-n1
        label: 优先选择仓储
        kind: binding
        source:
          path: src/service/guard/GuardCheckEngine.ts
          symbol: GuardCheckEngine
          excerpt: options.knowledgeRepo ??
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: distinguishes repository and raw rule selection on the same database
          anchorSymbol: GuardCheckEngine
          assertionExcerpt: expect(injected).toEqual([...raw, 'atlas-boundary:error'].sort());
          assertedBehavior: 两种读取方式都把衰退中的 error 降为 warning。显式标为 pattern 的边界约束只由注入的仓储选中。
          scenarioKind: observed-boundary
      - id: RULE-02
        from: guard-source-selection-n0
        to: guard-source-selection-n2
        label: 没有仓储时使用适配器
        kind: binding
        source:
          path: src/service/guard/GuardCheckEngine.ts
          symbol: GuardCheckEngine
          excerpt: "? new RawDbGuardAdapter(this.db)"
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: distinguishes repository and raw rule selection on the same database
          anchorSymbol: GuardCheckEngine
          assertionExcerpt: expect(injected).toEqual([...raw, 'atlas-boundary:error'].sort());
          assertedBehavior: 两种读取方式都把衰退中的 error 降为 warning。显式标为 pattern 的边界约束只由注入的仓储选中。
          scenarioKind: observed-boundary
      - id: RULE-03
        from: guard-source-selection-n1
        to: guard-source-selection-n3
        label: 四种状态内放宽类型
        kind: data
        source:
          path: src/repository/knowledge/KnowledgeRepositoryImpl.ts
          symbol: KnowledgeRepositoryImpl
          excerpt: eq(knowledgeEntries.knowledgeType, 'boundary-constraint')
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: distinguishes repository and raw rule selection on the same database
          anchorSymbol: GuardCheckEngine
          assertionExcerpt: expect(injected).toEqual([...raw, 'atlas-boundary:error'].sort());
          assertedBehavior: 两种读取方式都把衰退中的 error 降为 warning。显式标为 pattern 的边界约束只由注入的仓储选中。
          scenarioKind: observed-boundary
      - id: RULE-04
        from: guard-source-selection-n2
        to: guard-source-selection-n4
        label: 四种状态内限定类型
        kind: data
        source:
          path: src/repository/search/SearchRepoAdapter.ts
          symbol: RawDbGuardAdapter
          excerpt: FROM knowledge_entries WHERE kind = 'rule' AND lifecycle IN
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: distinguishes repository and raw rule selection on the same database
          anchorSymbol: GuardCheckEngine
          assertionExcerpt: expect(injected).toEqual([...raw, 'atlas-boundary:error'].sort());
          assertedBehavior: 两种读取方式都把衰退中的 error 降为 warning。显式标为 pattern 的边界约束只由注入的仓储选中。
          scenarioKind: observed-boundary
      - id: RULE-05
        from: guard-source-selection-n3
        to: guard-source-selection-n5
        label: 解析已保存的约束
        kind: data
        source:
          path: src/service/guard/GuardCheckEngine.ts
          symbol: GuardCheckEngine
          excerpt: guards = constraints.guards || [];
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: distinguishes repository and raw rule selection on the same database
          anchorSymbol: GuardCheckEngine
          assertionExcerpt: expect(injected).toEqual([...raw, 'atlas-boundary:error'].sort());
          assertedBehavior: 两种读取方式都把衰退中的 error 降为 warning。显式标为 pattern 的边界约束只由注入的仓储选中。
          scenarioKind: observed-boundary
      - id: RULE-06
        from: guard-source-selection-n4
        to: guard-source-selection-n5
        label: 走同一解析流程
        kind: data
        source:
          path: src/service/guard/GuardCheckEngine.ts
          symbol: GuardCheckEngine
          excerpt: guards = constraints.guards || [];
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: distinguishes repository and raw rule selection on the same database
          anchorSymbol: GuardCheckEngine
          assertionExcerpt: expect(injected).toEqual([...raw, 'atlas-boundary:error'].sort());
          assertedBehavior: 两种读取方式都把衰退中的 error 降为 warning。显式标为 pattern 的边界约束只由注入的仓储选中。
          scenarioKind: observed-boundary
      - id: RULE-07
        from: guard-source-selection-n5
        to: guard-source-selection-n6
        label: 其他已指定级别
        kind: data
        source:
          path: src/service/guard/GuardCheckEngine.ts
          symbol: GuardCheckEngine
          excerpt: const rawSeverity = (g.severity || 'warning') as string;
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: distinguishes repository and raw rule selection on the same database
          anchorSymbol: GuardCheckEngine
          assertionExcerpt: expect(injected).toEqual([...raw, 'atlas-boundary:error'].sort());
          assertedBehavior: 两种读取方式都把衰退中的 error 降为 warning。显式标为 pattern 的边界约束只由注入的仓储选中。
          scenarioKind: observed-boundary
      - id: RULE-08
        from: guard-source-selection-n5
        to: guard-source-selection-n7
        label: 衰退中且原为错误
        kind: state
        source:
          path: src/service/guard/GuardCheckEngine.ts
          symbol: GuardCheckEngine
          excerpt: "severity: isDecaying && rawSeverity === 'error' ? 'warning' : rawSeverity,"
        test:
          relation: indirect
          path: alembic-core-architecture-atlas/probes/decision-paths.test.ts
          caseTitle: distinguishes repository and raw rule selection on the same database
          anchorSymbol: GuardCheckEngine
          assertionExcerpt: expect(injected).toEqual([...raw, 'atlas-boundary:error'].sort());
          assertedBehavior: 两种读取方式都把衰退中的 error 降为 warning。显式标为 pattern 的边界约束只由注入的仓储选中。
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
    chooseReader:
      path: src/service/guard/GuardCheckEngine.ts
      symbol: GuardCheckEngine
      start: 625
      end: 634
      match: RawDbGuardAdapter
    selectRaw:
      path: src/repository/search/SearchRepoAdapter.ts
      symbol: RawDbGuardAdapter.findGuardRulesSync
      start: 206
      end: 213
      match: kind = 'rule'
    getRows:
      path: src/service/guard/GuardCheckEngine.ts
      symbol: GuardCheckEngine.getRules
      start: 716
      end: 724
      match: findGuardRulesSync
    decode:
      path: src/service/guard/GuardCheckEngine.ts
      symbol: GuardCheckEngine.getRules
      start: 729
      end: 736
      match: constraints.guards
    severity:
      path: src/service/guard/GuardCheckEngine.ts
      symbol: GuardCheckEngine.getRules
      start: 754
      end: 764
      match: isDecaying
    badRegex:
      path: src/service/guard/GuardCheckEngine.ts
      symbol: GuardCheckEngine
      start: 911
      end: 931
      match: invalid_regex
  groups:
    - id: guard
      label: 规则读取
      question: 同一条超时规则，换个读取入口就不见了？
      subject: 固定同库的 atlas-boundary，kind 为 pattern、knowledgeType 为 boundary-constraint。另放一条 decaying 的普通 error 规则用于核对降级。
      axes:
        - 读取入口
        - 边界条目
        - 下一动作
      fields:
        - - port
          - 读取端口
          - knowledgeRepo
          - 未选择
        - - row
          - 边界条目
          - findGuardRulesSync
          - 尚未查询
        - - selected
          - 边界规则
          - getRules · atlas-boundary
          - 未加载
        - - scan
          - 执行结果
          - uncertainResults
          - 未执行
      contract: "@alembic/core/guard · GuardCheckEngine 先选择构造时注入的知识仓储，其次才是 RawDbGuardAdapter。两者都限定 staging、active、evolving 和
        decaying。getRules 只返回规则列表，不能从缺项断言代码合规。"
      steps:
        RULE-01:
          edge: RULE-01
          actor: GuardCheckEngine
          action: 选知识仓储
          rule: 构造参数传入 knowledgeRepo，优先使用。
          result: 本次通过仓储加载自定义规则。
          changes:
            port: 知识仓储
          source: chooseReader
        RULE-02:
          edge: RULE-02
          actor: GuardCheckEngine
          action: 选数据库
          rule: 只传数据库，构造 RawDbGuardAdapter。
          result: 不会再走知识仓储的联合类型条件。
          changes:
            port: 数据库适配器
          source: chooseReader
        RULE-03:
          edge: RULE-03
          actor: 知识仓储
          action: 选中边界记录
          rule: kind 为 rule 或 knowledgeType 为 boundary-constraint，且状态在允许集合。
          result: 这条 active 的 pattern 记录满足第二项。
          changes:
            row: 已选中 · active
          source: RULE-03
        RULE-04:
          edge: RULE-04
          actor: 数据库适配器
          action: 排除边界记录
          rule: SQL 只匹配 kind = rule。
          result: 该条目到此停止。库中其他合格的普通规则仍可独立被加载。
          changes:
            row: 未选中 · kind
            selected: 未加载
          source: selectRaw
        RULE-05:
          edge: RULE-05
          actor: getRules
          action: 解析规则
          rule: 从 constraints.guards 读取规则，按语言匹配。
          result: 边界规则已解析，下一步才决定严重级别。
          changes:
            selected: 已解析
          source: decode
        RULE-07:
          edge: RULE-07
          actor: getRules
          action: 保留原级别
          rule: 该边界规则为 active，且原始级别为 error。
          result: 保留 error。另一个普通 decaying 对照项会降为 warning。
          changes:
            selected: 已加载 · error
          source: severity
        G3-E2:
          edge: G3-E2
          actor: 正则检查
          action: 跳过无效表达式
          rule: 另设同一条目携带非法正则，执行检查时编译失败。
          result: 该规则登记 invalid_regex 并跳过匹配。
          changes:
            scan: 跳过 · invalid_regex
          source: badRegex
        G3-E4:
          edge: G3-E4
          actor: UncertaintyCollector
          action: 保留未知项
          rule: 汇总已跳过与无法判断的项目。
          result: 未知项保留，不能据此认定违规已消失。
          changes:
            scan: 无法判断 · uncertain
      cases:
        - id: repo
          title: 注入知识仓储
          inputs:
            - 知识仓储
            - active · 有效表达式
            - 只取规则
          path:
            - RULE-01
            - RULE-03
            - RULE-05
            - RULE-07
          final: 边界规则在列表里，尚未运行检查。
          returned: atlas-boundary:error
          remains: 规则能被加载，与给定代码是否触发是两次判断。
          route: repo
          against: raw
        - id: raw
          title: 只传数据库
          inputs:
            - 数据库适配器
            - active · 有效表达式
            - 只取规则
          path:
            - RULE-02
            - RULE-04
          final: 库里仍有这条记录，列表里却没有它。
          returned: 缺少 atlas-boundary
          remains: 先核对构造参数与 kind。独立对照的普通衰退项在两种入口均降为 warning。
          route: raw
          against: repo
        - id: unknown
          title: 规则编译失败
          inputs:
            - 知识仓储
            - active · 无效表达式
            - 执行正则检查
          path:
            - RULE-01
            - RULE-03
            - RULE-05
            - RULE-07
            - G3-E2
            - G3-E4
          final: 规则可以载入，但编译时被跳过。
          returned: invalid_regex
          remains: 本例同时改变表达式和操作范围。修正表达式后应重新检查相同范围，报告差集无法自动证明修复。
          route: unknown
          against: repo
          boundary: 仅源码推导。V12-C 比较有效规则的列表，没有编译这条无效正则。
readingLab:
  title: "规则没有报错，是修好了吗？"
  record: "正文里写了超时，仍要有可执行的 constraints.guards。比较同一数据库中的两种规则读取方式，再判断本次检查是否真的运行。"
  contract: "@alembic/core/guard 中的 GuardCheckEngine 接受知识仓储或数据库适配器，getRules 返回选中的规则。规则列表、检查结果和反馈差集分别核对，宿主决定如何处理报告。"
  rows: [["边界约束","active·pattern","知识类型与kind"],["普通规则","decaying·error","实际severity"],["规则状态","六种状态","GUARD_LIFECYCLES"]]
  citations:
    guardTest:
      path: "alembic-core-architecture-atlas/probes/decision-paths.test.ts"
      symbol: "distinguishes repository and raw rule selection on the same database"
      start: 443
      end: 449
      match: "expect(injected)"
      relation: "indirect"
    RULE-03:
      path: "src/repository/knowledge/KnowledgeRepositoryImpl.ts"
      symbol: "KnowledgeRepositoryImpl.findGuardRulesSync"
      start: 792
      end: 801
      match: "eq(knowledgeEntries.knowledgeType, 'boundary-constraint')"
  routes:
    - id: "repo"
      title: "注入知识仓储"
      answer: "边界约束会被选中。衰退中的 error 降为 warning。"
      path: [["RULE-01","选择知识仓储"],["RULE-03","读取规则和边界"],["RULE-05","解析约束"],["RULE-08","衰退降级"]]
      values: ["启用 · error","启用 · warning","4 种进入范围"]
      stop: "知识仓储匹配 kind 为 rule 或 knowledgeType 为 boundary-constraint 的记录。"
      check: "检查实际规则 ID、语言与文件范围。pending 和 deprecated 不在此集合内。"
      boundary: "V12-C 用同一数据库比较两种 getRules 的返回值，未执行实际代码检查。"
      assertion: "guardTest"
      run: "V12-C"
      compare: "RULE-03"
    - id: "raw"
      title: "只传数据库"
      answer: "适配器只取 kind 为 rule 的记录，这条 pattern 边界约束不在结果里。"
      path: [["RULE-02","选择数据库适配器"],["RULE-04","只读取规则"],["RULE-06","解析约束"],["RULE-08","衰退降级"]]
      values: ["未选中","启用 · warning","4 种进入范围"]
      stop: "数据库路径未选择 pattern 类型的边界约束。两条路径都读取 staging、active、evolving、decaying。"
      check: "先查构造参数，再按同一 ID 对照规则列表。记录仍可能保存在数据库中。"
      boundary: "V12-C 只证明所测两组输入的规则差异，不能把规则缺席当成问题已消失。"
      assertion: "guardTest"
      run: "V12-C"
      compare: "RULE-04"
    - id: "unknown"
      title: "规则无法执行"
      answer: "模式编译失败时保留不确定项。违规消失不足以确认修复。"
      path: [["G3-E1","尝试编译"],["G3-E2","标记未知"],["G3-E4","汇总不确定项"]]
      values: ["取决于读取路径","严重级别另核对","入选不保证执行"]
      stop: "该规则未产生有效检查结论，报告仍可汇总其他规则的结果。"
      check: "先修正表达式并核对检查能力，再用相同范围重查。"
      boundary: "这里只追踪编译和报告源码。反馈差集的用例并不覆盖编译故障。"
      compare: "G3-E2"
dependencyGuide:
  title: Guard 怎样区分违规消失和检查缺失？
  lead: 从 guard.ts 进入检查引擎。引擎读取持久化约束，收集器保留无法判断的项目。反馈模块比较两份报告。
  authority: GuardCheckEngine 读取 knowledge_entries 中的 constraints.guards。知识仓储接收规则和 boundary-constraint，备用适配器只读 kind 为 rule 的记录。index.ts 重新导出引擎与反馈模块，执行顺序要查调用方。
  failure: 查询或约束解析失败可能让自定义规则缺席。模式无法编译时可记录不确定项。两次报告的差集只说明本次未再报告，先核对规则来源和执行能力再认定修复。
  proof: [guard-source-selection/RULE-03, guard-source-selection/RULE-04, guard-source-selection/RULE-05, r3-guard-uncertainty/G3-E2, r3-guard-uncertainty/G3-E5]
  files:
    src/service/guard/GuardCheckEngine.ts: [service, 执行规则检查, entry]
    src/service/guard/GuardFeedbackLoop.ts: [service, 比较违规报告, main]
    src/service/guard/GuardService.ts: [service, 提供检查服务, main]
    src/service/guard/UncertaintyCollector.ts: [store, 记录不确定项, main]
    src/guard.ts: [entry, 组装规则检查, main]
    src/events.ts: [contract, 定义事件, more]
    src/search.ts: [entry, 接入搜索, more]
    src/service/guard/index.ts: [entry, 汇总检查模块, main]
    src/service/search/SearchEngine.ts: [service, 执行检索, more]
    src/service/search/SearchTypes.ts: [contract, 约束检索响应, more]
dependencySelection:
  - src/service/guard/GuardCheckEngine.ts
  - src/service/guard/GuardFeedbackLoop.ts
  - src/service/guard/GuardService.ts
  - src/service/guard/UncertaintyCollector.ts
  - src/guard.ts
  - src/events.ts
  - src/search.ts
  - src/service/guard/index.ts
  - src/service/search/SearchEngine.ts
  - src/service/search/SearchTypes.ts
sourceFingerprint: 93baec16fc310121b3134799a3b46c5312570e7d46312e2a65d39e6a209cc8fc
contextFingerprint: fea8d738a80a79655692325e4d18c5465937c13a6a7f263a381a46bdc867125c
moduleDetails:
  - name: 规则选择与regex执行
    entry:
      path: src/service/guard/GuardCheckEngine.ts
      symbol: GuardCheckEngine
      excerpt: let rules = this.getRules(language);
    input: 代码、language、scope、filePath、isTest
    output: violations与reasoning
    calls: getRules；compilePattern；注释/测试块掩码；runCodeLevelChecks
    sideEffects: 尝试回写guard hits
    limits: disabled/path/test/scope是执行前筛选；无违规不能证明被过滤规则已经执行。
    id: M13-01
    aliases:
      - 规则选择与regex执行
    graphRefs:
      - guard-source-selection
    failureRefs: []
    apiRefs:
      - .
      - ./guard
  - name: AST规则与深层AST检查
    entry:
      path: src/service/guard/GuardCheckEngine.ts
      symbol: GuardCheckEngine
      excerpt: violations.push(...this._runAstRuleChecks(code, language, rules));
    input: 已筛选AST规则、源码及语言
    output: Layer1/Layer2违规、部分skip/uncertain记录
    calls: _getAstAnalyzer；AST规则query；AstAnalyzer.analyzeFile
    sideEffects: 语法查询与collector计数
    limits: Layer2某些catch直接返回[]，记录强度与Layer1不同，不可宣称所有跳过都可见。
    id: M13-02
    aliases:
      - ast规则与深层ast检查
    graphRefs: []
    failureRefs: []
    apiRefs:
      - .
      - ./guard
  - name: 不确定性与能力报告
    entry:
      path: src/service/guard/UncertaintyCollector.ts
      symbol: UncertaintyCollector
      excerpt: this.#uncertainResults.push({ ruleId, message, layer, reason, detail });
    input: 分层total/executed、skip与uncertain事实
    output: boundaries/executedChecks/skippedChecks/checkCoverage
    calls: recordSkip；recordLayerStats；buildReport
    sideEffects: 进程内单次审计统计，可reset
    limits: R03批量仅重放uncertain，不能据聚合checkCoverage=100判已完整检查。
    id: M13-03
    aliases:
      - 不确定性与能力报告
    graphRefs: []
    failureRefs: []
    apiRefs:
      - .
      - ./guard
  - name: 违规消失到使用反馈
    entry:
      path: src/service/guard/GuardFeedbackLoop.ts
      symbol: GuardFeedbackLoop
      excerpt: const fixed = this.detectFixedViolations(currentResult, filePath);
    input: 当前结果、历史runs与可选规则映射
    output: fixed列表和自动usage记录
    calls: getRunsByFile；_findFixRecipe；autoConfirmUsage；feedbackCollector.record
    sideEffects: 反馈记录和可选usage信号
    limits: 缺历史/读取错误返回[]；规则消失可能是配置或能力变化，不等价人工采用修复。
    id: M13-04
    aliases:
      - 违规消失到使用反馈
    graphRefs: []
    failureRefs:
      - G3-FEEDBACK
    apiRefs:
      - .
      - ./guard
failureModes:
  - id: G3-REGEX
    trigger: pattern无法编译
    remainingState: 该规则未执行，其他规则仍可继续
    automaticAction: recordSkip invalid_regex并addUncertain，跳过该条
    explicitRecovery: 维护者修正规则后重新审计；不能把空violations当pass
    stopCondition: 停止该条regex，不自动改写规则
    source:
      path: src/service/guard/GuardCheckEngine.ts
      symbol: GuardCheckEngine
      excerpt: "`Pattern compilation failed: ${rule.pattern}`"
    test:
      relation: none
      reason: 本次未定位非法regex的同case断言；原batch测试仅断言结构。
    aliases:
      - g3-regex--pattern无法编译
    moduleRefs: []
    graphRefs: []
    apiRefs:
      - .
      - ./guard
  - id: G3-AST
    trigger: 已知语言的AST规则存在，但parser不可用/加载失败
    remainingState: 该AST规则无有效结论
    automaticAction: Layer1为每规则记skip+uncertain并记执行数0
    explicitRecovery: 宿主恢复grammar/parser，再明确重新audit；没有自动下载或替换规则
    stopCondition: 返回[]表示该层未完成，不是规则合规
    source:
      path: src/service/guard/GuardCheckEngine.ts
      symbol: GuardCheckEngine
      excerpt: this._uncertaintyCollector.recordLayerStats('ast', astRules.length, 0);
    test:
      relation: none
      reason: 本次未定位Layer1 unavailable分支的精确case，保留未覆盖。
    aliases:
      - g3-ast--已知语言的ast规则存在但parser不可用加载失败
    moduleRefs: []
    graphRefs: []
    apiRefs:
      - .
      - ./guard
  - id: G3-LAYER2
    trigger: 深层AstAnalyzer.analyzeFile抛错
    remainingState: Layer2不产出违规；已完成其他层结果保留
    automaticAction: debug日志后返回[]；此catch不补充逐规则uncertain
    explicitRecovery: 排查AST异常后显式重跑；消费者不能用空数组证明深层检查通过
    stopCondition: 终止本层深层检查，非自动恢复
    source:
      path: src/service/guard/GuardCheckEngine.ts
      symbol: GuardCheckEngine
      excerpt: "this.logger.debug(`AST Layer 2 analyzeFile failed: ${(err as Error).message}`);"
    test:
      relation: none
      reason: 源码确认catch语义；未新增反例执行或用Layer1测试替代。
    aliases:
      - g3-layer2--深层astanalyzeranalyzefile抛错
    moduleRefs: []
    graphRefs: []
    apiRefs:
      - .
      - ./guard
  - id: G3-AGGREGATE-R03
    trigger: auditFiles重建aggregateCollector只复制uncertain
    remainingState: 单文件skip/层计数在批量能力报告中缺失
    automaticAction: 当前仍buildReport；零total会显示100
    explicitRecovery: 维护者应同时阅读单文件诊断与已知R03，产品修复需要另行授权
    stopCondition: 不能以100%关闭盲区或报完整通过
    source:
      path: src/service/guard/GuardCheckEngine.ts
      symbol: GuardCheckEngine
      excerpt: aggregateCollector.addUncertain(u.ruleId, u.message, u.layer, u.reason, u.detail);
    test:
      relation: none
      reason: R03上一轮已复现；未存在本轮新增产品回归case。
    aliases:
      - g3-aggregate-r03--auditfiles重建aggregatecollector只复制uncertain
    moduleRefs: []
    graphRefs: []
    apiRefs:
      - .
      - ./guard
  - id: G3-GLOBAL-REGEX-R04
    trigger: 外部/g RegExp跨行复用
    remainingState: 前一行lastIndex可能影响下一行命中
    automaticAction: 当前循环直接re.test，不保证重置
    explicitRecovery: 人工复核连续命中行，产品修复另行授权；本图不悄悄修正代码语义
    stopCondition: 可能漏报；不能把不命中当未违反
    source:
      path: src/service/guard/GuardCheckEngine.ts
      symbol: GuardCheckEngine
      excerpt: if (re.test(lines[i])) {
    test:
      relation: none
      reason: R04上一轮已复现，未将普通regex成功case当回归覆盖。
    aliases:
      - g3-global-regex-r04--外部g-regexp跨行复用
    moduleRefs: []
    graphRefs: []
    apiRefs:
      - .
      - ./guard
  - id: G3-FEEDBACK
    trigger: 历史违规存储读取异常
    remainingState: 没有可靠历史差集，不生成fixed列表
    automaticAction: debug记录后返回[]
    explicitRecovery: 宿主恢复history读取后重新processFixDetection；无自动重放反馈
    stopCondition: 不产生自动usage不等于没有修复行为
    source:
      path: src/service/guard/GuardFeedbackLoop.ts
      symbol: GuardFeedbackLoop
      excerpt: "`[GuardFeedbackLoop] detectFixedViolations error: ${(err as Error).message}`"
    test:
      relation: none
      reason: 已有positive反馈case不覆盖history失败；故明确none。
    aliases:
      - g3-feedback--历史违规存储读取异常
    moduleRefs:
      - M13-04
    graphRefs: []
    apiRefs:
      - .
      - ./guard
dependencyNotes:
  - from: src/guard.ts
    to: src/service/guard/GuardCheckEngine.ts
    binding: GuardCheckEngine
    title: 构造参数会改变可见规则
    text: 同一检查引擎接收知识仓储或数据库。仓储还识别边界约束，原始适配器只查询规则类型。
    edge: guard-source-selection/RULE-03
---

假设检查器找不到“请求缺少超时”的违规。可能代码确实合规，也可能这条规则不适用、表达式无效或分析器不可用。先确认规则执行了没有。

自然语言约定要配有可执行的规则，才能用于检查。检查结果要同时看违规项和无法判断的项目，再比较前后两次结果。

<!-- atlas:decision -->

## 为什么同一份规则库在两个入口里不同？

检查引擎优先使用构造时传入的知识仓储。主应用和插件均显式传入该仓储。只有未传仓储且提供了数据库时，才使用原始数据库适配器。两条路径都按 `GUARD_LIFECYCLES` 过滤，但查询条件并不相同。

| 同一条 active 记录 | 知识仓储 | 原始数据库适配器 |
| --- | --- | --- |
| `kind = rule` | 选中 | 选中 |
| `kind = pattern` 且 `knowledgeType = boundary-constraint` | 选中 | 不选中 |
| 普通 pattern | 不选中 | 不选中 |

这里特意显式设置 `kind`，因为条目构造时可能按知识类型推导它。实验在同一 SQLite 库中装配两个新引擎，分别加载到 5 条和 4 条样本规则。两边都会把衰退中的 error 降成 warning。[查看实际规则列表](../../evidence/README.md#case-V12-C)

查到条目之后还要解析 `constraints.guards`，再区分正则和语法规则。没有检查项、检查器不可用、成功执行且没有命中，是三种不同情况。数据库规则有缓存，默认有效期 60 秒。排查新规则时先确认使用的实例和刷新时点，再对照文件范围。

<!-- atlas:detail -->

## 规则与检查的分工

`@alembic/core/guard`暴露GuardService、GuardCheckEngine、反馈循环与规则学习工具。GuardService管理kind=rule、knowledgeType=boundary-constraint的KnowledgeEntry，规则存在constraints.guards中；它的create/enable/disable和普通知识一样使用文件优先提交，成功后刷新引擎缓存。AST-only规则保存真实query和description，不要求伪造regex正文。宿主GuardModule负责合并基础与项目配置、注入knowledgeRepository、fileStore与signalBus。

GuardCheckEngine接收源码文本、语言、scope、文件路径及测试标识，组合内置、数据库与注入规则。checkCode先按language、excludePaths、skipTestFiles及project/target/file层级过滤，再计算注释/测试块掩码，逐行regex检查；之后执行code-level规则、AST规则和第二层AST分析。缺grammar或无法执行的规则形成uncertain/skip，不能把空violations自动解释为已证明安全。命中会尝试回写Recipe统计，结果补充whatViolated、whyItMatters和suggestedFix。

## 文件、批次与反馈

auditFile重置单文件collector并返回violations、uncertainResults和摘要；auditFiles逐个调用它，再加跨文件检查、汇总和去重guard信号。GuardFeedbackLoop独立比较当前与上次违规集合，发现消失的ruleId后解析fixSuggestion或规则映射，通过FeedbackCollector记一次自动使用，并可发usage信号。这里的“修复”是违规不再出现的启发式观察，不等同宿主确认已采用某段建议；反馈读取错误和消费者失败采用best-effort诊断。

## 已知限制不能被绿灯隐藏

R03：批次aggregateCollector只加入uncertain条目，没有合并单文件executed/skipped层计数；buildReport在总检查数为零时给出100，因此可能同时显示uncertain和100% checkCoverage。这是实现缺口，不能用coverage数字代替能力完备结论。R04：注入的全局RegExp跨行复用而未重置lastIndex，连续匹配行可交替漏报；非全局pattern并不因此全部失效。两项是上一轮已复现问题，本轮Atlas只显式记录。

既有测试分别验证batch/cross-file结构、相同摘要信号只发一次、真实Markdown/SQLite规则生命周期和反馈记录。它们没有覆盖上述两个反例，也不证明所有语言/AST规则均执行。阅读器应分别展示违规、未知与测试证据，不将图可渲染冒充Guard正确性。

## 视图与术语

本页手工图描述已核对的关系与关键分叉；F1 也承担所列调用范围的业务纵切（V0）阅读，不能推出未画出的宿主自动调度。F0 文件依赖精选由同页选择集和 TypeScript 导入图生成，不是运行时轨迹。S0/R0 只描述正文指定的 owner、状态和恢复前提。公开 API、全部文件及变更影响见阅读器的对应入口。

`source` 为代码来源，`direct` 为直接绑定调用及断言，`indirect` 为经 helper/fixture 或间接行为的断言，`none` 为明确未覆盖。正文中的“宿主”指真实外层装配，不属于 Core 内部运行时。

## 模块协作与恢复边界深化

Guard需要分开“规则未进入执行”“规则执行但不命中”“执行无法确认”三种结果。scope/path/test筛选是预期排除，不必等价错误；编译失败和Layer1 parser不可用则有skip/uncertain；Layer2异常的现有路径日志后返回空数组，不能按统一collector推导覆盖完备。UncertaintyCollector保存计数事实，auditFiles重建时的R03会丢统计；R04则使全局正则lastIndex跨行泄漏。两者继续保留，不因新图增加了失败节点而假定已修复。反馈链依赖两次审计具有可比较性：违规消失可能源于代码修改，也可能源于规则关闭、范围变化或AST未执行。自动usage是现有启发式记录，并非宿主确认采用了修复。

<!-- atlas:generated:start -->

<a id="case-13-1"></a>

## 情境对照 · 违规列表变短了，能说明什么？

| 条件 | 结果 | 如何理解 | 依据 |
| --- | --- | --- | --- |
| 规则编译失败 | 留下未能判断的记录 | 无效表达式会被跳过，并登记不确定结果。不能把这次缺席当作修复。 | [G3-E2](#e-r3-guard-uncertainty--G3-E2) |
| 检查器不可用 | 实际执行数可能为零 | 需要同时看检查器可用性与不确定项，再解释“没有违规”。 | [G3-E3](#e-r3-guard-uncertainty--G3-E3) |
| 上次的违规消失 | 产生一条使用反馈 | 反馈流程比较两次结果。还应核对规则和检查能力，差集本身无法证明修复原因。 | [GD-06](#e-guard-audit-feedback--GD-06) |

<a id="case-13-2"></a>

## 情境对照 · 同一条边界约束为什么只在一处出现？

| 条件 | 结果 | 如何理解 | 依据 |
| --- | --- | --- | --- |
| 传入知识仓储 | 也能选中边界约束 | 对合法状态，仓储允许 kind 为 rule 或 knowledgeType 为 boundary-constraint。仍然要有可执行的 guards。 | [RULE-03](#e-guard-source-selection--RULE-03) |
| 只传入数据库 | 按规则类型查询 | 兼容读取只查 kind 为 rule。测试中特意把边界约束的 kind 设为 pattern，因而没有被这一入口选中。 | [RULE-04](#e-guard-source-selection--RULE-04) |
| 规则处于衰退观察 | 错误级别降为警告 | 两条路径都能加载 decaying 中的规则，组装时把 error 改为 warning。 | [RULE-08](#e-guard-source-selection--RULE-08) |

## 业务推演 · 同一条超时规则，换个读取入口就不见了？

固定同库的 atlas-boundary，kind 为 pattern、knowledgeType 为 boundary-constraint。另放一条 decaying 的普通 error 规则用于核对降级。

@alembic/core/guard · GuardCheckEngine 先选择构造时注入的知识仓储，其次才是 RawDbGuardAdapter。两者都限定 staging、active、evolving 和 decaying。getRules 只返回规则列表，不能从缺项断言代码合规。

| 情境 | 改变的输入 | 步骤与原图 | 结束时可确认 | 还需核对 |
| --- | --- | --- | --- | --- |
| 注入知识仓储 | 读取入口 · 知识仓储，边界条目 · active · 有效表达式，下一动作 · 只取规则 | [选知识仓储](#e-guard-source-selection--RULE-01) → [选中边界记录](#e-guard-source-selection--RULE-03) → [解析规则](#e-guard-source-selection--RULE-05) → [保留原级别](#e-guard-source-selection--RULE-07) | 边界规则在列表里，尚未运行检查。 atlas-boundary:error | 规则能被加载，与给定代码是否触发是两次判断。 |
| 只传数据库 | 读取入口 · 数据库适配器，边界条目 · active · 有效表达式，下一动作 · 只取规则 | [选数据库](#e-guard-source-selection--RULE-02) → [排除边界记录](#e-guard-source-selection--RULE-04) | 库里仍有这条记录，列表里却没有它。 缺少 atlas-boundary | 先核对构造参数与 kind。独立对照的普通衰退项在两种入口均降为 warning。 |
| 规则编译失败 | 读取入口 · 知识仓储，边界条目 · active · 无效表达式，下一动作 · 执行正则检查 | [选知识仓储](#e-guard-source-selection--RULE-01) → [选中边界记录](#e-guard-source-selection--RULE-03) → [解析规则](#e-guard-source-selection--RULE-05) → [保留原级别](#e-guard-source-selection--RULE-07) → [跳过无效表达式](#e-r3-guard-uncertainty--G3-E2) → [保留未知项](#e-r3-guard-uncertainty--G3-E4) | 规则可以载入，但编译时被跳过。 invalid_regex | 本例同时改变表达式和操作范围。修正表达式后应重新检查相同范围，报告差集无法自动证明修复。 |

## 5 秒超时约定 · 规则没有报错，是修好了吗？

正文里写了超时，仍要有可执行的 constraints.guards。比较同一数据库中的两种规则读取方式，再判断本次检查是否真的运行。

@alembic/core/guard 中的 GuardCheckEngine 接受知识仓储或数据库适配器，getRules 返回选中的规则。规则列表、检查结果和反馈差集分别核对，宿主决定如何处理报告。

### 注入知识仓储

边界约束会被选中。衰退中的 error 降为 warning。

[选择知识仓储](#e-guard-source-selection--RULE-01) → [读取规则和边界](#e-guard-source-selection--RULE-03) → [解析约束](#e-guard-source-selection--RULE-05) → [衰退降级](#e-guard-source-selection--RULE-08)

| 核对对象 | 此前或输入 | 当前结果 | 回读位置 |
| --- | --- | --- | --- |
| 边界约束 | active·pattern | 启用 · error | 知识类型与kind |
| 普通规则 | decaying·error | 启用 · warning | 实际severity |
| 规则状态 | 六种状态 | 4 种进入范围 | GUARD_LIFECYCLES |

知识仓储匹配 kind 为 rule 或 knowledgeType 为 boundary-constraint 的记录。 检查实际规则 ID、语言与文件范围。pending 和 deprecated 不在此集合内。

V12-C 用同一数据库比较两种 getRules 的返回值，未执行实际代码检查。 [V12-C](../../evidence/README.md#case-V12-C)

### 只传数据库

适配器只取 kind 为 rule 的记录，这条 pattern 边界约束不在结果里。

[选择数据库适配器](#e-guard-source-selection--RULE-02) → [只读取规则](#e-guard-source-selection--RULE-04) → [解析约束](#e-guard-source-selection--RULE-06) → [衰退降级](#e-guard-source-selection--RULE-08)

| 核对对象 | 此前或输入 | 当前结果 | 回读位置 |
| --- | --- | --- | --- |
| 边界约束 | active·pattern | 未选中 | 知识类型与kind |
| 普通规则 | decaying·error | 启用 · warning | 实际severity |
| 规则状态 | 六种状态 | 4 种进入范围 | GUARD_LIFECYCLES |

数据库路径未选择 pattern 类型的边界约束。两条路径都读取 staging、active、evolving、decaying。 先查构造参数，再按同一 ID 对照规则列表。记录仍可能保存在数据库中。

V12-C 只证明所测两组输入的规则差异，不能把规则缺席当成问题已消失。 [V12-C](../../evidence/README.md#case-V12-C)

### 规则无法执行

模式编译失败时保留不确定项。违规消失不足以确认修复。

[尝试编译](#e-r3-guard-uncertainty--G3-E1) → [标记未知](#e-r3-guard-uncertainty--G3-E2) → [汇总不确定项](#e-r3-guard-uncertainty--G3-E4)

| 核对对象 | 此前或输入 | 当前结果 | 回读位置 |
| --- | --- | --- | --- |
| 边界约束 | active·pattern | 取决于读取路径 | 知识类型与kind |
| 普通规则 | decaying·error | 严重级别另核对 | 实际severity |
| 规则状态 | 六种状态 | 入选不保证执行 | GUARD_LIFECYCLES |

该规则未产生有效检查结论，报告仍可汇总其他规则的结果。 先修正表达式并核对检查能力，再用相同范围重查。

这里只追踪编译和报告源码。反馈差集的用例并不覆盖编译故障。

## 功能单元与调用接缝

各单元按真实入口拆分职责；门面暴露、内部调用和宿主装配是不同关系。关联图提供相邻阅读上下文，故障产生位置以条目源码为准。

<a id="m-M13-01" class="stable-anchor"></a>
<a id="规则选择与regex执行" class="stable-anchor"></a>

### 规则选择与regex执行

入口：`src/service/guard/GuardCheckEngine.ts#GuardCheckEngine`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | 代码、language、scope、filePath、isTest |
| 输出 | violations与reasoning |
| 后续调用 / 绑定 | getRules；compilePattern；注释/测试块掩码；runCodeLevelChecks |
| 状态与副作用 | 尝试回写guard hits |
| 能力边界 | disabled/path/test/scope是执行前筛选；无违规不能证明被过滤规则已经执行。 |

关联：[同一数据库，为何加载的规则不同？](README.md#graph-guard-source-selection) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/guard](../../data/public-api.json)

相关运行证据

- [V12-C · 两种读取方式都把衰退中的 error 降为 warning。显式标为 pattern 的边界约束只由注入的仓储选中。](../../evidence/README.md#case-V12-C) — 边界观察；所列断言已核验

<a id="m-M13-02" class="stable-anchor"></a>
<a id="ast规则与深层ast检查" class="stable-anchor"></a>

### AST规则与深层AST检查

入口：`src/service/guard/GuardCheckEngine.ts#GuardCheckEngine`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | 已筛选AST规则、源码及语言 |
| 输出 | Layer1/Layer2违规、部分skip/uncertain记录 |
| 后续调用 / 绑定 | _getAstAnalyzer；AST规则query；AstAnalyzer.analyzeFile |
| 状态与副作用 | 语法查询与collector计数 |
| 能力边界 | Layer2某些catch直接返回[]，记录强度与Layer1不同，不可宣称所有跳过都可见。 |

关联：未声明跨项关联 · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/guard](../../data/public-api.json)

<a id="m-M13-03" class="stable-anchor"></a>
<a id="不确定性与能力报告" class="stable-anchor"></a>

### 不确定性与能力报告

入口：`src/service/guard/UncertaintyCollector.ts#UncertaintyCollector`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | 分层total/executed、skip与uncertain事实 |
| 输出 | boundaries/executedChecks/skippedChecks/checkCoverage |
| 后续调用 / 绑定 | recordSkip；recordLayerStats；buildReport |
| 状态与副作用 | 进程内单次审计统计，可reset |
| 能力边界 | R03批量仅重放uncertain，不能据聚合checkCoverage=100判已完整检查。 |

关联：未声明跨项关联 · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/guard](../../data/public-api.json)

<a id="m-M13-04" class="stable-anchor"></a>
<a id="违规消失到使用反馈" class="stable-anchor"></a>

### 违规消失到使用反馈

入口：`src/service/guard/GuardFeedbackLoop.ts#GuardFeedbackLoop`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | 当前结果、历史runs与可选规则映射 |
| 输出 | fixed列表和自动usage记录 |
| 后续调用 / 绑定 | getRunsByFile；_findFixRecipe；autoConfirmUsage；feedbackCollector.record |
| 状态与副作用 | 反馈记录和可选usage信号 |
| 能力边界 | 缺历史/读取错误返回[]；规则消失可能是配置或能力变化，不等价人工采用修复。 |

关联：[G3-FEEDBACK · 历史违规存储读取异常](README.md#f-G3-FEEDBACK) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/guard](../../data/public-api.json)


## 生成的图与逐边依据

此区域由同页结构化图模型生成；请修改 frontmatter，再显式运行 `npm run inventory:write`，不要单独修改表格或 Mermaid。

<a id="graph-guard-audit-feedback"></a>

### 一次检查会经过哪些范围

图 ID：`guard-audit-feedback` · F1 · 先按文件和语言筛选适用规则。批量检查还会处理跨文件问题，最后再把结果交给反馈流程。

```mermaid
flowchart TD
accTitle: 一次检查会经过哪些范围
accDescr: 先按文件和语言筛选适用规则。批量检查还会处理跨文件问题，最后再把结果交给反馈流程。
n0["批量检查"]
n1["单个文件"]
n2["适用的规则"]
n3["跨文件检查"]
n4["违规与不确定项"]
n5["宿主提交反馈"]
n6["记录使用情况"]
n0 e0@-->|"逐文件读取"| n1
n1 e1@-->|"按语言和范围筛选"| n2
n0 e2@-->|"再看跨文件问题"| n3
n0 e3@-->|"汇总结果"| n4
n5 e4@-->|"比较前后两次报告"| n4
n5 e5@-->|"识别消失的违规"| n6
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-guard-audit-feedback--GD-01"></a>GD-01 | 逐文件读取 | `src/service/guard/GuardCheckEngine.ts#GuardCheckEngine` | indirect | summarizes batch audit and cross-file violations |  |
| <a id="e-guard-audit-feedback--GD-02"></a>GD-02 | 按语言和范围筛选 | `src/service/guard/GuardCheckEngine.ts#GuardCheckEngine` | indirect | returns full single-file audit result |  |
| <a id="e-guard-audit-feedback--GD-03"></a>GD-03 | 再看跨文件问题 | `src/service/guard/GuardCheckEngine.ts#GuardCheckEngine` | indirect | summarizes batch audit and cross-file violations |  |
| <a id="e-guard-audit-feedback--GD-04"></a>GD-04 | 汇总结果 | `src/service/guard/GuardCheckEngine.ts#GuardCheckEngine` | none | 已有batch测试只断言报告存在；未对R03反例作产品回归，不能据此声称覆盖率正确。 |  |
| <a id="e-guard-audit-feedback--GD-05"></a>GD-05 | 比较前后两次报告 | `src/service/guard/GuardFeedbackLoop.ts#GuardFeedbackLoop` | direct | auto-confirms Recipe usage when previous violations disappear |  |
| <a id="e-guard-audit-feedback--GD-06"></a>GD-06 | 识别消失的违规 | `src/service/guard/GuardFeedbackLoop.ts#GuardFeedbackLoop` | direct | auto-confirms Recipe usage when previous violations disappear |  |

<a id="graph-r3-guard-uncertainty"></a>

### 一次违规消失能说明什么

图 ID：`r3-guard-uncertainty` · R0 · 规则编译失败会留下不确定项。反馈流程可以观察到两次报告的差集，但仍需确认检查能力和范围是否相同。

```mermaid
flowchart TD
accTitle: 一次违规消失能说明什么
accDescr: 规则编译失败会留下不确定项。反馈流程可以观察到两次报告的差集，但仍需确认检查能力和范围是否相同。
n0["筛选后的规则"]
n1["regex编译/执行"]
n2["AST Layer1"]
n3["skip + uncertain"]
n4["能力报告<br/>R03聚合限制"]
n5["历史差集反馈"]
n6["当前/历史violations集合"]
n0 e0@-->|"按规则编译pattern"| n1
n1 e1@-->|"编译失败记unknown"| n3
n2 e2@-->|"unavailable执行数为0"| n3
n3 e3@-->|"报告保留uncertain条目"| n4
n5 e4@-->|"使用当前/历史违规差集；能力变化需人工判断"| n6
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
class n0 entry
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-r3-guard-uncertainty--G3-E1"></a>G3-E1 | 按规则编译pattern | `src/service/guard/GuardCheckEngine.ts#GuardCheckEngine` | none | 源码调用；本图不声明正则全覆盖。 |  |
| <a id="e-r3-guard-uncertainty--G3-E2"></a>G3-E2 | 编译失败记unknown | `src/service/guard/GuardCheckEngine.ts#GuardCheckEngine` | none | 未绑定该分支case。 |  |
| <a id="e-r3-guard-uncertainty--G3-E3"></a>G3-E3 | unavailable执行数为0 | `src/service/guard/GuardCheckEngine.ts#GuardCheckEngine` | none | 未绑定该分支case。 |  |
| <a id="e-r3-guard-uncertainty--G3-E4"></a>G3-E4 | 报告保留uncertain条目 | `src/service/guard/UncertaintyCollector.ts#UncertaintyCollector` | none | 报告生成与批量统计完整性是不同保证。 |  |
| <a id="e-r3-guard-uncertainty--G3-E5"></a>G3-E5 | 使用当前/历史违规差集；能力变化需人工判断 | `src/service/guard/GuardFeedbackLoop.ts#GuardFeedbackLoop` | indirect | auto-confirms Recipe usage when previous violations disappear |  |

<a id="graph-guard-source-selection"></a>

### 同一数据库，为何加载的规则不同？

图 ID：`guard-source-selection` · F1 · 先看引擎构造时有没有注入知识仓储。两条数据库读取路径使用相同的生命周期集合，条目类型条件却有区别。这里讨论的是规则加载，尚未执行匹配。

```mermaid
flowchart TD
accTitle: 同一数据库，为何加载的规则不同？
accDescr: 先看引擎构造时有没有注入知识仓储。两条数据库读取路径使用相同的生命周期集合，条目类型条件却有区别。这里讨论的是规则加载，尚未执行匹配。
n0["构造检查引擎"]
n1["注入知识仓储"]
n2["仅提供数据库"]
n3["规则或边界约束"]
n4["只取规则"]
n5["读取约束里的检查项"]
n6["保留规则级别"]
n7["错误降为警告"]
n0 e0@-->|"优先选择仓储"| n1
n0 e1@-->|"没有仓储时使用适配器"| n2
n1 e2@-->|"四种状态内放宽类型"| n3
n2 e3@-->|"四种状态内限定类型"| n4
n3 e4@-->|"解析已保存的约束"| n5
n4 e5@-->|"走同一解析流程"| n5
n5 e6@-->|"其他已指定级别"| n6
n5 e7@-->|"衰退中且原为错误"| n7
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
class n0 entry
class n3 store
class n4 store
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-guard-source-selection--RULE-01"></a>RULE-01 | 优先选择仓储 | `src/service/guard/GuardCheckEngine.ts#GuardCheckEngine` | indirect | distinguishes repository and raw rule selection on the same database |  |
| <a id="e-guard-source-selection--RULE-02"></a>RULE-02 | 没有仓储时使用适配器 | `src/service/guard/GuardCheckEngine.ts#GuardCheckEngine` | indirect | distinguishes repository and raw rule selection on the same database |  |
| <a id="e-guard-source-selection--RULE-03"></a>RULE-03 | 四种状态内放宽类型 | `src/repository/knowledge/KnowledgeRepositoryImpl.ts#KnowledgeRepositoryImpl` | indirect | distinguishes repository and raw rule selection on the same database |  |
| <a id="e-guard-source-selection--RULE-04"></a>RULE-04 | 四种状态内限定类型 | `src/repository/search/SearchRepoAdapter.ts#RawDbGuardAdapter` | indirect | distinguishes repository and raw rule selection on the same database |  |
| <a id="e-guard-source-selection--RULE-05"></a>RULE-05 | 解析已保存的约束 | `src/service/guard/GuardCheckEngine.ts#GuardCheckEngine` | indirect | distinguishes repository and raw rule selection on the same database |  |
| <a id="e-guard-source-selection--RULE-06"></a>RULE-06 | 走同一解析流程 | `src/service/guard/GuardCheckEngine.ts#GuardCheckEngine` | indirect | distinguishes repository and raw rule selection on the same database |  |
| <a id="e-guard-source-selection--RULE-07"></a>RULE-07 | 其他已指定级别 | `src/service/guard/GuardCheckEngine.ts#GuardCheckEngine` | indirect | distinguishes repository and raw rule selection on the same database |  |
| <a id="e-guard-source-selection--RULE-08"></a>RULE-08 | 衰退中且原为错误 | `src/service/guard/GuardCheckEngine.ts#GuardCheckEngine` | indirect | distinguishes repository and raw rule selection on the same database |  |

<a id="graph-dependencies-13"></a>

### 文件依赖精选 · 静态关系

图 ID：`dependencies-13` · F0 · 显式选择集内的实际导入；类型边不代表运行调用，动态未知保留在全量索引。

**Guard 怎样区分违规消失和检查缺失？**

从 guard.ts 进入检查引擎。引擎读取持久化约束，收集器保留无法判断的项目。反馈模块比较两份报告。

GuardCheckEngine 读取 knowledge_entries 中的 constraints.guards。知识仓储接收规则和 boundary-constraint，备用适配器只读 kind 为 rule 的记录。index.ts 重新导出引擎与反馈模块，执行顺序要查调用方。

查询或约束解析失败可能让自定义规则缺席。模式无法编译时可记录不确定项。两次报告的差集只说明本次未再报告，先核对规则来源和执行能力再认定修复。

[RULE-03](#e-guard-source-selection--RULE-03) · [RULE-04](#e-guard-source-selection--RULE-04) · [RULE-05](#e-guard-source-selection--RULE-05) · [G3-E2](#e-r3-guard-uncertainty--G3-E2) · [G3-E5](#e-r3-guard-uncertainty--G3-E5)

```mermaid
flowchart TD
accTitle: 文件依赖精选 · 静态关系
accDescr: 显式选择集内的实际导入；类型边不代表运行调用，动态未知保留在全量索引。
n0["guard/GuardCheckEngine.ts"]
n1["guard/GuardFeedbackLoop.ts"]
n2["guard/GuardService.ts"]
n3["guard/UncertaintyCollector.ts"]
n4["src/guard.ts"]
n5["src/events.ts"]
n6["src/search.ts"]
n7["guard/index.ts"]
n8["search/SearchEngine.ts"]
n9["search/SearchTypes.ts"]
n4 e0@-->|"类型导入"| n5
n4 e1@-->|"类型导入"| n6
n4 e2@-->|"值导入"| n0
n4 e3@-->|"再导出"| n7
n6 e4@-->|"值导入"| n8
n6 e5@-->|"类型导入"| n9
n6 e6@-->|"类型再导出"| n9
n6 e7@-->|"再导出"| n9
n0 e8@-->|"类型导入"| n3
n0 e9@-->|"值导入"| n3
n7 e10@-->|"再导出"| n0
n7 e11@-->|"再导出"| n1
n7 e12@-->|"再导出"| n2
n7 e13@-->|"再导出"| n3
n8 e14@-->|"类型导入"| n9
n8 e15@-->|"值导入"| n9
n8 e16@-->|"类型再导出"| n9
n8 e17@-->|"再导出"| n9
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
| <a id="e-dependencies-13--dep-13-0"></a>dep-13-0 | 类型导入 | `src/guard.ts:1 → src/events.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-13--dep-13-1"></a>dep-13-1 | 类型导入 | `src/guard.ts:2 → src/search.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-13--dep-13-2"></a>dep-13-2 | 值导入 | `src/guard.ts:3 → src/service/guard/GuardCheckEngine.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-13--dep-13-3"></a>dep-13-3 | 再导出 | `src/guard.ts:5 → src/service/guard/index.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-13--dep-13-4"></a>dep-13-4 | 值导入 | `src/search.ts:1 → src/service/search/SearchEngine.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-13--dep-13-5"></a>dep-13-5 | 类型导入 | `src/search.ts:2 → src/service/search/SearchTypes.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-13--dep-13-6"></a>dep-13-6 | 类型再导出 | `src/search.ts:61 → src/service/search/SearchTypes.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-13--dep-13-7"></a>dep-13-7 | 再导出 | `src/search.ts:88 → src/service/search/SearchTypes.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-13--dep-13-8"></a>dep-13-8 | 类型导入 | `src/service/guard/GuardCheckEngine.ts:25 → src/service/guard/UncertaintyCollector.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-13--dep-13-9"></a>dep-13-9 | 值导入 | `src/service/guard/GuardCheckEngine.ts:26 → src/service/guard/UncertaintyCollector.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-13--dep-13-10"></a>dep-13-10 | 再导出 | `src/service/guard/index.ts:3 → src/service/guard/GuardCheckEngine.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-13--dep-13-11"></a>dep-13-11 | 再导出 | `src/service/guard/index.ts:6 → src/service/guard/GuardFeedbackLoop.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-13--dep-13-12"></a>dep-13-12 | 再导出 | `src/service/guard/index.ts:8 → src/service/guard/GuardService.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-13--dep-13-13"></a>dep-13-13 | 再导出 | `src/service/guard/index.ts:10 → src/service/guard/UncertaintyCollector.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-13--dep-13-14"></a>dep-13-14 | 类型导入 | `src/service/search/SearchEngine.ts:27 → src/service/search/SearchTypes.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-13--dep-13-15"></a>dep-13-15 | 值导入 | `src/service/search/SearchEngine.ts:47 → src/service/search/SearchTypes.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-13--dep-13-16"></a>dep-13-16 | 类型再导出 | `src/service/search/SearchEngine.ts:50 → src/service/search/SearchTypes.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-13--dep-13-17"></a>dep-13-17 | 再导出 | `src/service/search/SearchEngine.ts:75 → src/service/search/SearchTypes.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |

### 导入与业务判断

**构造参数会改变可见规则**　同一检查引擎接收知识仓储或数据库。仓储还识别边界约束，原始适配器只查询规则类型。 [导入位置](#e-dependencies-13--dep-13-2) · [业务分支](#e-guard-source-selection--RULE-03)

## 失败后的状态与恢复责任

先检查已落盘状态，再决定恢复。自动动作只描述代码已执行的分支；显式恢复不能据提示文字推断为自动调用。

<a id="f-G3-REGEX" class="stable-anchor"></a>
<a id="g3-regex--pattern无法编译" class="stable-anchor"></a>

### G3-REGEX · pattern无法编译

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 该规则未执行，其他规则仍可继续 |
| Core自动做什么 | recordSkip invalid_regex并addUncertain，跳过该条 |
| 谁显式恢复 | 维护者修正规则后重新审计；不能把空violations当pass |
| 必须停止的条件 | 停止该条regex，不自动改写规则 |
| 源码定位 | `src/service/guard/GuardCheckEngine.ts#GuardCheckEngine` |

```ts
`Pattern compilation failed: ${rule.pattern}`
```

关联：未声明跨项关联 · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/guard](../../data/public-api.json)

断言关系：**none**。本次未定位非法regex的同case断言；原batch测试仅断言结构。

<a id="f-G3-AST" class="stable-anchor"></a>
<a id="g3-ast--已知语言的ast规则存在但parser不可用加载失败" class="stable-anchor"></a>

### G3-AST · 已知语言的AST规则存在，但parser不可用/加载失败

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 该AST规则无有效结论 |
| Core自动做什么 | Layer1为每规则记skip+uncertain并记执行数0 |
| 谁显式恢复 | 宿主恢复grammar/parser，再明确重新audit；没有自动下载或替换规则 |
| 必须停止的条件 | 返回[]表示该层未完成，不是规则合规 |
| 源码定位 | `src/service/guard/GuardCheckEngine.ts#GuardCheckEngine` |

```ts
this._uncertaintyCollector.recordLayerStats('ast', astRules.length, 0);
```

关联：未声明跨项关联 · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/guard](../../data/public-api.json)

断言关系：**none**。本次未定位Layer1 unavailable分支的精确case，保留未覆盖。

<a id="f-G3-LAYER2" class="stable-anchor"></a>
<a id="g3-layer2--深层astanalyzeranalyzefile抛错" class="stable-anchor"></a>

### G3-LAYER2 · 深层AstAnalyzer.analyzeFile抛错

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | Layer2不产出违规；已完成其他层结果保留 |
| Core自动做什么 | debug日志后返回[]；此catch不补充逐规则uncertain |
| 谁显式恢复 | 排查AST异常后显式重跑；消费者不能用空数组证明深层检查通过 |
| 必须停止的条件 | 终止本层深层检查，非自动恢复 |
| 源码定位 | `src/service/guard/GuardCheckEngine.ts#GuardCheckEngine` |

```ts
this.logger.debug(`AST Layer 2 analyzeFile failed: ${(err as Error).message}`);
```

关联：未声明跨项关联 · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/guard](../../data/public-api.json)

断言关系：**none**。源码确认catch语义；未新增反例执行或用Layer1测试替代。

<a id="f-G3-AGGREGATE-R03" class="stable-anchor"></a>
<a id="g3-aggregate-r03--auditfiles重建aggregatecollector只复制uncertain" class="stable-anchor"></a>

### G3-AGGREGATE-R03 · auditFiles重建aggregateCollector只复制uncertain

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 单文件skip/层计数在批量能力报告中缺失 |
| Core自动做什么 | 当前仍buildReport；零total会显示100 |
| 谁显式恢复 | 维护者应同时阅读单文件诊断与已知R03，产品修复需要另行授权 |
| 必须停止的条件 | 不能以100%关闭盲区或报完整通过 |
| 源码定位 | `src/service/guard/GuardCheckEngine.ts#GuardCheckEngine` |

```ts
aggregateCollector.addUncertain(u.ruleId, u.message, u.layer, u.reason, u.detail);
```

关联：未声明跨项关联 · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/guard](../../data/public-api.json)

断言关系：**none**。R03上一轮已复现；未存在本轮新增产品回归case。

<a id="f-G3-GLOBAL-REGEX-R04" class="stable-anchor"></a>
<a id="g3-global-regex-r04--外部g-regexp跨行复用" class="stable-anchor"></a>

### G3-GLOBAL-REGEX-R04 · 外部/g RegExp跨行复用

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 前一行lastIndex可能影响下一行命中 |
| Core自动做什么 | 当前循环直接re.test，不保证重置 |
| 谁显式恢复 | 人工复核连续命中行，产品修复另行授权；本图不悄悄修正代码语义 |
| 必须停止的条件 | 可能漏报；不能把不命中当未违反 |
| 源码定位 | `src/service/guard/GuardCheckEngine.ts#GuardCheckEngine` |

```ts
if (re.test(lines[i])) {
```

关联：未声明跨项关联 · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/guard](../../data/public-api.json)

断言关系：**none**。R04上一轮已复现，未将普通regex成功case当回归覆盖。

<a id="f-G3-FEEDBACK" class="stable-anchor"></a>
<a id="g3-feedback--历史违规存储读取异常" class="stable-anchor"></a>

### G3-FEEDBACK · 历史违规存储读取异常

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 没有可靠历史差集，不生成fixed列表 |
| Core自动做什么 | debug记录后返回[] |
| 谁显式恢复 | 宿主恢复history读取后重新processFixDetection；无自动重放反馈 |
| 必须停止的条件 | 不产生自动usage不等于没有修复行为 |
| 源码定位 | `src/service/guard/GuardFeedbackLoop.ts#GuardFeedbackLoop` |

```ts
`[GuardFeedbackLoop] detectFixedViolations error: ${(err as Error).message}`
```

关联：[违规消失到使用反馈](README.md#m-M13-04) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/guard](../../data/public-api.json)

断言关系：**none**。已有positive反馈case不覆盖history失败；故明确none。


<!-- atlas:generated:end -->
