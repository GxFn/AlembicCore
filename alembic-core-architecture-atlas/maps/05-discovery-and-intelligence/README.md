---
topicId: "05"
title: 项目发现与框架
question: 一个仓库有多套构建配置，按哪套分析？
compare:
  - id: case-05-1
    title: 发现器遇到不同输入时如何选路？
    choices:
      - when: 多个发现器命中
        result: 按置信度选择
        why: 收集命中结果并排序，使用排在最前面的发现器。
        edge: discovery-choice/registry-select-best
      - when: 没有专用发现器命中
        result: 查找通用实现
        why: 注册器查找 Generic。这个选择只提供通用结构线索。
        edge: discovery-choice/registry-generic-fallback
      - when: 认证读取缺少工厂
        result: 停止本次认证读取
        why: 缺少独立实例工厂时，无法保证读取都经过受控输入，严格会话拒绝继续。
        edge: discoverer-session-reader-and-cancel/DISC-R1
sourcePaths:
  - src/core/discovery/CustomConfigDiscoverer.ts
  - src/core/discovery/DartDiscoverer.ts
  - src/core/discovery/DiscovererPreference.ts
  - src/core/discovery/DiscovererRegistry.ts
  - src/core/discovery/DiscovererSession.ts
  - src/core/discovery/GenericDiscoverer.ts
  - src/core/discovery/GoDiscoverer.ts
  - src/core/discovery/JvmDiscoverer.ts
  - src/core/discovery/NodeDiscoverer.ts
  - src/core/discovery/ProjectDiscoverer.ts
  - src/core/discovery/ProjectSpecLocator.ts
  - src/core/discovery/PythonDiscoverer.ts
  - src/core/discovery/RustDiscoverer.ts
  - src/core/discovery/SourceScanExclusions.ts
  - src/core/discovery/SpmDiscoverer.ts
  - src/core/discovery/index.ts
  - src/core/discovery/parsers/CMakeParser.ts
  - src/core/discovery/parsers/GradleDslParser.ts
  - src/core/discovery/parsers/JsonConfigParser.ts
  - src/core/discovery/parsers/RubyDslParser.ts
  - src/core/discovery/parsers/StarlarkParser.ts
  - src/core/discovery/parsers/YamlConfigParser.ts
  - src/core/enhancement/AndroidEnhancement.ts
  - src/core/enhancement/DjangoEnhancement.ts
  - src/core/enhancement/EnhancementPack.ts
  - src/core/enhancement/EnhancementRegistry.ts
  - src/core/enhancement/FastAPIEnhancement.ts
  - src/core/enhancement/GoGrpcEnhancement.ts
  - src/core/enhancement/GoWebEnhancement.ts
  - src/core/enhancement/LangChainEnhancement.ts
  - src/core/enhancement/MLEnhancement.ts
  - src/core/enhancement/NextjsEnhancement.ts
  - src/core/enhancement/NodeServerEnhancement.ts
  - src/core/enhancement/ReactEnhancement.ts
  - src/core/enhancement/RustTokioEnhancement.ts
  - src/core/enhancement/RustWebEnhancement.ts
  - src/core/enhancement/SpringEnhancement.ts
  - src/core/enhancement/SwiftIOSEnhancement.ts
  - src/core/enhancement/VueEnhancement.ts
  - src/core/enhancement/detectFrameworks.ts
  - src/core/enhancement/index.ts
  - src/enhancement.ts
  - src/service/guard/EnhancementGuardRules.ts
  - src/service/project-context/architectureIntelligence/architectureIntelligence.ts
  - src/service/project-context/architectureIntelligence/contracts.ts
  - src/service/project-context/architectureIntelligence/index.ts
  - src/shared/SourceScanExclusions.ts
  - src/shared/SwiftPackageManifest.ts
  - src/shared/TargetClassifier.ts
testPaths:
  - test/ArchitectureIntelligenceCapabilities.test.ts
  - test/EnhancementGuardRules.test.ts
  - test/MultiFileAstAndDiscovery.test.ts
  - test/ProjectContextRepoContext.test.ts
  - test/unit/DetectFrameworks.test.ts
consumerRefs:
  - repository: Alembic
    path: lib/injection/ServiceContainer.ts
    excerpt: await initFrameworkEnhancements();
    meaning: Main 在初始化容器时真实初始化公开增强包能力，异常为带日志的 non-blocking 分支。
risks:
  - R10：增强注册器并发首次初始化可重复注册；async 项目 Guard helper 按 pack.id 去重，但 registry 和同步 helper 未因此修复。
  - 发现与 architecture intelligence 是静态/启发式观察；不执行真实构建，不构成完整语义或认证结论。
