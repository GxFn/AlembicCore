# Atlas 0.4.2 技术复核

Core 基线 `84fa5b4`，上一版图谱 `0c91a0b`。范围限定在独立 Atlas。按问题追踪相关实现、消费方、状态变化和测试，未重新逐字阅读 944 个库存文件，未修改 Core 或外层仓库。

## 最值得交叉阅读的五个问题

| 问题 | 代码依据 | 运行证据与限制 |
| --- | --- | --- |
| 待审核的条目会参与去重吗？ | [普通比较集合](../../maps/14-sustain-proposals/README.md#e-dependencies-14--dep-14-0)包含 pending。无分类先查库，再截取。严格入口用已交给顾问的集合。 | [V10-A](../../evidence/README.md#case-V10-A) 核对六种状态。[V10-B](../../evidence/README.md#case-V10-B) 比较 31 条输入，普通评分 30 条、严格评分 31 条。未借顾问实验证明上游认证通过。 |
| 为什么有余下的待定项没过期？ | [预算按返回行数扣减](../../maps/14-sustain-proposals/README.md#e-proposal-budget--SWEEP-05)，跳过的观察记录占用名额。 | [V11-A](../../evidence/README.md#case-V11-A) 保持同一时刻和同一批记录，分别给 1 个和 2 个名额。[V11-D](../../evidence/README.md#case-V11-D) 验证状态年龄恰好 7 天和再过 1 毫秒两个时点。 |
| executed 能证明正文已更新吗？ | [补丁异常分支](../../maps/14-sustain-proposals/README.md#e-proposal-update-and-failure--PR-04)返回空值，普通更新可能走跳过分支。 | [V11-C](../../evidence/README.md#case-V11-C) 只拒绝新条款的文件持久化。真实提案记录为 executed，条目回到 active，文件和数据库仍为旧条款。复现 R09，未修复产品。 |
| 为什么旧向量的分数更高却没有排在前面？ | [先核对记录再算名次](../../maps/11-retrieval-recipe-context/README.md#graph-rank-after-readback)。原始命中与最终得分使用不同口径。 | [V12-A](../../evidence/README.md#case-V12-A) 观察两个相反名次，[V12-B](../../evidence/README.md#case-V12-B) 观察 4、8、10 的查询窗口。使用固定端口输入，没有实际调用嵌入服务。 |
| 同库的 Guard 为什么查到不同数量的规则？ | [引擎构造分支](../../maps/13-guard-feedback/README.md#graph-guard-source-selection)选择注入仓储或原始适配器。主应用与插件均传入知识仓储。 | [V12-C](../../evidence/README.md#case-V12-C) 在同一个 SQLite 库显式放入 kind 为 pattern 的边界约束。注入仓储读出 5 条，原始适配器 4 条。只核对加载行为。 |

另两项直接影响恢复判断。[V10-D](../../evidence/README.md#case-V10-D) 验证触发词造成的同名文件不会被另一个 ID 覆盖。[V11-B](../../evidence/README.md#case-V11-B) 验证已写 active 后第二段发布信息失败，再次扫描暂存条目没有重新处理该项。初次实验把相同触发词用于多条测试数据，意外触发文件碰撞。随后为独立场景分别指定触发词，将同名拒写保留为单独反例。

## 逐页阅读台账

每页从“沿源码核对”入口进入。原文、图边和详细断言保留同一套稳定 ID。

| 专题 | 本轮核对点 |
| --- | --- |
| [01 系统边界](../../maps/01-overall-package-boundaries/README.md) | 区分包导出、构造注入和实际调用 |
| [02 工作区](../../maps/02-workspace-config-io/README.md) | 重命名两端检查、跨设备复制和删除的分界 |
| [03 数据库](../../maps/03-database-and-repositories/README.md) | 逐迁移事务，文件批次的有限补偿，128 项连接级语句缓存与关闭行为 |
| [04 语法与调用](../../maps/04-syntax-facts-linking/README.md) | 调用点完整性在严格分析和索引路径上的差异 |
| [05 项目发现](../../maps/05-discovery-and-intelligence/README.md) | 单选检测、多选偏好、框架规则包去重 |
| [06 实时查询](../../maps/06-project-context/README.md) | 停止接收、排空、复查取消和释放会话的次序 |
| [07 源码图](../../maps/07-source-graph/README.md) | 引用摘要、行范围与 200 行上限，增量重建条件 |
| [08 认证事实](../../maps/08-certified-project-facts/README.md) | 取得租约时四个身份字段和完成重放 |
| [09 分析计划](../../maps/09-planning-host-workflows/README.md) | 按维度命名的恢复点、会话归属及清理条件 |
| [10 知识保存](../../maps/10-knowledge-authoring-persistence/README.md) | 前置相似度、置信阈值、目标文件身份、发布条件和向量维护 |
| [11 搜索](../../maps/11-retrieval-recipe-context/README.md) | 去重后的名次、同分排序、稳定性上界和停止扩窗 |
| [12 向量](../../maps/12-vector-generations/README.md) | 并发激活、回退前提、快照期间新增日志的保留 |
| [13 规则](../../maps/13-guard-feedback/README.md) | 类型谓词、状态范围、缓存与严重级别 |
| [14 维护](../../maps/14-sustain-proposals/README.md) | 比较池、提案和暂存三条路径，两个宿主的驱动顺序和错误处理 |
| [15 严格评审](../../maps/15-strict-production-authority/README.md) | 重试要匹配的 10 个字段，数据库主文件可签发的条件 |
| [16 作业](../../maps/16-runtime-events-lifecycle/README.md) | 补齐排队直接结束的方向，区分重复启动和终态返回 |
| [17 发布](../../maps/17-contracts-tooling-verification/README.md) | 导出策略、消费者扫描、打包检查、UTF-8 截断与归档说明 |

## 准确性与复验

- 63 张业务图、17 张静态依赖图。393 条业务关系中，156 条有直接断言，160 条有间接断言，77 条仅声明源码关系。本轮在 363 处业务定位和 216 处断言定位上取得唯一原文行号。相同片段多处出现时不猜行号。
- 专题内共展示 175 条静态依赖，按原始语句身份去重后为 174 条。每条展示源文件、目标文件与声明行。两侧路径代表语法导入和解析目标。具名引用基于 TypeScript 符号，类型导入不作为已运行证据。
- 12 个场景共 73 个用例，其中 34 个有逐用例证据，19 份额外观察。新增的 11 个用例位于 [决策路径探针](../../probes/decision-paths.test.ts)。用例通过表示观察与断言一致，风险复现仍保留风险分类。
- 使用 Node 26.13.1。`npm run evidence:run -- all --local` 重新执行选定范围，`npm run inventory:write` 重建阅读材料。原始报告暂存在忽略目录，提交内容仅含可移植投影。没有执行根包全量测试、发布、宿主模型分析或线上访问。
- [实际浏览器回执](../../data/reader-receipt.json)覆盖 1440×900、1024×768 和 390×844。17 个专题均检查 SVG、画布、页内锚点和指向运行用例的目标。新增情境逐项切换。全屏通过按钮退出，自动化按键退出未确认。
- `npm run check` 和 `npm run check:portable` 退出码均为 0。Atlas 自身 73 个测试通过，格式、类型、探针类型、库存、结构、当前来源、场景证据、渲染、交互、隔离和构建均通过。首屏 JavaScript 160,123 字节。
- 旧工作区的 11 份原件仍不可用，独立的 `npm run check:provenance` 返回 1。没有据此重写旧记录。图形引擎按需加载，构建仍提示个别分块超过 500 kB。

[返回图谱说明](../../README.md)