diagrams:
  - id: discovery-choice
    title: "多种发现器如何选择"
    viewType: V0
    description: "先收集检测结果，再按置信度选择匹配项。没有专用实现命中时查找通用发现器。需要多种结果的调用方还可以读取全部匹配。"
    nodes:
      - id: registry
        label: "识别项目"
        role: service
        path: src/core/discovery/DiscovererRegistry.ts
        symbol: DiscovererRegistry
      - id: detect
        label: "并行检测"
        role: service
        path: src/core/discovery/DiscovererRegistry.ts
        symbol: DiscovererRegistry
      - id: best
        label: "选中最合适的发现器"
        role: state
      - id: generic
        label: "寻找通用发现器"
        role: state
    edges:
      - id: registry-detect-all
        from: registry
        to: detect
        label: "收集已注册实现"
        kind: call
        source:
          path: src/core/discovery/DiscovererRegistry.ts
          symbol: DiscovererRegistry
          excerpt: const results = await this.#detectAll(projectRoot, context);
        test:
          relation: indirect
          path: test/MultiFileAstAndDiscovery.test.ts
          caseTitle: reads standard SPM test sources and projects literal target dependencies
          anchorSymbol: getDiscovererRegistry
          assertedBehavior: 经 registry.detect/load 后得到真实 SPM target 依赖
          assertionExcerpt: "{ from: 'AppTests', to: 'App', type: 'depends_on' },"
          scenarioKind: positive
          reason: 用例检查最终 discoverer 投影；没有对所有 registry 分支作独立 spy。
      - id: registry-select-best
        from: detect
        to: best
        label: "按置信度排序"
        kind: state
        source:
          path: src/core/discovery/DiscovererRegistry.ts
          symbol: DiscovererRegistry
          excerpt: return matched[0].discoverer;
        test:
          relation: indirect
          path: test/MultiFileAstAndDiscovery.test.ts
          caseTitle: reads standard SPM test sources and projects literal target dependencies
          anchorSymbol: getDiscovererRegistry
          assertedBehavior: 经 registry.detect/load 后得到真实 SPM target 依赖
          assertionExcerpt: "{ from: 'AppTests', to: 'App', type: 'depends_on' },"
          scenarioKind: positive
          reason: 用例检查最终 discoverer 投影；没有对所有 registry 分支作独立 spy。
      - id: registry-generic-fallback
        from: detect
        to: generic
        label: "没有专用实现命中"
        kind: recovery
        source:
          path: src/core/discovery/DiscovererRegistry.ts
          symbol: DiscovererRegistry
          excerpt: const generic = this.#discoverers.find((d) => d.id === 'generic');
        test:
          relation: none
          reason: 已定位 Generic load 状态测试，但未定位此 registry 无匹配分支的直接返回断言，不用近似测试替代。
  - id: framework-to-rules
    title: "从依赖清单选择规则"
    viewType: F1
    description: "初始化增强包，检查项目实际依赖，按语言选择规则包。重复识别到的同一个包只取一次。"
    nodes:
      - id: entry
        label: resolveEnhancementGuardRulesForProject
        role: service
        path: src/service/guard/EnhancementGuardRules.ts
        symbol: resolveEnhancementGuardRulesForProject
      - id: init
        label: 初始化增强注册器
        role: service
        path: src/core/enhancement/index.ts
        symbol: initEnhancementRegistry
      - id: detect
        label: detectProjectFrameworks
        role: service
        path: src/core/enhancement/detectFrameworks.ts
        symbol: detectProjectFrameworks
      - id: resolve
        label: 按语言和框架筛选 pack
        role: service
        path: src/core/enhancement/EnhancementRegistry.ts
        symbol: EnhancementRegistry
      - id: rules
        label: 排序去重包 + 规则 + detection
        role: state
    edges:
      - id: guard-init-packs
        from: entry
        to: init
        label: 先初始化注册器
        kind: call
        source:
          path: src/service/guard/EnhancementGuardRules.ts
          symbol: resolveEnhancementGuardRulesForProject
          excerpt: await initEnhancementRegistry();
        test:
          relation: direct
          path: test/unit/DetectFrameworks.test.ts
          caseTitle: recognizes single-line Go require directives through the project Guard entrypoint
          anchorSymbol: resolveEnhancementGuardRulesForProject
          assertedBehavior: 真实 go.mod 映射到 go-grpc/go-web 包
          assertionExcerpt: expect(result.packIds).toEqual(['go-grpc', 'go-web']);
          scenarioKind: positive
      - id: guard-detect-frameworks
        from: entry
        to: detect
        label: 读取真实依赖清单
        kind: call
        source:
          path: src/service/guard/EnhancementGuardRules.ts
          symbol: resolveEnhancementGuardRulesForProject
          excerpt: const detection = await detectProjectFrameworks(projectRoot);
        test:
          relation: direct
          path: test/unit/DetectFrameworks.test.ts
          caseTitle: recognizes single-line Go require directives through the project Guard entrypoint
          anchorSymbol: resolveEnhancementGuardRulesForProject
          assertedBehavior: 真实 go.mod 映射到 go-grpc/go-web 包
          assertionExcerpt: expect(result.packIds).toEqual(['go-grpc', 'go-web']);
          scenarioKind: positive
      - id: guard-select-packs
        from: entry
        to: resolve
        label: 对每语言 resolve
        kind: call
        source:
          path: src/service/guard/EnhancementGuardRules.ts
          symbol: resolveEnhancementGuardRulesForProject
          excerpt: for (const pack of registry.resolve(language, [...detection.frameworks])) {
        test:
          relation: direct
          path: test/unit/DetectFrameworks.test.ts
          caseTitle: recognizes single-line Go require directives through the project Guard entrypoint
          anchorSymbol: resolveEnhancementGuardRulesForProject
          assertedBehavior: 真实 go.mod 映射到 go-grpc/go-web 包
          assertionExcerpt: expect(result.packIds).toEqual(['go-grpc', 'go-web']);
          scenarioKind: positive
      - id: guard-deduplicate-rules
        from: resolve
        to: rules
        label: 按 pack.id 收敛后取规则
        kind: data
        source:
          path: src/service/guard/EnhancementGuardRules.ts
          symbol: resolveEnhancementGuardRulesForProject
          excerpt: "rules: packIds.flatMap((id) => matched.get(id)?.getGuardRules() ?? []),"
        test:
          relation: direct
          path: test/unit/DetectFrameworks.test.ts
          caseTitle: recognizes single-line Go require directives through the project Guard entrypoint
          anchorSymbol: resolveEnhancementGuardRulesForProject
          assertedBehavior: 真实 go.mod 映射到 go-grpc/go-web 包
          assertionExcerpt: expect(result.packIds).toEqual(['go-grpc', 'go-web']);
          scenarioKind: positive
  - id: discoverer-session-reader-and-cancel
    title: "为什么取消后还需要等待"
    description: "共用同一发现器的旧接口需要串行访问。若检测已启动，取消时也要等待活动操作结束，避免后续读取混入上一轮的状态。"
    viewType: R0
    nodes:
      - id: entry
        label: withSession请求
        role: service
        path: src/core/discovery/DiscovererRegistry.ts
        symbol: DiscovererRegistry
      - id: reject
        label: 缺工厂：invalidate并拒绝
        role: error
      - id: queue
        label: 旧实例共享队列
        role: service
        path: src/core/discovery/DiscovererSession.ts
        symbol: withDiscovererSession
      - id: read
        label: 会话read与并行detect
        role: service
      - id: drain
        label: finally排空pending
        role: recovery
      - id: complete
        label: assertComplete后释放使用权
        role: state
    edges:
      - id: DISC-R1
        from: entry
        to: reject
        label: strict缺显式工厂立即拒绝
        kind: state
        source:
          path: src/core/discovery/DiscovererRegistry.ts
          symbol: DiscovererRegistry
          excerpt: rejectSourceReader(reader, 'discoverer-factory-required', discoverer.id);
        test:
          relation: none
          reason: 专属严格工厂负例未定位。
      - id: DISC-R2
        from: entry
        to: queue
        label: 旧共享对象交给序列化helper
        kind: call
        source:
          path: src/core/discovery/DiscovererRegistry.ts
          symbol: DiscovererRegistry
          excerpt: return withDiscovererSession(
        test:
          relation: direct
          path: test/ProjectContextRepoContext.test.ts
          caseTitle: waits for every in-flight legacy detector before releasing a cancelled session
          anchorSymbol: registry
          assertedBehavior: 取消后旧detect未结束前后继session不开始
          assertionExcerpt: expect(nextStarted).toBe(false);
          scenarioKind: cancellation
      - id: DISC-R3
        from: queue
        to: read
        label: 等前序完成再进入read
        kind: call
        source:
          path: src/core/discovery/DiscovererSession.ts
          symbol: withDiscovererSession
          excerpt: await waitForSessionTurn(previous, context);
        test:
          relation: indirect
          path: test/ProjectContextRepoContext.test.ts
          caseTitle: keeps a shared legacy instance fenced when a queued session is cancelled
          anchorSymbol: firstRegistry
          assertedBehavior: 取消队列请求不使第三者越过活动前序
          assertionExcerpt: expect(nextStarted).toBe(false);
          scenarioKind: cancellation
          reason: 通过registry.withSession进入共享对象队列。
      - id: DISC-R4
        from: read
        to: drain
        label: 取消也等待活动detect完成
        kind: call
        source:
          path: src/core/discovery/DiscovererRegistry.ts
          symbol: DiscovererRegistry
          excerpt: await Promise.all(session.#pendingDetections);
        test:
          relation: direct
          path: test/ProjectContextRepoContext.test.ts
          caseTitle: waits for every in-flight legacy detector before releasing a cancelled session
          anchorSymbol: registry
          assertedBehavior: 取消后旧detect未结束前后继session不开始
          assertionExcerpt: expect(nextStarted).toBe(false);
          scenarioKind: cancellation
      - id: DISC-R5
        from: drain
        to: complete
        label: 检查输入闭包再退出
        kind: call
        source:
          path: src/core/discovery/DiscovererRegistry.ts
          symbol: DiscovererRegistry
          excerpt: reader.assertComplete();
        test:
          relation: direct
          path: test/ProjectContextRepoContext.test.ts
          caseTitle: waits for every in-flight legacy detector before releasing a cancelled session
          anchorSymbol: registry
          assertedBehavior: 取消后旧detect未结束前后继session不开始
          assertionExcerpt: expect(nextStarted).toBe(false);
          scenarioKind: cancellation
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
  title: 谁选择项目发现器，谁选择规则？
  lead: 分别从 DiscovererRegistry 和 EnhancementGuardRules 读起。前者管理发现会话，后者根据框架和语言挑选规则。
  authority: DiscovererSession 协调共享发现器的使用。增强模块的 index.ts 同时导入和再导出 EnhancementRegistry，真正的规则选择要看 Guard 如何解析规则包。
  failure: 没有专用实现命中时可以走通用发现器。严格模式缺少要求的工厂会拒绝执行，取消或输入变化也要单独处理。
  proof: [discovery-choice/registry-generic-fallback, framework-to-rules/guard-select-packs, discoverer-session-reader-and-cancel/DISC-R1, discoverer-session-reader-and-cancel/DISC-R5]
  files:
    src/core/discovery/DiscovererRegistry.ts: [entry, 选择发现器, main]
    src/core/discovery/DiscovererSession.ts: [service, 协调发现会话, main]
    src/core/enhancement/detectFrameworks.ts: [service, 识别框架, main]
    src/core/enhancement/index.ts: [entry, 装配增强能力, main]
    src/core/enhancement/EnhancementRegistry.ts: [store, 登记增强包, main]
    src/service/guard/EnhancementGuardRules.ts: [service, 挑选检查规则, entry]
dependencySelection:
  - src/core/discovery/DiscovererRegistry.ts
  - src/core/discovery/DiscovererSession.ts
  - src/core/discovery/GenericDiscoverer.ts
  - src/core/discovery/NodeDiscoverer.ts
  - src/core/discovery/SpmDiscoverer.ts
  - src/core/enhancement/detectFrameworks.ts
  - src/core/enhancement/index.ts
  - src/core/enhancement/EnhancementRegistry.ts
  - src/service/guard/EnhancementGuardRules.ts
  - src/service/project-context/architectureIntelligence/architectureIntelligence.ts
sourceFingerprint: 33fe146543de5ecbcfe7d8e7db847976807d139a9941238bce9f2d433e434171
contextFingerprint: a379a7de9682a80d18d3089eaadd86c99f28cd86bbb9b58779463f88a621e387
moduleDetails:
  - name: DiscovererRegistry.withSession：reader绑定与结束时排空
    entry:
      path: src/core/discovery/DiscovererRegistry.ts
      symbol: DiscovererRegistry
      excerpt: rejectSourceReader(reader, 'discoverer-factory-required', discoverer.id);
    input: 读回调与可选sourceReader/signal；已注册实例及显式工厂
    output: 会话投影值；拒绝不能绑定本次严格reader的注册
    calls: resolveContext → strict工厂校验 → withDiscovererSession → 创建实例 → read(session) →
      pendingDetections排空 → reader.assertComplete
    sideEffects: 只持临时session；严格违规invalidate reader
    limits: supportsSourceReader标志不等于对象绑定了本次reader；旧实例未提供工厂时严格模式必须拒绝。
    id: M05-01
    aliases:
      - discovererregistrywithsessionreader绑定与结束时排空
    graphRefs:
      - pc-handler-facts
      - pc-session
      - discoverer-session-reader-and-cancel
    failureRefs:
      - F05-strict-unbound-reader
      - F05-cancelled-legacy
    apiRefs:
      - .
      - ./core
      - ./core/discovery
  - name: DiscovererSession：旧共享实例的跨registry使用权
    entry:
      path: src/core/discovery/DiscovererSession.ts
      symbol: withDiscovererSession
      excerpt: const shared = [...new Set(discoverers)];
    input: 旧discoverer实例集合、read回调、取消signal
    output: 串行完成的回调结果或取消异常
    calls: 同步预约全部对象的tail → waitForSessionTurn → read → finally release
    sideEffects: WeakMap记录每实例队尾；完成后条件移除
    limits: 不按构造器猜测如何clone旧实例；排队取消仍保留previous依赖，后继请求不能越过仍在执行的前序。
    id: M05-02
    aliases:
      - discoverersession旧共享实例的跨registry使用权
    graphRefs: []
    failureRefs: []
    apiRefs: []
  - name: GenericDiscoverer：目录样本与无依赖图保证
    entry:
      path: src/core/discovery/GenericDiscoverer.ts
      symbol: GenericDiscoverer
      excerpt: this.#primaryLang = 'unknown';
    input: 项目根及reader/取消上下文
    output: 目录target、源码列表、language；图只含target节点
    calls: load清空旧状态 → 有限深度语言采样 →约定目录target → 无命中则整根target
    sideEffects: 读取目录/stat，无构建执行
    limits: generic始终match且低confidence；空edges表示没有依赖推断能力，不能称项目无依赖。
    id: M05-03
    aliases:
      - genericdiscoverer目录样本与无依赖图保证
    graphRefs: []
    failureRefs: []
    apiRefs:
      - .
      - ./core
      - ./core/discovery
  - name: NodeDiscoverer：清单/workspace静态拓扑
    entry:
      path: src/core/discovery/NodeDiscoverer.ts
      symbol: NodeDiscoverer
      excerpt: const workspacePaths = await this.#resolveWorkspaces(projectRoot);
    input: package.json/tsconfig标记、npm/pnpm/lerna工作区清单
    output: 单包或workspace targets及按包名建立的依赖
    calls: JSON读取 → resolveWorkspaces →逐成员读取package → buildWorkspaceDeps
    sideEffects: 读取清单和目录，无安装/执行package manager
    limits: workspace模式是有限静态展开，不执行任意配置函数，也不是完整依赖求解器；坏成员清单不证明成员不存在。
    id: M05-04
    aliases:
      - nodediscoverer清单workspace静态拓扑
    graphRefs: []
    failureRefs: []
    apiRefs:
      - .
      - ./core
      - ./core/discovery
  - name: detectProjectFrameworks：分生态容错生产检测依据
    entry:
      path: src/core/enhancement/detectFrameworks.ts
      symbol: detectProjectFrameworks
      excerpt: await detectPythonEcosystem(projectRoot, languages, frameworks, manifests);
    input: 项目根的有限大小依赖清单
    output: 排序去重languages/frameworks/manifests
    calls: Node → Python → Go → Rust → JVM → Apple；每生态按依赖名映射
    sideEffects: 只读文件；形状错误可记录诊断，单生态失败不妨碍后续
    limits: 空集合是未得到匹配证据；不是已确认不存在框架。源码旧注释不覆盖当前Swift语言检测与无framework条件包。
    id: M05-05
    aliases:
      - detectprojectframeworks分生态容错生产检测依据
    graphRefs: []
    failureRefs: []
    apiRefs:
      - ./enhancement
  - name: 增强包注册与项目精确规则：两级去重不同
    entry:
      path: src/core/enhancement/index.ts
      symbol: initEnhancementRegistry
      excerpt: const results = await Promise.allSettled(packImports);
    input: 首次异步初始化，随后按language/framework resolve
    output: registry包含成功加载pack；helper输出packIds/rules/detection
    calls: 动态import各pack → fulfilled才register；项目helper→Map(pack.id)→排序规则
    sideEffects: 进程内可变registry；无持久化
    limits: R10：注册首次并发没有合流，可能重复pack；项目async helper自己去重只保护那条返回路径。
    id: M05-06
    aliases:
      - 增强包注册与项目精确规则两级去重不同
    graphRefs: []
    failureRefs:
      - F05-enhancement-duplicate
    apiRefs:
      - .
      - ./core
  - name: architecture intelligence：四种投影而非单一架构判决
    entry:
      path: src/service/project-context/architectureIntelligence/architectureIntelligence.ts
      symbol: analyzeArchitectureIntelligence
      excerpt: const styles = styleClassifier.classify(input, domains, supplements);
    input: ProjectContext presenter +可选共享图/维度覆盖快照
    output: domains/styles/complexity/supplements带evidence
    calls: DomainSignalDetector.detect → SupplementAnalyzer.analyze → StyleClassifier.classify →
      ComplexityAnalyzer.analyze
    sideEffects: 纯输入投影，不读项目、不写知识
    limits: 语言本身不构成领域证据；阈值/文本/模块边指标为启发式，不能升级成认证或Guard覆盖证明。
    id: M05-07
    aliases:
      - architecture-intelligence四种投影而非单一架构判决
    graphRefs: []
    failureRefs: []
    apiRefs:
      - ./project-context-capabilities
failureModes:
  - id: F05-strict-unbound-reader
    trigger: 非live reader会话遇到旧注册实例但未提供session工厂，或工厂产物不支持reader
    remainingState: reader被invalidate，会话未启动真实分析
    automaticAction: rejectSourceReader抛PROJECT_SOURCE_INPUT_UNCAPTURED
    explicitRecovery: 调用者提供能绑定本次reader/context的工厂后创建新会话；不能伪造supportsSourceReader标志
    stopCondition: 本次输入闭包缺证时不得fallback到live读取
    source:
      path: src/core/discovery/DiscovererRegistry.ts
      symbol: DiscovererRegistry
      excerpt: rejectSourceReader(reader, 'discoverer-factory-required', discoverer.id);
    test:
      relation: none
      reason: 本批未定位完整literal的factory-required专属case；通过代码确认其为严格入口拒绝。
    aliases:
      - f05-strict-unbound-reader--非live-reader会话遇到旧注册实例但未提供session工厂或工厂产物不支持reader
    moduleRefs:
      - M05-01
    graphRefs:
      - pc-handler-facts
      - pc-session
      - discoverer-session-reader-and-cancel
    apiRefs:
      - .
      - ./core
      - ./core/discovery
  - id: F05-cancelled-legacy
    trigger: 并行detect中一个响应取消，另一个旧扩展忽略signal仍执行
    remainingState: 旧实例保持占用，后继共享session仍等待
    automaticAction: finally等待全部pendingDetections，再assertComplete，最终release队尾
    explicitRecovery: 调用者等待本次清理完成后可用新signal显式创建后续请求；不重发旧请求
    stopCondition: 活动旧worker未结束前不释放实例给下一项目
    source:
      path: src/core/discovery/DiscovererRegistry.ts
      symbol: DiscovererRegistry
      excerpt: await Promise.all(session.#pendingDetections);
    test:
      relation: direct
      path: test/ProjectContextRepoContext.test.ts
      caseTitle: waits for every in-flight legacy detector before releasing a cancelled session
      anchorSymbol: registry
      assertedBehavior: 取消后旧detect未结束前后继session不开始
      assertionExcerpt: expect(nextStarted).toBe(false);
      scenarioKind: cancellation
    aliases:
      - f05-cancelled-legacy--并行detect中一个响应取消另一个旧扩展忽略signal仍执行
    moduleRefs:
      - M05-01
    graphRefs: []
    apiRefs:
      - .
      - ./core
      - ./core/discovery
  - id: F05-detect-error
    trigger: 单个discoverer.detect抛普通错误且signal未abort
    remainingState: 该候选变成match=false/confidence=0，其余候选仍有机会
    automaticAction: detectWithCancellation降级为detect error；取消错误则按signal重抛
    explicitRecovery: 查看实际清单/扩展实现并修复后重新detect；无自动修复构建系统
    stopCondition: 不能把该候选未命中说成项目没有对应生态
    source:
      path: src/core/discovery/DiscovererRegistry.ts
      symbol: detectWithCancellation
      excerpt: "return { confidence: 0, match: false, reason: 'detect error' };"
    test:
      relation: none
      reason: 未定位普通detect抛错转no-match的直接case；取消/共享实例case只覆盖另外控制分支。
    aliases:
      - f05-detect-error--单个discovererdetect抛普通错误且signal未abort
    moduleRefs: []
    graphRefs: []
    apiRefs: []
  - id: F05-invalid-manifest
    trigger: package.json解析失败或根不是object
    remainingState: 该清单不提供language/framework，其他生态检测继续
    automaticAction: 语法损坏return；结构错误诊断并return
    explicitRecovery: 修复清单后由调用者重试；不猜JavaScript/React
    stopCondition: 不能把空框架集合当不存在的证明
    source:
      path: src/core/enhancement/detectFrameworks.ts
      symbol: detectNodeEcosystem
      excerpt: parsed = JSON.parse(raw);
    test:
      relation: indirect
      path: test/unit/DetectFrameworks.test.ts
      caseTitle: 损坏的 package.json:静默跳过,不抛错不猜测
      anchorSymbol: detectProjectFrameworks
      assertedBehavior: 损坏package不猜语言或框架
      assertionExcerpt: expect(detection.languages).toEqual([]);
      scenarioKind: negative
      reason: 公开检测入口经withFixture调用内部Node生态分支。
    aliases:
      - f05-invalid-manifest--packagejson解析失败或根不是object
    moduleRefs: []
    graphRefs: []
    apiRefs: []
  - id: F05-enhancement-duplicate
    trigger: 两个首次initEnhancementRegistry在await之前都创建共享_instance
    remainingState: 成功模块可能向当前同一registry重复register；重复状态留在进程
    automaticAction: 当前没有去重/合流恢复；async项目规则helper用Map抑制其结果重复
    explicitRecovery: 本轮不修产品；调用者不可声称初始化已并发安全，进程重建仅重置状态而非修复竞争
    stopCondition: R10仍未修复；同步all/resolve结果不能假设pack.id唯一
    source:
      path: src/core/enhancement/index.ts
      symbol: initEnhancementRegistry
      excerpt: _instance.register(result.value.pack);
    test:
      relation: none
      reason: R10已有独立probe；既有规则测试比较同一registry结果不能验证无重复。
    aliases:
      - f05-enhancement-duplicate--两个首次initenhancementregistry在await之前都创建共享_instance
    moduleRefs:
      - M05-06
    graphRefs: []
    apiRefs:
      - .
      - ./core
  - id: F05-rule-helper-failure
    trigger: 增强初始化或检测外层异常逃出内部容错
    remainingState: 本次结果为空detection/packIds/rules，不能从空集判断合规
    automaticAction: resolveEnhancementGuardRulesForProject catch直接返回空结果
    explicitRecovery: 调用者依诊断与环境修复显式重试；无自动恢复已失败模块
    stopCondition: 不把0条增强规则解释成所有规则已执行且无违规
    source:
      path: src/service/guard/EnhancementGuardRules.ts
      symbol: resolveEnhancementGuardRulesForProject
      excerpt: "return { detection: empty, packIds: [], rules: [] };"
    test:
      relation: none
      reason: 本批未找到该最外层catch的直接失败注入断言。
    aliases:
      - f05-rule-helper-failure--增强初始化或检测外层异常逃出内部容错
    moduleRefs: []
    graphRefs: []
    apiRefs:
      - .
      - ./guard
---

同一仓库可能有多种语言和多个构建入口。项目发现器负责找出模块、目标与依赖，框架识别再根据真实依赖清单选择适用的增强规则。

识别项目和检查文件是两次判断。发现器在仓库里找到了某个框架，仍需根据文件语言和检查范围决定使用哪些规则。

<!-- atlas:decision -->

## 同一仓库，为什么单选和多选的首项可能不同？

`DiscovererRegistry.detect` 收集匹配项，按置信度从高到低选第一项。没有专用实现命中时才查找通用发现器。通用实现也没有注册时会抛错。[普通选择路径](#e-discovery-choice--registry-select-best)

`detectAll` 对已匹配的结果排序后，还会读取用户的项目偏好。若首选发现器确实在匹配集合中，可以把它移到最前。顺序变化不会重算该发现器的置信度。比较两次结果前，应先确认调用的是哪一个方法。

框架增强又是独立的一步。宿主根据依赖清单和语言筛选规则包，最后按包 ID 去重。[增强规则选择](#e-framework-to-rules--guard-deduplicate-rules)能解释为什么同一包只进入一次，却不能证明包里每条规则都适用于当前文件。

<!-- atlas:detail -->

## 实现与调用边界

发现器回答项目采用什么构建和包结构、有哪些 target 与源码文件。DiscovererRegistry 注册各语言生态实现，detect 并行收集结果后按 confidence 选最高匹配，全部未命中才用 Generic；detectAll 还会结合显式用户偏好处理混合项目。会话通过工厂重建有 reader 的实例，旧共享实例串行使用，退出前等待未完成检测并 assertComplete，避免取消或输入缺口被后台任务掩盖。

Node、SPM、Go、JVM、Python、Rust、Dart 和自定义配置发现器静态读取清单，不执行构建系统。其输出是后续 repo/map/module 查询的输入，不是编译器或依赖求解器证明。轻量 DSL/YAML parser 与目录惯例有可见限制，例如动态构建表达式不能靠字符串形状补造目标。Generic 的语言和 target 状态会随 load 重置，跨项目复用不应泄漏上一项目判断。

增强包链是另一条能力：detectProjectFrameworks 从真实依赖清单产出排序去重的 languages/frameworks/manifests；registry.resolve 按语言和框架条件筛选 pack；Guard 的 async 项目 helper 按 pack.id 合并并输出规则及判定依据。单清单缺失、不可读、损坏或超限会保守跳过，检测不到意味着没有当前证据支持对应包，不能推断项目没有该框架。增强包提供维度素材、规则与少量预处理，不执行模型，也不自动生成知识。

R10 已确认：initEnhancementRegistry 首次并发调用没有 in-flight promise 合流，两个初始化可能向共享实例重复注册。同步 all/resolve/规则收集可重复；async resolveEnhancementGuardRulesForProject 的 Map 去重保护了该返回链，不能把影响夸大成所有 Guard 入口重复。Main 真实在 ServiceContainer 初始化增强包，但宿主的调用顺序不能消除库级并发缺口。

架构智能从 ProjectContext presenter 与可选共享图快照组合领域、补充信息、风格和复杂度。analyzeArchitectureIntelligence 依次调用 DomainSignalDetector、ProjectInformationSupplementAnalyzer、ArchitectureStyleClassifier 和 ComplexityAnalyzer，输出带 evidence 的信号而非唯一架构结论。测试要求领域有 ProjectContext/shared-graph 来源，并明确不从语言本身推断领域；这些启发式结果适合导航与规划，不能提升成认证事实或代码合规证明。

## 视图与术语

本页手工图描述已核对的关系与关键分叉；F1 也承担所列调用范围的业务纵切（V0）阅读，不能推出未画出的宿主自动调度。F0 文件依赖精选由同页选择集和 TypeScript 导入图生成，不是运行时轨迹。S0/R0 只描述正文指定的 owner、状态和恢复前提。公开 API、全部文件及变更影响见阅读器的对应入口。

`source` 为代码来源，`direct` 为直接绑定调用及断言，`indirect` 为经 helper/fixture 或间接行为的断言，`none` 为明确未覆盖。正文中的“宿主”指真实外层装配，不属于 Core 内部运行时。

## 模块协作与恢复边界深化

发现器不是一组任意可并发调用的单例。内置工厂实例能绑定本次reader并相互独立；旧第三方注册对象可能在load时写targets和language，所以withDiscovererSession按对象身份串行保护，跨registry也共享同一尾队列。取消排队者不能提前放过后继，取消运行者也必须等忽略signal的旧worker结束，这才守住投影期间的项目身份。

“失败不阻塞所有生态”与“严格会话不允许读未捕获输入”属于不同层。detectWithCancellation对普通候选错误给no-match；strict入口对无reader工厂直接invalidate。Generic的目录fallback、Node的workspace拓扑和framework detector的依赖名匹配各自回答不同问题，不能用一个空结果替代另一层的完整性。

增强包的部分加载也不形成持久恢复队列。Promise.allSettled仅注册fulfilled项，当前一旦非空registry再次init会返回现有集合；R10的并发重复又是独立限制。项目Guard helper的Map去重只影响返回规则，架构智能的领域/风格/复杂度则继续是输入快照上的启发式证据投影。

<!-- atlas:generated:start -->

<a id="case-05-1"></a>

## 情境对照 · 发现器遇到不同输入时如何选路？

| 条件 | 结果 | 如何理解 | 依据 |
| --- | --- | --- | --- |
| 多个发现器命中 | 按置信度选择 | 收集命中结果并排序，使用排在最前面的发现器。 | [registry-select-best](#e-discovery-choice--registry-select-best) |
| 没有专用发现器命中 | 查找通用实现 | 注册器查找 Generic。这个选择只提供通用结构线索。 | [registry-generic-fallback](#e-discovery-choice--registry-generic-fallback) |
| 认证读取缺少工厂 | 停止本次认证读取 | 缺少独立实例工厂时，无法保证读取都经过受控输入，严格会话拒绝继续。 | [DISC-R1](#e-discoverer-session-reader-and-cancel--DISC-R1) |

## 功能单元与调用接缝

各单元按真实入口拆分职责；门面暴露、内部调用和宿主装配是不同关系。关联图提供相邻阅读上下文，故障产生位置以条目源码为准。

<a id="m-M05-01" class="stable-anchor"></a>
<a id="discovererregistrywithsessionreader绑定与结束时排空" class="stable-anchor"></a>

### DiscovererRegistry.withSession：reader绑定与结束时排空

入口：`src/core/discovery/DiscovererRegistry.ts#DiscovererRegistry`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | 读回调与可选sourceReader/signal；已注册实例及显式工厂 |
| 输出 | 会话投影值；拒绝不能绑定本次严格reader的注册 |
| 后续调用 / 绑定 | resolveContext → strict工厂校验 → withDiscovererSession → 创建实例 → read(session) → pendingDetections排空 → reader.assertComplete |
| 状态与副作用 | 只持临时session；严格违规invalidate reader |
| 能力边界 | supportsSourceReader标志不等于对象绑定了本次reader；旧实例未提供工厂时严格模式必须拒绝。 |

关联：[符号和调用如何对应](../06-project-context/README.md#graph-pc-handler-facts) · [同一批查询如何结束](../06-project-context/README.md#graph-pc-session) · [为什么取消后还需要等待](README.md#graph-discoverer-session-reader-and-cancel) · [F05-strict-unbound-reader · 非live reader会话遇到旧注册实例但未提供session工厂，或工厂产物不支持reader](README.md#f-F05-strict-unbound-reader) · [F05-cancelled-legacy · 并行detect中一个响应取消，另一个旧扩展忽略signal仍执行](README.md#f-F05-cancelled-legacy) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/core](../../data/public-api.json)、[@alembic/core/core/discovery](../../data/public-api.json)

返回业务旅程：[怎样查到一行代码的来历？ · live session：链接事实后检查闭包并释放](../../journeys/j02.md#J02-03)

<a id="m-M05-02" class="stable-anchor"></a>
<a id="discoverersession旧共享实例的跨registry使用权" class="stable-anchor"></a>

### DiscovererSession：旧共享实例的跨registry使用权

入口：`src/core/discovery/DiscovererSession.ts#withDiscovererSession`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | 旧discoverer实例集合、read回调、取消signal |
| 输出 | 串行完成的回调结果或取消异常 |
| 后续调用 / 绑定 | 同步预约全部对象的tail → waitForSessionTurn → read → finally release |
| 状态与副作用 | WeakMap记录每实例队尾；完成后条件移除 |
| 能力边界 | 不按构造器猜测如何clone旧实例；排队取消仍保留previous依赖，后继请求不能越过仍在执行的前序。 |

关联：未声明跨项关联

<a id="m-M05-03" class="stable-anchor"></a>
<a id="genericdiscoverer目录样本与无依赖图保证" class="stable-anchor"></a>

### GenericDiscoverer：目录样本与无依赖图保证

入口：`src/core/discovery/GenericDiscoverer.ts#GenericDiscoverer`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | 项目根及reader/取消上下文 |
| 输出 | 目录target、源码列表、language；图只含target节点 |
| 后续调用 / 绑定 | load清空旧状态 → 有限深度语言采样 →约定目录target → 无命中则整根target |
| 状态与副作用 | 读取目录/stat，无构建执行 |
| 能力边界 | generic始终match且低confidence；空edges表示没有依赖推断能力，不能称项目无依赖。 |

关联：未声明跨项关联 · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/core](../../data/public-api.json)、[@alembic/core/core/discovery](../../data/public-api.json)

<a id="m-M05-04" class="stable-anchor"></a>
<a id="nodediscoverer清单workspace静态拓扑" class="stable-anchor"></a>

### NodeDiscoverer：清单/workspace静态拓扑

入口：`src/core/discovery/NodeDiscoverer.ts#NodeDiscoverer`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | package.json/tsconfig标记、npm/pnpm/lerna工作区清单 |
| 输出 | 单包或workspace targets及按包名建立的依赖 |
| 后续调用 / 绑定 | JSON读取 → resolveWorkspaces →逐成员读取package → buildWorkspaceDeps |
| 状态与副作用 | 读取清单和目录，无安装/执行package manager |
| 能力边界 | workspace模式是有限静态展开，不执行任意配置函数，也不是完整依赖求解器；坏成员清单不证明成员不存在。 |

关联：未声明跨项关联 · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/core](../../data/public-api.json)、[@alembic/core/core/discovery](../../data/public-api.json)

<a id="m-M05-05" class="stable-anchor"></a>
<a id="detectprojectframeworks分生态容错生产检测依据" class="stable-anchor"></a>

### detectProjectFrameworks：分生态容错生产检测依据

入口：`src/core/enhancement/detectFrameworks.ts#detectProjectFrameworks`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | 项目根的有限大小依赖清单 |
| 输出 | 排序去重languages/frameworks/manifests |
| 后续调用 / 绑定 | Node → Python → Go → Rust → JVM → Apple；每生态按依赖名映射 |
| 状态与副作用 | 只读文件；形状错误可记录诊断，单生态失败不妨碍后续 |
| 能力边界 | 空集合是未得到匹配证据；不是已确认不存在框架。源码旧注释不覆盖当前Swift语言检测与无framework条件包。 |

关联：未声明跨项关联 · 包入口 [@alembic/core/enhancement](../../data/public-api.json)

<a id="m-M05-06" class="stable-anchor"></a>
<a id="增强包注册与项目精确规则两级去重不同" class="stable-anchor"></a>

### 增强包注册与项目精确规则：两级去重不同

入口：`src/core/enhancement/index.ts#initEnhancementRegistry`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | 首次异步初始化，随后按language/framework resolve |
| 输出 | registry包含成功加载pack；helper输出packIds/rules/detection |
| 后续调用 / 绑定 | 动态import各pack → fulfilled才register；项目helper→Map(pack.id)→排序规则 |
| 状态与副作用 | 进程内可变registry；无持久化 |
| 能力边界 | R10：注册首次并发没有合流，可能重复pack；项目async helper自己去重只保护那条返回路径。 |

关联：[F05-enhancement-duplicate · 两个首次initEnhancementRegistry在await之前都创建共享_instance](README.md#f-F05-enhancement-duplicate) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/core](../../data/public-api.json)

<a id="m-M05-07" class="stable-anchor"></a>
<a id="architecture-intelligence四种投影而非单一架构判决" class="stable-anchor"></a>

### architecture intelligence：四种投影而非单一架构判决

入口：`src/service/project-context/architectureIntelligence/architectureIntelligence.ts#analyzeArchitectureIntelligence`

| 检查项 | 功能与边界 |
| --- | --- |
| 输入 | ProjectContext presenter +可选共享图/维度覆盖快照 |
| 输出 | domains/styles/complexity/supplements带evidence |
| 后续调用 / 绑定 | DomainSignalDetector.detect → SupplementAnalyzer.analyze → StyleClassifier.classify → ComplexityAnalyzer.analyze |
| 状态与副作用 | 纯输入投影，不读项目、不写知识 |
| 能力边界 | 语言本身不构成领域证据；阈值/文本/模块边指标为启发式，不能升级成认证或Guard覆盖证明。 |

关联：未声明跨项关联 · 包入口 [@alembic/core/project-context-capabilities](../../data/public-api.json)


## 生成的图与逐边依据

此区域由同页结构化图模型生成；请修改 frontmatter，再显式运行 `npm run inventory:write`，不要单独修改表格或 Mermaid。

<a id="graph-discovery-choice"></a>

### 多种发现器如何选择

图 ID：`discovery-choice` · V0 · 先收集检测结果，再按置信度选择匹配项。没有专用实现命中时查找通用发现器。需要多种结果的调用方还可以读取全部匹配。

```mermaid
flowchart TD
accTitle: 多种发现器如何选择
accDescr: 先收集检测结果，再按置信度选择匹配项。没有专用实现命中时查找通用发现器。需要多种结果的调用方还可以读取全部匹配。
n0["识别项目"]
n1["并行检测"]
n2["选中最合适的发现器"]
n3["寻找通用发现器"]
n0 e0@-->|"收集已注册实现"| n1
n1 e1@-->|"按置信度排序"| n2
n1 e2@-->|"没有专用实现命中"| n3
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-discovery-choice--registry-detect-all"></a>registry-detect-all | 收集已注册实现 | `src/core/discovery/DiscovererRegistry.ts#DiscovererRegistry` | indirect | reads standard SPM test sources and projects literal target dependencies |  |
| <a id="e-discovery-choice--registry-select-best"></a>registry-select-best | 按置信度排序 | `src/core/discovery/DiscovererRegistry.ts#DiscovererRegistry` | indirect | reads standard SPM test sources and projects literal target dependencies |  |
| <a id="e-discovery-choice--registry-generic-fallback"></a>registry-generic-fallback | 没有专用实现命中 | `src/core/discovery/DiscovererRegistry.ts#DiscovererRegistry` | none | 已定位 Generic load 状态测试，但未定位此 registry 无匹配分支的直接返回断言，不用近似测试替代。 |  |

<a id="graph-framework-to-rules"></a>

### 从依赖清单选择规则

图 ID：`framework-to-rules` · F1 · 初始化增强包，检查项目实际依赖，按语言选择规则包。重复识别到的同一个包只取一次。

```mermaid
flowchart TD
accTitle: 从依赖清单选择规则
accDescr: 初始化增强包，检查项目实际依赖，按语言选择规则包。重复识别到的同一个包只取一次。
n0["resolveEnhancementGuardRulesForProject"]
n1["初始化增强注册器"]
n2["detectProjectFrameworks"]
n3["按语言和框架筛选 pack"]
n4["排序去重包 + 规则 + detection"]
n0 e0@-->|"先初始化注册器"| n1
n0 e1@-->|"读取真实依赖清单"| n2
n0 e2@-->|"对每语言 resolve"| n3
n3 e3@-->|"按 pack.id 收敛后取规则"| n4
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-framework-to-rules--guard-init-packs"></a>guard-init-packs | 先初始化注册器 | `src/service/guard/EnhancementGuardRules.ts#resolveEnhancementGuardRulesForProject` | direct | recognizes single-line Go require directives through the project Guard entrypoint |  |
| <a id="e-framework-to-rules--guard-detect-frameworks"></a>guard-detect-frameworks | 读取真实依赖清单 | `src/service/guard/EnhancementGuardRules.ts#resolveEnhancementGuardRulesForProject` | direct | recognizes single-line Go require directives through the project Guard entrypoint |  |
| <a id="e-framework-to-rules--guard-select-packs"></a>guard-select-packs | 对每语言 resolve | `src/service/guard/EnhancementGuardRules.ts#resolveEnhancementGuardRulesForProject` | direct | recognizes single-line Go require directives through the project Guard entrypoint |  |
| <a id="e-framework-to-rules--guard-deduplicate-rules"></a>guard-deduplicate-rules | 按 pack.id 收敛后取规则 | `src/service/guard/EnhancementGuardRules.ts#resolveEnhancementGuardRulesForProject` | direct | recognizes single-line Go require directives through the project Guard entrypoint |  |

<a id="graph-discoverer-session-reader-and-cancel"></a>

### 为什么取消后还需要等待

图 ID：`discoverer-session-reader-and-cancel` · R0 · 共用同一发现器的旧接口需要串行访问。若检测已启动，取消时也要等待活动操作结束，避免后续读取混入上一轮的状态。

```mermaid
flowchart TD
accTitle: 为什么取消后还需要等待
accDescr: 共用同一发现器的旧接口需要串行访问。若检测已启动，取消时也要等待活动操作结束，避免后续读取混入上一轮的状态。
n0["withSession请求"]
n1["缺工厂：invalidate并拒绝"]
n2["旧实例共享队列"]
n3["会话read与并行detect"]
n4["finally排空pending"]
n5["assertComplete后释放使用权"]
n0 e0@-->|"strict缺显式工厂立即拒绝"| n1
n0 e1@-->|"旧共享对象交给序列化helper"| n2
n2 e2@-->|"等前序完成再进入read"| n3
n3 e3@-->|"取消也等待活动detect完成"| n4
n4 e4@-->|"检查输入闭包再退出"| n5
classDef entry fill:#e1f1ed,stroke:#44796b,color:#173d33
classDef host fill:#eef0f8,stroke:#7a85a3,color:#303c5c
classDef store fill:#e5eff7,stroke:#7596b2,color:#243e54
classDef error fill:#fff0d9,stroke:#b68a3a,color:#634d29
class n1 error
class n4 error
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-discoverer-session-reader-and-cancel--DISC-R1"></a>DISC-R1 | strict缺显式工厂立即拒绝 | `src/core/discovery/DiscovererRegistry.ts#DiscovererRegistry` | none | 专属严格工厂负例未定位。 |  |
| <a id="e-discoverer-session-reader-and-cancel--DISC-R2"></a>DISC-R2 | 旧共享对象交给序列化helper | `src/core/discovery/DiscovererRegistry.ts#DiscovererRegistry` | direct | waits for every in-flight legacy detector before releasing a cancelled session |  |
| <a id="e-discoverer-session-reader-and-cancel--DISC-R3"></a>DISC-R3 | 等前序完成再进入read | `src/core/discovery/DiscovererSession.ts#withDiscovererSession` | indirect | keeps a shared legacy instance fenced when a queued session is cancelled |  |
| <a id="e-discoverer-session-reader-and-cancel--DISC-R4"></a>DISC-R4 | 取消也等待活动detect完成 | `src/core/discovery/DiscovererRegistry.ts#DiscovererRegistry` | direct | waits for every in-flight legacy detector before releasing a cancelled session |  |
| <a id="e-discoverer-session-reader-and-cancel--DISC-R5"></a>DISC-R5 | 检查输入闭包再退出 | `src/core/discovery/DiscovererRegistry.ts#DiscovererRegistry` | direct | waits for every in-flight legacy detector before releasing a cancelled session | [J02 · live session：链接事实后检查闭包并释放](../../journeys/j02.md#J02-03) |

<a id="graph-dependencies-05"></a>

### 文件依赖精选 · 静态关系

图 ID：`dependencies-05` · F0 · 显式选择集内的实际导入；类型边不代表运行调用，动态未知保留在全量索引。

**谁选择项目发现器，谁选择规则？**

分别从 DiscovererRegistry 和 EnhancementGuardRules 读起。前者管理发现会话，后者根据框架和语言挑选规则。

DiscovererSession 协调共享发现器的使用。增强模块的 index.ts 同时导入和再导出 EnhancementRegistry，真正的规则选择要看 Guard 如何解析规则包。

没有专用实现命中时可以走通用发现器。严格模式缺少要求的工厂会拒绝执行，取消或输入变化也要单独处理。

[registry-generic-fallback](#e-discovery-choice--registry-generic-fallback) · [guard-select-packs](#e-framework-to-rules--guard-select-packs) · [DISC-R1](#e-discoverer-session-reader-and-cancel--DISC-R1) · [DISC-R5](#e-discoverer-session-reader-and-cancel--DISC-R5)

```mermaid
flowchart TD
accTitle: 文件依赖精选 · 静态关系
accDescr: 显式选择集内的实际导入；类型边不代表运行调用，动态未知保留在全量索引。
n0["discovery/DiscovererRegistry.ts"]
n1["discovery/DiscovererSession.ts"]
n2["enhancement/detectFrameworks.ts"]
n3["enhancement/index.ts"]
n4["enhancement/EnhancementRegistry.ts"]
n5["guard/EnhancementGuardRules.ts"]
n0 e0@-->|"值导入"| n1
n3 e1@-->|"值导入"| n4
n3 e2@-->|"再导出"| n4
n5 e3@-->|"混合导入"| n2
n5 e4@-->|"值导入"| n3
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
```

| 边 ID | 关系 | 源码定位 | 断言关系 | case / 缺口 | 相关旅程步骤 |
| --- | --- | --- | --- | --- | --- |
| <a id="e-dependencies-05--dep-05-0"></a>dep-05-0 | 值导入 | `src/core/discovery/DiscovererRegistry.ts:16 → src/core/discovery/DiscovererSession.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-05--dep-05-1"></a>dep-05-1 | 值导入 | `src/core/enhancement/index.ts:11 → src/core/enhancement/EnhancementRegistry.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-05--dep-05-2"></a>dep-05-2 | 再导出 | `src/core/enhancement/index.ts:75 → src/core/enhancement/EnhancementRegistry.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-05--dep-05-3"></a>dep-05-3 | 混合导入 | `src/service/guard/EnhancementGuardRules.ts:14 → src/core/enhancement/detectFrameworks.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |
| <a id="e-dependencies-05--dep-05-4"></a>dep-05-4 | 值导入 | `src/service/guard/EnhancementGuardRules.ts:19 → src/core/enhancement/index.ts` | none | TypeScript AST 静态导入事实，不主张运行调用或断言覆盖。 |  |

## 失败后的状态与恢复责任

先检查已落盘状态，再决定恢复。自动动作只描述代码已执行的分支；显式恢复不能据提示文字推断为自动调用。

<a id="f-F05-strict-unbound-reader" class="stable-anchor"></a>
<a id="f05-strict-unbound-reader--非live-reader会话遇到旧注册实例但未提供session工厂或工厂产物不支持reader" class="stable-anchor"></a>

### F05-strict-unbound-reader · 非live reader会话遇到旧注册实例但未提供session工厂，或工厂产物不支持reader

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | reader被invalidate，会话未启动真实分析 |
| Core自动做什么 | rejectSourceReader抛PROJECT_SOURCE_INPUT_UNCAPTURED |
| 谁显式恢复 | 调用者提供能绑定本次reader/context的工厂后创建新会话；不能伪造supportsSourceReader标志 |
| 必须停止的条件 | 本次输入闭包缺证时不得fallback到live读取 |
| 源码定位 | `src/core/discovery/DiscovererRegistry.ts#DiscovererRegistry` |

```ts
rejectSourceReader(reader, 'discoverer-factory-required', discoverer.id);
```

关联：[DiscovererRegistry.withSession：reader绑定与结束时排空](README.md#m-M05-01) · [符号和调用如何对应](../06-project-context/README.md#graph-pc-handler-facts) · [同一批查询如何结束](../06-project-context/README.md#graph-pc-session) · [为什么取消后还需要等待](README.md#graph-discoverer-session-reader-and-cancel) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/core](../../data/public-api.json)、[@alembic/core/core/discovery](../../data/public-api.json)

返回业务旅程：[怎样查到一行代码的来历？ · live session：链接事实后检查闭包并释放](../../journeys/j02.md#J02-03)

断言关系：**none**。本批未定位完整literal的factory-required专属case；通过代码确认其为严格入口拒绝。

<a id="f-F05-cancelled-legacy" class="stable-anchor"></a>
<a id="f05-cancelled-legacy--并行detect中一个响应取消另一个旧扩展忽略signal仍执行" class="stable-anchor"></a>

### F05-cancelled-legacy · 并行detect中一个响应取消，另一个旧扩展忽略signal仍执行

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 旧实例保持占用，后继共享session仍等待 |
| Core自动做什么 | finally等待全部pendingDetections，再assertComplete，最终release队尾 |
| 谁显式恢复 | 调用者等待本次清理完成后可用新signal显式创建后续请求；不重发旧请求 |
| 必须停止的条件 | 活动旧worker未结束前不释放实例给下一项目 |
| 源码定位 | `src/core/discovery/DiscovererRegistry.ts#DiscovererRegistry` |

```ts
await Promise.all(session.#pendingDetections);
```

关联：[DiscovererRegistry.withSession：reader绑定与结束时排空](README.md#m-M05-01) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/core](../../data/public-api.json)、[@alembic/core/core/discovery](../../data/public-api.json)

断言关系：**direct**。`test/ProjectContextRepoContext.test.ts` · `waits for every in-flight legacy detector before releasing a cancelled session`

取消后旧detect未结束前后继session不开始（cancellation）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(nextStarted).toBe(false);
```

<a id="f-F05-detect-error" class="stable-anchor"></a>
<a id="f05-detect-error--单个discovererdetect抛普通错误且signal未abort" class="stable-anchor"></a>

### F05-detect-error · 单个discoverer.detect抛普通错误且signal未abort

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 该候选变成match=false/confidence=0，其余候选仍有机会 |
| Core自动做什么 | detectWithCancellation降级为detect error；取消错误则按signal重抛 |
| 谁显式恢复 | 查看实际清单/扩展实现并修复后重新detect；无自动修复构建系统 |
| 必须停止的条件 | 不能把该候选未命中说成项目没有对应生态 |
| 源码定位 | `src/core/discovery/DiscovererRegistry.ts#detectWithCancellation` |

```ts
return { confidence: 0, match: false, reason: 'detect error' };
```

关联：未声明跨项关联

断言关系：**none**。未定位普通detect抛错转no-match的直接case；取消/共享实例case只覆盖另外控制分支。

<a id="f-F05-invalid-manifest" class="stable-anchor"></a>
<a id="f05-invalid-manifest--packagejson解析失败或根不是object" class="stable-anchor"></a>

### F05-invalid-manifest · package.json解析失败或根不是object

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 该清单不提供language/framework，其他生态检测继续 |
| Core自动做什么 | 语法损坏return；结构错误诊断并return |
| 谁显式恢复 | 修复清单后由调用者重试；不猜JavaScript/React |
| 必须停止的条件 | 不能把空框架集合当不存在的证明 |
| 源码定位 | `src/core/enhancement/detectFrameworks.ts#detectNodeEcosystem` |

```ts
parsed = JSON.parse(raw);
```

关联：未声明跨项关联

断言关系：**indirect**。`test/unit/DetectFrameworks.test.ts` · `损坏的 package.json:静默跳过,不抛错不猜测`

损坏package不猜语言或框架（negative）。这里只定位断言；实际运行范围见独立运行证据。

```ts
expect(detection.languages).toEqual([]);
```

<a id="f-F05-enhancement-duplicate" class="stable-anchor"></a>
<a id="f05-enhancement-duplicate--两个首次initenhancementregistry在await之前都创建共享_instance" class="stable-anchor"></a>

### F05-enhancement-duplicate · 两个首次initEnhancementRegistry在await之前都创建共享_instance

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 成功模块可能向当前同一registry重复register；重复状态留在进程 |
| Core自动做什么 | 当前没有去重/合流恢复；async项目规则helper用Map抑制其结果重复 |
| 谁显式恢复 | 本轮不修产品；调用者不可声称初始化已并发安全，进程重建仅重置状态而非修复竞争 |
| 必须停止的条件 | R10仍未修复；同步all/resolve结果不能假设pack.id唯一 |
| 源码定位 | `src/core/enhancement/index.ts#initEnhancementRegistry` |

```ts
_instance.register(result.value.pack);
```

关联：[增强包注册与项目精确规则：两级去重不同](README.md#m-M05-06) · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/core](../../data/public-api.json)

断言关系：**none**。R10已有独立probe；既有规则测试比较同一registry结果不能验证无重复。

<a id="f-F05-rule-helper-failure" class="stable-anchor"></a>
<a id="f05-rule-helper-failure--增强初始化或检测外层异常逃出内部容错" class="stable-anchor"></a>

### F05-rule-helper-failure · 增强初始化或检测外层异常逃出内部容错

| 检查项 | 当前代码语义 |
| --- | --- |
| 已留下什么 | 本次结果为空detection/packIds/rules，不能从空集判断合规 |
| Core自动做什么 | resolveEnhancementGuardRulesForProject catch直接返回空结果 |
| 谁显式恢复 | 调用者依诊断与环境修复显式重试；无自动恢复已失败模块 |
| 必须停止的条件 | 不把0条增强规则解释成所有规则已执行且无违规 |
| 源码定位 | `src/service/guard/EnhancementGuardRules.ts#resolveEnhancementGuardRulesForProject` |

```ts
return { detection: empty, packIds: [], rules: [] };
```

关联：未声明跨项关联 · 包入口 [@alembic/core](../../data/public-api.json)、[@alembic/core/guard](../../data/public-api.json)

断言关系：**none**。本批未找到该最外层catch的直接失败注入断言。


<!-- atlas:generated:end -->
