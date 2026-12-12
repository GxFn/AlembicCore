# 独立运行证据

由明确执行命令产生回执，再由inventory:write派生。通过只对所列样本及来源身份成立。

<a id="V01"></a>

## V01 · 知识文件先行：DB分歧、阻断与显式同步

状态：passed · 已复核本机暂存的报告、用例、观察及来源。原始材料不随静态阅读器分发。

环境：{"node":"v26.13.1","platform":"darwin","arch":"arm64","vitest":"4.1.6"}

实际执行：2026-12-12T14:12:15.732Z；case数：22。

原始记录：`local-runs/2026-12-12/v01-2026-12-12T14-12-12-347Z/report.json`

- create/update/quality/deprecate共用一套真实文件/DB夹具；不覆盖delete语义。
- sync helper实际调用KnowledgeSyncService.syncAll(runtime.sqlite)，异常中的reconcileVia字符串仍是KnowledgeSyncService.sync；图谱应区分提示与实际恢复命令。
- 不证明关系、审计、事件监听器、vector全链原子性，也不证明真实宿主接通。
- 本回执按完整Core产品库存绑定来源；主要实现路径用于阅读导航，不代表完整传递调用闭包。

本场景保留run级证据，尚未声明逐case到失败/步骤的精确映射。


<a id="V02"></a>

## V02 · 源码索引：内容身份、代际取消与显式追赶

状态：passed · 已复核本机暂存的报告、用例、观察及来源。原始材料不随静态阅读器分发。

环境：{"node":"v26.13.1","platform":"darwin","arch":"arm64","vitest":"4.1.6"}

实际执行：2026-12-12T14:12:19.401Z；case数：6。

原始记录：`local-runs/2026-12-12/v02-2026-12-12T14-12-15-733Z/report.json`

- 这些case不证明外部CodeGraph补边完整，也未修复R06的callSitesComplete传播问题。
- partial case中parser-timeout由maxParseBytes预算产生，不是实际CPU挂起或系统超时实验。
- SourceGraph scope/数据库均是临时fixture，没有真实项目索引变化。
- 本回执按完整Core产品库存绑定来源；主要实现路径用于阅读导航，不代表完整传递调用闭包。

本场景保留run级证据，尚未声明逐case到失败/步骤的精确映射。


<a id="V03"></a>

## V03 · 认证工件与租约：中断后同身份重放

状态：passed · 已复核本机暂存的报告、用例、观察及来源。原始材料不随静态阅读器分发。

环境：{"node":"v26.13.1","platform":"darwin","arch":"arm64","vitest":"4.1.6"}

实际执行：2026-12-12T14:12:22.368Z；case数：4。

原始记录：`local-runs/2026-12-12/v03-2026-12-12T14-12-19-401Z/report.json`

- 通过步骤hook模拟中断，不是杀进程、断电或磁盘硬件故障实验。
- 实测同进程新store实例，不是独立操作系统进程恢复；不得用fresh process描述V03。
- 没有并发读者逐瞬间读取JSON的探针；标题without exposing partial JSON只对应原子步骤设计和可读重放结果，不能扩展成全时序证明。
- 不自动接管其他run，不自动重新执行consumer adapter。
- 本回执按完整Core产品库存绑定来源；主要实现路径用于阅读导航，不代表完整传递调用闭包。

本场景保留run级证据，尚未声明逐case到失败/步骤的精确映射。


<a id="V04"></a>

## V04 · 向量WAL：快照写失败后显式flush与重开

状态：passed · 已复核本机暂存的报告、用例、观察及来源。原始材料不随静态阅读器分发。

环境：{"node":"v26.13.1","platform":"darwin","arch":"arm64","vitest":"4.1.6"}

实际执行：2026-12-12T14:12:24.067Z；case数：3。

原始记录：`local-runs/2026-12-12/v04-2026-12-12T14-12-22-369Z/report.json`

- destroy会同步保存；第三case明确恢复旧快照构造输入，不能称destroy等价进程崩溃。
- 前两case不是独立进程重启；是新adapter实例重开。
- 不证明断电fsync整体保证，也不证明坏CRC对应丢失数据可修复。
- 不调用embedding provider，也不覆盖知识live-truth/filter/publication全链。
- 本回执按完整Core产品库存绑定来源；主要实现路径用于阅读导航，不代表完整传递调用闭包。

本场景保留run级证据，尚未声明逐case到失败/步骤的精确映射。


<a id="V05"></a>

## V05 · 严格语义评审离线回执：V4/V5序列化、新进程重验与篡改拒绝

状态：passed · 已复核本机暂存的报告、用例、观察及来源。原始材料不随静态阅读器分发。

环境：{"node":"v26.13.1","platform":"darwin","arch":"arm64","vitest":"4.1.6"}

实际执行：2026-12-12T14:12:31.557Z；case数：4。

原始记录：`local-runs/2026-12-12/v05-2026-12-12T14-12-24-068Z/report.json`

- CLI只能运行SharedHarvestSemanticEvidenceAuthority主文件；DurableSemanticDispositionFreshProcess是嵌套support，单独无env运行会skip，不能算独立通过。
- 外层Vitest JSON expected4 cases，不应把两个子进程case误计为外层6；父case的stdout断言提供nested通过依据。
- Gateway名称包含Agent但本样本全在Core；没有修改或启动AlembicAgent。
- 断言是签名、receipt binding、request结构与验证合同；reviewer内容由fixture给定，不证明真实模型评审质量。
- 未覆盖Main持久化/实际发布，未修复R01，也未针对当前消费端expectedSemanticRequest换请求做独立负例；不要关联stf-current-request-mismatch为已实测。
- 本回执按完整Core产品库存绑定来源；主要实现路径用于阅读导航，不代表完整传递调用闭包。
- 子进程通过由外层case断言其输出含1 passed证明；本回执只保存外层原始报告，不声称保存了子进程独立stdout。

本场景保留run级证据，尚未声明逐case到失败/步骤的精确映射。


<a id="V06"></a>

## V06 · 知识删除：文件、目标事务与后置事件分段恢复

状态：passed · 已复核本机暂存的报告、用例、观察及来源。原始材料不随静态阅读器分发。

环境：{"node":"v26.13.1","platform":"darwin","arch":"arm64","vitest":"4.1.6"}

实际执行：2026-12-12T14:12:34.949Z；case数：9。

原始记录：`local-runs/2026-12-12/v06-2026-12-12T14-12-31-558Z/report.json`

- 同ID重试限于主行仍存在的分歧；主行已无不能靠再次delete重放消费者。
- 审计失败non-blocking，事件计数不是向量已刷盘证明。

## 逐case业务结论与观察

<a id="case-V06-D1"></a>

### V06-D1 · unlink拒绝后文件和主行仍在，未发删除事件。

**拒绝验证** · 测试与所列观察相符 · 真实文件或数据库

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 只对目标文件unlink注入错误 |
| 执行动作 | 仅执行case中明确调用，不推断自动恢复 |
| 测试用例 | `test/KnowledgeServicePersistence.test.ts` · KnowledgeService file-first commands delete preserves DB truth on unlink failure |

- 只证明所列case，其他副作用、并发与宿主接线未验证。

**断言摘录**

```ts
expect(fs.existsSync(file)).toBe(true);
```

相关功能　[M10-06](../maps/10-knowledge-authoring-persistence/README.md#m-M10-06)

失败与恢复　[K3-DELETE-FILE](../maps/10-knowledge-authoring-persistence/README.md#f-K3-DELETE-FILE)

回到旅程　[J05-01](../journeys/j05.md#J05-01)

<a id="case-V06-D2"></a>

### V06-D2 · 文件ID归属歧义阻断删除，DB未改变。

**拒绝验证** · 测试与所列观察相符 · 真实文件或数据库

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 目标Markdown含重复id字段 |
| 执行动作 | 仅执行case中明确调用，不推断自动恢复 |
| 测试用例 | `test/KnowledgeServicePersistence.test.ts` · KnowledgeService file-first commands delete preserves DB truth on ambiguous-owner failure |

- 只证明所列case，其他副作用、并发与宿主接线未验证。

**断言摘录**

```ts
expect(await env.repo.findById(id)).not.toBeNull();
```

相关功能　[M10-06](../maps/10-knowledge-authoring-persistence/README.md#m-M10-06)

失败与恢复　[K3-DELETE-FILE](../maps/10-knowledge-authoring-persistence/README.md#f-K3-DELETE-FILE)

回到旅程　[J05-01](../journeys/j05.md#J05-01)

<a id="case-V06-D3"></a>

### V06-D3 · 文件已不存在仍可清理现存DB主行。

**正常路径** · 测试与所列观察相符 · 真实文件或数据库

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 调用前显式移除fixture文件 |
| 执行动作 | 仅执行case中明确调用，不推断自动恢复 |
| 测试用例 | `test/KnowledgeServicePersistence.test.ts` · KnowledgeService file-first commands delete retains deletion of an index row whose file is already absent |

- 只证明所列case，其他副作用、并发与宿主接线未验证。

**断言摘录**

```ts
expect(await env.repo.findById(id)).toBeNull();
```

相关功能　[M10-06](../maps/10-knowledge-authoring-persistence/README.md#m-M10-06)

回到旅程　[J05-02](../journeys/j05.md#J05-02)

<a id="case-V06-D4"></a>

### V06-D4 · 目标/FK事务拒绝时保留从表；排故后service.delete清理主行与所列从表。

**恢复验证** · 测试与所列观察相符 · 真实文件或数据库

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 所选case内明确注入；正常路径无注入 |
| 执行动作 | 仅执行case中明确调用，不推断自动恢复 |
| 测试用例 | `test/KnowledgeServicePersistence.test.ts` · KnowledgeService file-first commands delete deletes dependent proposal, warning and lifecycle rows in the repository transaction |

- 失败段直接调用repository.delete；不证明全部referrer与文件受同一事务保护。

**断言摘录**

```ts
expect(db.prepare(`SELECT count(*) AS n FROM ${table}`).get()).toEqual({ n: 0 });
```

相关功能　[M10-06](../maps/10-knowledge-authoring-persistence/README.md#m-M10-06)

失败与恢复　[K3-DELETE-DB](../maps/10-knowledge-authoring-persistence/README.md#f-K3-DELETE-DB)

回到旅程　[J05-02](../journeys/j05.md#J05-02)

<a id="case-V06-D5"></a>

### V06-D5 · ABORT后目标文件已无、主行仍在；同ID再次delete完成清理。

**恢复验证** · 测试与所列观察相符 · 真实文件或数据库

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 目标DELETE触发器RAISE(ABORT) |
| 执行动作 | 移除触发器后显式service.delete(id, context) |
| 测试用例 | `test/KnowledgeServicePersistence.test.ts` · KnowledgeService file-first commands delete reports a DB ABORT after file removal and supports retry |

- 只证明所列case，其他副作用、并发与宿主接线未验证。

**断言摘录**

```ts
expect(await env.repo.findById(id)).toBeNull();
```

相关功能　[M10-06](../maps/10-knowledge-authoring-persistence/README.md#m-M10-06)

失败与恢复　[K3-DELETE-DB](../maps/10-knowledge-authoring-persistence/README.md#f-K3-DELETE-DB)

回到旅程　[J05-02](../journeys/j05.md#J05-02)

<a id="case-V06-D6"></a>

### V06-D6 · IGNORE不会成为假成功；分歧后同ID再次delete完成清理。

**恢复验证** · 测试与所列观察相符 · 真实文件或数据库

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 目标DELETE触发器RAISE(IGNORE) |
| 执行动作 | 移除触发器后显式service.delete(id, context) |
| 测试用例 | `test/KnowledgeServicePersistence.test.ts` · KnowledgeService file-first commands delete reports a DB IGNORE after file removal and supports retry |

- 只证明所列case，其他副作用、并发与宿主接线未验证。

**断言摘录**

```ts
expect(fs.existsSync(file)).toBe(false);
```

相关功能　[M10-06](../maps/10-knowledge-authoring-persistence/README.md#m-M10-06)

失败与恢复　[K3-DELETE-DB](../maps/10-knowledge-authoring-persistence/README.md#f-K3-DELETE-DB)

回到旅程　[J05-02](../journeys/j05.md#J05-02)

<a id="case-V06-D7"></a>

### V06-D7 · 同一fixture记录文件先删、DB拒绝、同ID重试后主行消失与事件一次。

**恢复验证** · 测试与所列观察相符 · 真实文件或数据库

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 真实SQLite DELETE触发器拒绝 |
| 执行动作 | 排除DB触发器后显式重试同ID delete |
| 测试用例 | `alembic-core-architecture-atlas/probes/persistence-recovery.test.ts` · Atlas persistence recovery deletion DB failure leaves a retryable identity |

- 只证明所列case，其他副作用、并发与宿主接线未验证。

| 观察字段 | 实际读回 | 预期或比较条件 |
| --- | --- | --- |
| `before.rows` | `1` | `1` |
| `failed.rows` | `1` | `1` |
| `failed.fileExists` | `false` | `false` |
| `failed.events` | `0` | `0` |
| `recovered.rows` | `0` | `0` |
| `recovered.sameId` | `true` | `true` |
| `recovered.events` | `1` | `1` |
| `recovered.id` | `"77777777-7777-4777-8777-777777777761"` | `等于 entryId` |

<details><summary>展开原始观察字段</summary>

```json
[
  {
    "fixture": "real-markdown-sqlite",
    "entryId": "77777777-7777-4777-8777-777777777761",
    "before": {
      "rows": 1,
      "fileExists": true,
      "fileHash": "sha256:9baa5c972db522100a0b630ef70dec489a753aafedebb810fc2748799509324b",
      "events": 0
    },
    "failed": {
      "rows": 1,
      "fileExists": false,
      "events": 0
    },
    "recovered": {
      "id": "77777777-7777-4777-8777-777777777761",
      "rows": 0,
      "fileExists": false,
      "events": 1,
      "sameId": true
    },
    "scenario": "V06",
    "caseId": "V06-D7",
    "observationId": "delete-state"
  }
]
```

</details>

**断言摘录**

```ts
expect(recovered).toEqual(
```

相关功能　[M10-06](../maps/10-knowledge-authoring-persistence/README.md#m-M10-06)

失败与恢复　[K3-DELETE-DB](../maps/10-knowledge-authoring-persistence/README.md#f-K3-DELETE-DB)

回到旅程　[J05-02](../journeys/j05.md#J05-02) · [J05-04](../journeys/j05.md#J05-04)

<a id="case-V06-D8"></a>

### V06-D8 · 审计拒绝不阻断；同步事件报错发生在删除后，再delete得到NotFound。

**边界观察** · 测试与所列观察相符 · 真实存储与受控输入

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 审计port拒绝及同步EventBus listener抛错 |
| 执行动作 | 重读已删除真相后用同ID再次调用以核对NotFound；不补回实体 |
| 测试用例 | `alembic-core-architecture-atlas/probes/persistence-recovery.test.ts` · Atlas persistence recovery deletion listener failure does not restore committed truth |

- 边界观察成立不表示失败的审计或listener已恢复。
- 审计是拒绝端口夹具，文件与SQLite为真实实现。

| 观察字段 | 实际读回 | 预期或比较条件 |
| --- | --- | --- |
| `rows` | `0` | `0` |
| `fileExists` | `false` | `false` |
| `auditAttempts` | `1` | `1` |
| `listenerAttempts` | `1` | `1` |
| `retryRejectedAsNotFound` | `true` | `true` |
| `auditFailureWasNonBlocking` | `true` | `true` |

<details><summary>展开原始观察字段</summary>

```json
[
  {
    "rows": 0,
    "fileExists": false,
    "auditAttempts": 1,
    "listenerAttempts": 1,
    "retryRejectedAsNotFound": true,
    "auditFailureWasNonBlocking": true,
    "scenario": "V06",
    "caseId": "V06-D8",
    "observationId": "delete-post"
  }
]
```

</details>

**断言摘录**

```ts
expect({ auditAttempts, listenerAttempts }).toEqual(
```

相关功能　[M10-06](../maps/10-knowledge-authoring-persistence/README.md#m-M10-06)

失败与恢复　[K3-DELETE-POST](../maps/10-knowledge-authoring-persistence/README.md#f-K3-DELETE-POST)

回到旅程　[J05-03](../journeys/j05.md#J05-03) · [J05-04](../journeys/j05.md#J05-04)

<a id="case-V06-D9"></a>

### V06-D9 · 删除目标后反向引用清理在显式sync之后仍保持。

**正常路径** · 测试与所列观察相符 · 真实文件或数据库

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 所选case内明确注入；正常路径无注入 |
| 执行动作 | 仅执行case中明确调用，不推断自动恢复 |
| 测试用例 | `test/KnowledgeServicePersistence.test.ts` · KnowledgeService file-first commands keeps reverse-reference cleanup durable after deleting its target |

- 只证明所列case，其他副作用、并发与宿主接线未验证。

**断言摘录**

```ts
expect(await related()).toEqual([]);
```

相关功能　[M10-06](../maps/10-knowledge-authoring-persistence/README.md#m-M10-06)

回到旅程　[J05-02](../journeys/j05.md#J05-02)

<a id="V07"></a>

## V07 · syncAll：后置维护拒绝、真实store恢复与返回状态边界

状态：passed · 已复核本机暂存的报告、用例、观察及来源。原始材料不随静态阅读器分发。

环境：{"node":"v26.13.1","platform":"darwin","arch":"arm64","vitest":"4.1.6"}

实际执行：2026-12-12T14:12:38.174Z；case数：4。

原始记录：`local-runs/2026-12-12/v07-2026-12-12T14-12-34-949Z/report.json`

- completed仅表示端口返回，nested report及store须另查。
- 没有外部embedding/API，空权威语料的删除恢复不证明生成向量质量。
- read skip是受控观察，不修改Core故障语义。

## 逐case业务结论与观察

<a id="case-V07-S1"></a>

### V07-S1 · 维护端口拒绝时DB已deprecated且region仍在；显式重试后真实HNSW新adapter重开无遗留向量。

**恢复验证** · 测试与所列观察相符 · 真实文件或数据库

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 真实store.remove对选定region暂时抛错；其他写入真实 |
| 执行动作 | fixture将Core reconcileIndex.errors转reject；恢复remove后调用者显式syncAll并flush、同进程新adapter重开 |
| 测试用例 | `alembic-core-architecture-atlas/probes/persistence-recovery.test.ts` · Atlas persistence recovery sync maintenance rejection preserves DB changes and recovers the real vector store |

- 错误报告转reject是fixture端口策略，不是syncAll或当前外层宿主的隐式策略。
- 使用实际Markdown、SQLite、VectorService和HNSW；无embedding/API请求。
- 同进程新adapter重开，不证明断电、跨进程或外层多代际发布。

| 观察字段 | 实际读回 | 预期或比较条件 |
| --- | --- | --- |
| `failed.lifecycle` | `"deprecated"` | `"deprecated"` |
| `failed.regionPresent` | `true` | `true` |
| `failed.syncReturnedReport` | `false` | `false` |
| `recovered.sameId` | `true` | `true` |
| `recovered.maintenanceStatus` | `"completed"` | `"completed"` |
| `recovered.reopenedIds` | `[]` | `[]` |
| `recovered.legacyPresent` | `false` | `false` |
| `recovered.regionPresent` | `false` | `false` |
| `recovered.lifecycle` | `"deprecated"` | `"deprecated"` |
| `recovered.report.finalInspection.healthy` | `true` | `true` |
| `recovered.report.errors` | `[]` | `[]` |
| `recovered.id` | `"77777777-7777-4777-8777-777777777771"` | `等于 entryId` |

<details><summary>展开原始观察字段</summary>

```json
[
  {
    "fixture": "real-markdown-sqlite-hnsw",
    "entryId": "77777777-7777-4777-8777-777777777771",
    "adapterPolicy": "reconcileIndex errors become rejection in fixture only",
    "before": {
      "lifecycle": "active",
      "fileExists": true,
      "ids": [
        "entry_77777777-7777-4777-8777-777777777771",
        "recipe_region_77777777-7777-4777-8777-777777777771_identity_ps1_intent_c711d1e1589b5e5300c232e2"
      ]
    },
    "failed": {
      "lifecycle": "deprecated",
      "fileExists": false,
      "legacyPresent": false,
      "regionPresent": true,
      "report": {
        "orphansRemoved": 1,
        "recipeRegionOrphansRemoved": 0,
        "missingSynced": 0,
        "errors": [
          "recipe-region-orphan-remove-failed:recipe_region_77777777-7777-4777-8777-777777777771_identity_ps1_intent_c711d1e1589b5e5300c232e2:atlas region remove fault"
        ],
        "initialInspection": {
          "healthy": false,
          "expectedCount": 0,
          "presentCount": 1,
          "missingIds": [],
          "orphanIds": [
            "recipe_region_77777777-7777-4777-8777-777777777771_identity_ps1_intent_c711d1e1589b5e5300c232e2"
          ],
          "staleIds": [],
          "staleGenerationIds": [],
          "duplicateIds": [],
          "partialIds": [],
          "hashMismatchIds": [],
          "dimensionMismatchIds": []
        },
        "legacyEntryVectorsRemoved": 1,
        "degradedReason": "embed-provider-unavailable",
        "finalInspection": {
          "healthy": false,
          "expectedCount": 0,
          "presentCount": 1,
          "missingIds": [],
          "orphanIds": [
            "recipe_region_77777777-7777-4777-8777-777777777771_identity_ps1_intent_c711d1e1589b5e5300c232e2"
          ],
          "staleIds": [],
          "staleGenerationIds": [],
          "duplicateIds": [],
          "partialIds": [],
          "hashMismatchIds": [],
          "dimensionMismatchIds": []
        },
        "missingDeferred": 0
      },
      "syncReturnedReport": false
    },
    "recovered": {
      "lifecycle": "deprecated",
      "id": "77777777-7777-4777-8777-777777777771",
      "sameId": true,
      "maintenanceStatus": "completed",
      "report": {
        "orphansRemoved": 0,
        "recipeRegionOrphansRemoved": 1,
        "missingSynced": 0,
        "errors": [],
        "initialInspection": {
          "healthy": false,
          "expectedCount": 0,
          "presentCount": 1,
          "missingIds": [],
          "orphanIds": [
            "recipe_region_77777777-7777-4777-8777-777777777771_identity_ps1_intent_c711d1e1589b5e5300c232e2"
          ],
          "staleIds": [],
          "staleGenerationIds": [],
          "duplicateIds": [],
          "partialIds": [],
          "hashMismatchIds": [],
          "dimensionMismatchIds": []
        },
        "finalInspection": {
          "healthy": true,
          "expectedCount": 0,
          "presentCount": 0,
          "missingIds": [],
          "orphanIds": [],
          "staleIds": [],
          "staleGenerationIds": [],
          "duplicateIds": [],
          "partialIds": [],
          "hashMismatchIds": [],
          "dimensionMismatchIds": []
        }
      },
      "reopenedIds": [],
      "legacyPresent": false,
      "regionPresent": false
    },
    "scenario": "V07",
    "caseId": "V07-S1",
    "observationId": "sync-vector"
  }
]
```

</details>

**断言摘录**

```ts
expect(recovered.reopenedIds).toEqual([]);
```

相关功能　[M10-04](../maps/10-knowledge-authoring-persistence/README.md#m-M10-04)

失败与恢复　[K3-SYNC-VECTOR](../maps/10-knowledge-authoring-persistence/README.md#f-K3-SYNC-VECTOR)

回到旅程　[J01-05](../journeys/j01.md#J01-05)

<a id="case-V07-S2"></a>

### V07-S2 · completed只说明端口resolve；嵌套业务报告仍可failed。

**边界观察** · 测试与所列观察相符 · 内存或注入端口

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 端口resolve一份failed报告 |
| 执行动作 | 读取外层调用状态和嵌套业务报告 |
| 测试用例 | `alembic-core-architecture-atlas/probes/persistence-recovery.test.ts` · Atlas persistence recovery sync completed can carry a failed maintenance business report |

- 仅证明Core端口返回合同；该case没有实际向量维护。

| 观察字段 | 实际读回 | 预期或比较条件 |
| --- | --- | --- |
| `invocationStatus` | `"completed"` | `"completed"` |
| `businessReport.status` | `"failed"` | `"failed"` |
| `contractOnly` | `true` | `true` |

<details><summary>展开原始观察字段</summary>

```json
[
  {
    "invocationStatus": "completed",
    "businessReport": {
      "status": "failed",
      "reason": "controlled-report"
    },
    "contractOnly": true,
    "scenario": "V07",
    "caseId": "V07-S2",
    "observationId": "sync-result"
  }
]
```

</details>

**断言摘录**

```ts
expect(report.vectorMaintenanceStatus).toBe('completed');
```

相关功能　[M10-04](../maps/10-knowledge-authoring-persistence/README.md#m-M10-04)

失败与恢复　[K3-SYNC-RESULT](../maps/10-knowledge-authoring-persistence/README.md#f-K3-SYNC-RESULT)

回到旅程　[J01-05](../journeys/j01.md#J01-05)

<a id="case-V07-S3"></a>

### V07-S3 · 受控短暂读取失败可把仍存在的文件判作orphan；排故重扫恢复文件中的lifecycle。

**风险观察** · 测试与所列观察相符 · 真实文件或数据库

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 精确目标文件的一次readFileSync失败；另做实际无文件control |
| 执行动作 | dryRun→受控正式写→解除读故障后同根sync→实际缺文件对照 |
| 测试用例 | `alembic-core-architecture-atlas/probes/persistence-recovery.test.ts` · Atlas persistence recovery sync read failure and real file absence produce distinguishable orphan observations |

- 这是本轮受控行为观察，不意味着自动恢复可靠，也未修复产品。
- orphaned报告不独立证明文件被删除；此case未配置向量维护。

| 观察字段 | 实际读回 | 预期或比较条件 |
| --- | --- | --- |
| `dryRun.maintenanceStatus` | `"skipped-dry-run"` | `"skipped-dry-run"` |
| `failed.skipped` | `1` | `1` |
| `failed.lifecycle` | `"deprecated"` | `"deprecated"` |
| `failed.fileExists` | `true` | `true` |
| `recovered.skipped` | `0` | `0` |
| `recovered.lifecycle` | `"active"` | `"active"` |
| `absentControl.fileExists` | `false` | `false` |
| `sameFileHash` | `true` | `true` |
| `recovered.fileHash` | `"sha256:b00471208f4c222460ed48fd324d30eca5c3343be033448074fddedbcdfbaf36"` | `等于 failed.fileHash` |
| `failed.orphaned.0` | `"77777777-7777-4777-8777-777777777773"` | `等于 entryId` |

<details><summary>展开原始观察字段</summary>

```json
[
  {
    "entryId": "77777777-7777-4777-8777-777777777773",
    "dryRun": {
      "skipped": 1,
      "orphaned": [
        "77777777-7777-4777-8777-777777777773"
      ],
      "maintenanceStatus": "skipped-dry-run"
    },
    "failed": {
      "skipped": 1,
      "orphaned": [
        "77777777-7777-4777-8777-777777777773"
      ],
      "lifecycle": "deprecated",
      "fileExists": true,
      "fileHash": "sha256:b00471208f4c222460ed48fd324d30eca5c3343be033448074fddedbcdfbaf36"
    },
    "recovered": {
      "skipped": 0,
      "orphaned": [],
      "lifecycle": "active",
      "fileHash": "sha256:b00471208f4c222460ed48fd324d30eca5c3343be033448074fddedbcdfbaf36"
    },
    "absentControl": {
      "fileExists": false,
      "orphaned": [
        "77777777-7777-4777-8777-777777777773"
      ]
    },
    "sameFileHash": true,
    "scenario": "V07",
    "caseId": "V07-S3",
    "observationId": "sync-read-skip"
  }
]
```

</details>

**断言摘录**

```ts
expect(recovered).toMatchObject(
```

相关功能　[M10-04](../maps/10-knowledge-authoring-persistence/README.md#m-M10-04)

失败与恢复　[K3-SYNC-SKIP](../maps/10-knowledge-authoring-persistence/README.md#f-K3-SYNC-SKIP)

回到旅程　[J01-05](../journeys/j01.md#J01-05)

<a id="case-V07-S4"></a>

### V07-S4 · 空文件语料仍做孤儿检查；syncAll等待维护Promise后返回。

**正常路径** · 测试与所列观察相符 · 真实存储与受控输入

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 所选case内明确注入；正常路径无注入 |
| 执行动作 | 仅执行case中明确调用，不推断自动恢复 |
| 测试用例 | `test/KnowledgeProductizationLifecycle.test.ts` · Knowledge productization lifecycle deprecates an orphan for an empty corpus and awaits authoritative vector maintenance |

- Markdown/SQLite真实，维护是受控Promise；不证明store恢复。

**断言摘录**

```ts
expect(settled).toBe(false);
```

相关功能　[M10-04](../maps/10-knowledge-authoring-persistence/README.md#m-M10-04)

回到旅程　[J01-05](../journeys/j01.md#J01-05)

<a id="V08"></a>

## V08 · Strict prepared：同身份端口重放与写前拒绝

状态：passed · 已复核本机暂存的报告、用例、观察及来源。原始材料不随静态阅读器分发。

环境：{"node":"v26.13.1","platform":"darwin","arch":"arm64","vitest":"4.1.6"}

实际执行：2026-12-12T14:12:40.211Z；case数：7。

原始记录：`local-runs/2026-12-12/v08-2026-12-12T14-12-38-174Z/report.json`

- crash是create夹具设置stored后抛错，非真实DB/文件/journal/进程中断。
- dbHash/fileHash是预期值；不因返回recovered推断现场完整hash匹配。
- 不执行Agent、Main持久化、journal consumed或公开发布。

## 逐case业务结论与观察

<a id="case-V08-P1"></a>

### V08-P1 · 有效输入在端口合同内固定prepared ID并读回created，UUID新增为0。

**正常路径** · 测试与所列观察相符 · 内存或注入端口

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 所选case内明确注入；正常路径无注入 |
| 执行动作 | 仅执行case中明确调用，不推断自动恢复 |
| 测试用例 | `test/StrictPreparedRecipeGateway.test.ts` · strict prepared Recipe Gateway path authorizes the internal prepared ID, reads it back, and reports zero UUID allocation |

- 内存stored与vi.fn端口；无真实文件/SQLite/journal或进程崩溃。
- inspection的db/file hash为预设值；不证明现场字节完整性。

**断言摘录**

```ts
expect(result.status).toBe('created');
```

相关功能　[M15-15](../maps/15-strict-production-authority/README.md#m-M15-15)

回到旅程　[J04-S05](../journeys/j04.md#J04-S05)

<a id="case-V08-P2"></a>

### V08-P2 · 精确已有inspection返回recovered，本次不调用create。

**恢复验证** · 测试与所列观察相符 · 内存或注入端口

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 所选case内明确注入；正常路径无注入 |
| 执行动作 | 仅执行case中明确调用，不推断自动恢复 |
| 测试用例 | `test/StrictPreparedRecipeGateway.test.ts` · strict prepared Recipe Gateway path recovers an exact persist-before-consumed row without creating a duplicate |

- 内存stored与vi.fn端口；无真实文件/SQLite/journal或进程崩溃。
- inspection的db/file hash为预设值；不证明现场字节完整性。

**断言摘录**

```ts
expect(create).not.toHaveBeenCalled();
```

相关功能　[M15-15](../maps/15-strict-production-authority/README.md#m-M15-15)

失败与恢复　[stf-prepared-after-write](../maps/15-strict-production-authority/README.md#f-stf-prepared-after-write)

回到旅程　[J04-S05](../journeys/j04.md#J04-S05)

<a id="case-V08-P3"></a>

### V08-P3 · create夹具先保存内存inspection再抛错；同身份重调recovered，总create仅一次。

**恢复验证** · 测试与所列观察相符 · 内存或注入端口

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | create设置内存stored后抛错 |
| 执行动作 | 同item/prepared/context显式重调 |
| 测试用例 | `test/StrictPreparedRecipeGateway.test.ts` · strict prepared Recipe Gateway path replays a persist-before-journal-consumed crash without a second Recipe |

- 内存stored与vi.fn端口；无真实文件/SQLite/journal或进程崩溃。
- inspection的db/file hash为预设值；不证明现场字节完整性。

**断言摘录**

```ts
expect(create).toHaveBeenCalledTimes(1);
```

相关功能　[M15-15](../maps/15-strict-production-authority/README.md#m-M15-15)

失败与恢复　[stf-prepared-after-write](../maps/15-strict-production-authority/README.md#f-stf-prepared-after-write)

回到旅程　[J04-S05](../journeys/j04.md#J04-S05)

<a id="case-V08-P4"></a>

### V08-P4 · 授权false或旧revision inspection均拒绝。

**拒绝验证** · 测试与所列观察相符 · 内存或注入端口

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 授权返回false；另一个gateway返回旧revision |
| 执行动作 | 仅执行case中明确调用，不推断自动恢复 |
| 测试用例 | `test/StrictPreparedRecipeGateway.test.ts` · strict prepared Recipe Gateway path fails closed for unauthorized or mismatched revision readback |

- 内存stored与vi.fn端口；无真实文件/SQLite/journal或进程崩溃。
- inspection的db/file hash为预设值；不证明现场字节完整性。
- 此case包含授权拒绝与revision冲突两段；冲突的精确断言另见对应failure条目。

**断言摘录**

```ts
.rejects.toThrow('STRICT_PREPARED_PERSISTENCE_UNAUTHORIZED');
```

相关功能　[M15-15](../maps/15-strict-production-authority/README.md#m-M15-15)

失败与恢复　[stf-prepared-authorization](../maps/15-strict-production-authority/README.md#f-stf-prepared-authorization) · [stf-prepared-inspection-conflict](../maps/15-strict-production-authority/README.md#f-stf-prepared-inspection-conflict)

回到旅程　[J04-S05](../journeys/j04.md#J04-S05)

<a id="case-V08-P5"></a>

### V08-P5 · 评审后的payload变化在授权/inspection/create之前拒绝。

**拒绝验证** · 测试与所列观察相符 · 内存或注入端口

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 修改被评审payload的多个字段 |
| 执行动作 | 仅执行case中明确调用，不推断自动恢复 |
| 测试用例 | `test/StrictPreparedRecipeGateway.test.ts` · strict prepared Recipe Gateway path rejects an item changed after G1 review before journal authorization or write |

- 内存stored与vi.fn端口；无真实文件/SQLite/journal或进程崩溃。
- inspection的db/file hash为预设值；不证明现场字节完整性。

**断言摘录**

```ts
expect(inspectPreparedRecipe).not.toHaveBeenCalled();
```

相关功能　[M15-15](../maps/15-strict-production-authority/README.md#m-M15-15)

失败与恢复　[stf-prepared-item-mismatch](../maps/15-strict-production-authority/README.md#f-stf-prepared-item-mismatch)

回到旅程　[J04-S05](../journeys/j04.md#J04-S05)

<a id="case-V08-P6"></a>

### V08-P6 · G1→Admission→G2身份错配在端口访问之前拒绝。

**拒绝验证** · 测试与所列观察相符 · 内存或注入端口

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | Admission finalAdmittedFingerprint篡改 |
| 执行动作 | 仅执行case中明确调用，不推断自动恢复 |
| 测试用例 | `test/StrictPreparedRecipeGateway.test.ts` · strict prepared Recipe Gateway path rejects a mismatched G1 → Admission → G2 chain before recovery inspection or write |

- 内存stored与vi.fn端口；无真实文件/SQLite/journal或进程崩溃。
- inspection的db/file hash为预设值；不证明现场字节完整性。

**断言摘录**

```ts
expect(authorizePreparedRecipe).not.toHaveBeenCalled();
```

相关功能　[M15-15](../maps/15-strict-production-authority/README.md#m-M15-15)

失败与恢复　[stf-prepared-authority-mismatch](../maps/15-strict-production-authority/README.md#f-stf-prepared-authority-mismatch)

回到旅程　[J04-S05](../journeys/j04.md#J04-S05)

<a id="case-V08-P7"></a>

### V08-P7 · ID只绑定规定身份；cell/parents变化可保留ID但preparedHash改变。

**正常路径** · 测试与所列观察相符 · 内存或注入端口

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 所选case内明确注入；正常路径无注入 |
| 执行动作 | 仅执行case中明确调用，不推断自动恢复 |
| 测试用例 | `test/ProductionPersistenceContracts.test.ts` · production persistence contracts derives a deterministic prepared Recipe ID from journal-bound identity |

- 纯内存合同，不涉及真实journal或存储。
- 仅比较ID不能代替preparedHash和完整授权链检查。

**断言摘录**

```ts
expect(relocated.preparedHash).not.toBe(left.preparedHash);
```

相关功能　[M15-15](../maps/15-strict-production-authority/README.md#m-M15-15)

回到旅程　[J04-S05](../journeys/j04.md#J04-S05)

<a id="V09"></a>

## V09 · WAL checkpoint：真实reader阻挡、显式释放与同context重试

状态：passed · 已复核本机暂存的报告、用例、观察及来源。原始材料不随静态阅读器分发。

环境：{"node":"v26.13.1","platform":"darwin","arch":"arm64","vitest":"4.1.6"}

实际执行：2026-12-12T14:12:43.241Z；case数：3。

原始记录：`local-runs/2026-12-12/v09-2026-12-12T14-12-40-211Z/report.json`

- 已提交数据可仍在WAL；拒绝receipt不等于回滚事务。
- FULL可能部分推进；当前样本不提供断电或全系统并发封存保证。
- validator只核对身份/回执，磁盘hash由probe独立读回。

## 逐case业务结论与观察

<a id="case-V09-W1"></a>

### V09-W1 · 旧读事务阻挡主文件追赶，释放reader后checkpoint回执hash匹配当次主文件。

**恢复验证** · 测试与所列观察相符 · 真实文件或数据库

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 真实SQLite旧读事务 |
| 执行动作 | 持有reader的调用方ROLLBACK，再次checkpoint |
| 测试用例 | `test/ProductionPersistenceContracts.test.ts` · production persistence contracts refuses a checkpoint receipt while a reader prevents committed WAL pages from reaching the database file |

- 真实双连接，单进程，无其他新writer；不证明进程崩溃或停写封存。

**断言摘录**

```ts
expect(receipt.databaseHash).toBe(hashBytes(fs.readFileSync(handle.resolver.databasePath)));
```

相关功能　[M15-17](../maps/15-strict-production-authority/README.md#m-M15-17)

失败与恢复　[stf-wal-not-sealed](../maps/15-strict-production-authority/README.md#f-stf-wal-not-sealed)

回到旅程　[J04-S08](../journeys/j04.md#J04-S08)

<a id="case-V09-W2"></a>

### V09-W2 · 错配runtime/revision/context不能混用handle或checkpoint；同handle注册的新连接不等于错配。

**拒绝验证** · 测试与所列观察相符 · 真实文件或数据库

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 旧handle配新runtime；旧回执配新context |
| 执行动作 | 仅执行case中明确调用，不推断自动恢复 |
| 测试用例 | `test/ProductionPersistenceContracts.test.ts` · production persistence contracts rejects an old revision receipt and checkpoint under a new current context |

- validator重验身份和回执自洽，不重新读取当前磁盘。

**断言摘录**

```ts
.toThrow('PRIVATE_CORPUS_REVISION_RUNTIME_MISMATCH');
```

相关功能　[M15-17](../maps/15-strict-production-authority/README.md#m-M15-17)

失败与恢复　[stf-checkpoint-context](../maps/15-strict-production-authority/README.md#f-stf-checkpoint-context)

回到旅程　[J04-S08](../journeys/j04.md#J04-S08)

<a id="case-V09-W3"></a>

### V09-W3 · writer已提交2行而旧reader只见1行；释放后同context重试，回执hash等于真实主文件。

**恢复验证** · 测试与所列观察相符 · 真实文件或数据库

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 真实reader固定旧快照；fixture busy_timeout=1ms |
| 执行动作 | reader owner显式ROLLBACK后重试Core FULL checkpoint |
| 测试用例 | `alembic-core-architecture-atlas/probes/persistence-recovery.test.ts` · Atlas persistence recovery WAL reader blocking ends only after explicit release and checkpoint retry |

- FULL失败也可能部分推进，不承诺失败时主文件完全不变。
- checkpointAfterRetry是另一次PASSIVE观察，不是Core内部FULL原始返回。
- 没有调用宿主公开route或Serving发布。

| 观察字段 | 实际读回 | 预期或比较条件 |
| --- | --- | --- |
| `blocked.writerRows` | `2` | `2` |
| `blocked.readerRows` | `1` | `1` |
| `blocked.readerInTransaction` | `true` | `true` |
| `blocked.receiptIssued` | `false` | `false` |
| `recovered.writerRows` | `2` | `2` |
| `recovered.readerRows` | `2` | `2` |
| `recovered.readerInTransaction` | `false` | `false` |
| `recovered.validationPassed` | `true` | `true` |
| `hashMatchesDisk` | `true` | `true` |
| `sourceMainFileChanged` | `true` | `true` |
| `recovered.databaseHash` | `"sha256:fbc45f6d4380410bd587f68510eebf4fc2aeb2d0aa80f03a9f190fae03c140d4"` | `等于 recovered.actualDatabaseHash` |
| `recovered.databaseHash` | `"sha256:fbc45f6d4380410bd587f68510eebf4fc2aeb2d0aa80f03a9f190fae03c140d4"` | `不同于 staleHash` |
| `blocked.passiveCheckpoint.log` | `1` | `大于 blocked.passiveCheckpoint.checkpointed` |
| `recovered.checkpointAfterRetry.log` | `1` | `等于 recovered.checkpointAfterRetry.checkpointed` |

<details><summary>展开原始观察字段</summary>

```json
[
  {
    "fixture": "real-sqlite-two-connections",
    "expected": {
      "runId": "atlas-wal-run",
      "revisionId": "atlas-wal-revision",
      "analysisFixpointHash": "sha256:1111111111111111111111111111111111111111111111111111111111111111",
      "configReceiptHash": "sha256:cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc",
      "runtimeReceiptHash": "sha256:dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd"
    },
    "before": {
      "writerRows": 1,
      "databaseHash": "sha256:b2cf5fd217c5bcfa91bc8199a9bb9a2d7fcecf70fed3e8ca2e85762db8e5088c"
    },
    "staleHash": "sha256:b2cf5fd217c5bcfa91bc8199a9bb9a2d7fcecf70fed3e8ca2e85762db8e5088c",
    "blocked": {
      "writerRows": 2,
      "readerRows": 1,
      "readerInTransaction": true,
      "receiptIssued": false,
      "passiveCheckpoint": {
        "busy": 0,
        "log": 1,
        "checkpointed": 0
      },
      "databaseHash": "sha256:b2cf5fd217c5bcfa91bc8199a9bb9a2d7fcecf70fed3e8ca2e85762db8e5088c"
    },
    "recovered": {
      "writerRows": 2,
      "readerRows": 2,
      "readerInTransaction": false,
      "databaseHash": "sha256:fbc45f6d4380410bd587f68510eebf4fc2aeb2d0aa80f03a9f190fae03c140d4",
      "actualDatabaseHash": "sha256:fbc45f6d4380410bd587f68510eebf4fc2aeb2d0aa80f03a9f190fae03c140d4",
      "checkpointHash": "sha256:f5b126be4f235307db39c33ac31b89097e71022684929f4ce640bab66b7cf8e4",
      "initReceiptHash": "sha256:233376f72f0f82087555b14330b1a31513fdf269bd0b2140c0f236cd16a45c6b",
      "validationPassed": true,
      "checkpointAfterRetry": {
        "busy": 0,
        "log": 1,
        "checkpointed": 1
      }
    },
    "hashMatchesDisk": true,
    "sourceMainFileChanged": true,
    "scenario": "V09",
    "caseId": "V09-W3",
    "observationId": "checkpoint-state"
  }
]
```

</details>

**断言摘录**

```ts
expect(recovered.databaseHash).toBe(recovered.actualDatabaseHash);
```

相关功能　[M15-17](../maps/15-strict-production-authority/README.md#m-M15-17)

失败与恢复　[stf-wal-not-sealed](../maps/15-strict-production-authority/README.md#f-stf-wal-not-sealed)

回到旅程　[J04-S08](../journeys/j04.md#J04-S08)

<a id="V10"></a>

## V10 · 融合比较的范围、上限与读取异常

状态：passed · 已复核本机暂存的报告、用例、观察及来源。原始材料不随静态阅读器分发。

环境：{"node":"v26.13.1","platform":"darwin","arch":"arm64","vitest":"4.1.6"}

实际执行：2026-12-12T14:12:45.774Z；case数：4。

原始记录：`local-runs/2026-12-12/v10-2026-12-12T14-12-43-242Z/report.json`

- 只核对普通比较范围，不推断搜索或规则可见性。
- 严格路径在此只调用顾问，不证明传入集合已经过生产准入校验。
- 注入一次读取错误，候选有足够内容且不带会话记录。没有执行写入。
- 证明的是文件端口拒写与保留既有内容，未执行第二次数据库插入。

## 逐case业务结论与观察

<a id="case-V10-A"></a>

### V10-A · 普通比较能看见待审核、暂存、已发布和演化中条目。

**边界观察** · 测试与所列观察相符 · 真实文件或数据库

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 同类别各放入六种状态中的一条。 |
| 执行动作 | 用实际分析方法收集参与评分的身份。 |
| 测试用例 | `alembic-core-architecture-atlas/probes/decision-paths.test.ts` · Atlas corpus counts pending for ordinary comparison but excludes decaying |

- 只核对普通比较范围，不推断搜索或规则可见性。

| 观察字段 | 实际读回 | 预期或比较条件 |
| --- | --- | --- |
| `compared` | `["active","evolving","pending","staging"]` | `["active","evolving","pending","staging"]` |

<details><summary>展开原始观察字段</summary>

```json
[
  {
    "compared": [
      "active",
      "evolving",
      "pending",
      "staging"
    ],
    "scenario": "V10",
    "caseId": "V10-A",
    "observationId": "pool"
  }
]
```

</details>

**断言摘录**

```ts
expect(compared).toEqual(['active', 'evolving', 'pending', 'staging']);
```

相关功能　[M14-06](../maps/14-sustain-proposals/README.md#m-M14-06)

回到旅程　[J01-01](../journeys/j01.md#J01-01)

<a id="case-V10-B"></a>

### V10-B · 无分类时数据库返回 31 条，普通路径比较 30 条，完整集合比较 31 条且不再查询仓储。

**边界观察** · 测试与所列观察相符 · 真实文件或数据库

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 比较集比普通上限多一条。 |
| 执行动作 | 记录数据库读回数和两条路径各自的评分次数。 |
| 测试用例 | `alembic-core-architecture-atlas/probes/decision-paths.test.ts` · Atlas corpus bounds ordinary scoring after reading all rows and checks the full supplied corpus separately |

- 严格路径在此只调用顾问，不证明传入集合已经过生产准入校验。

| 观察字段 | 实际读回 | 预期或比较条件 |
| --- | --- | --- |
| `loaded` | `31` | `31` |
| `ordinary` | `30` | `30` |
| `strict` | `31` | `31` |
| `additionalReads` | `0` | `0` |

<details><summary>展开原始观察字段</summary>

```json
[
  {
    "loaded": 31,
    "ordinary": 30,
    "strict": 31,
    "additionalReads": 0,
    "scenario": "V10",
    "caseId": "V10-B",
    "observationId": "cap"
  }
]
```

</details>

**断言摘录**

```ts
expect({ loaded, ordinary, strict, additionalReads }).toEqual({
        loaded: 31,
        ordinary: 30,
        strict: 31,
        additionalReads: 0,
      });
```

相关功能　[M14-06](../maps/14-sustain-proposals/README.md#m-M14-06)

回到旅程　[J01-01](../journeys/j01.md#J01-01) · [J04-S03](../journeys/j04.md#J04-S03)

<a id="case-V10-C"></a>

### V10-C · 普通读取出错时仍可能建议新建，传入重复身份的完整集合则被拒绝。

**风险观察** · 测试与所列观察相符 · 真实存储与受控输入

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 一次分类读取失败，另向严格入口传入重复 ID。 |
| 执行动作 | 检查建议并断言完整集合校验失败。 |
| 测试用例 | `alembic-core-architecture-atlas/probes/decision-paths.test.ts` · Atlas corpus distinguishes failed ordinary lookup from invalid supplied corpus |

- 注入一次读取错误，候选有足够内容且不带会话记录。没有执行写入。

| 观察字段 | 实际读回 | 预期或比较条件 |
| --- | --- | --- |
| `ordinary` | `"create"` | `"create"` |
| `reads` | `1` | `1` |

<details><summary>展开原始观察字段</summary>

```json
[
  {
    "ordinary": "create",
    "reads": 1,
    "scenario": "V10",
    "caseId": "V10-C",
    "observationId": "degradation"
  }
]
```

</details>

**断言摘录**

```ts
expect(outcome.action).toBe('create');
```

相关功能　[M14-06](../maps/14-sustain-proposals/README.md#m-M14-06)

失败与恢复　[F14-POOL-READ](../maps/14-sustain-proposals/README.md#f-F14-POOL-READ)

回到旅程　[J01-01](../journeys/j01.md#J01-01)

<a id="case-V10-D"></a>

### V10-D · 同目录两条知识的触发词生成同一文件名时，第二个身份不能覆盖原文件。

**拒绝验证** · 测试与所列观察相符 · 真实文件或数据库

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 保持分类和触发词相同，更换条目 ID 与标题。 |
| 执行动作 | 直接调用文件写入器，比较前后文件字节与第二个条目的来源路径。 |
| 测试用例 | `alembic-core-architecture-atlas/probes/decision-paths.test.ts` · Atlas corpus rejects a second owner of the same markdown slug |

- 证明的是文件端口拒写与保留既有内容，未执行第二次数据库插入。

| 观察字段 | 实际读回 | 预期或比较条件 |
| --- | --- | --- |
| `refused` | `true` | `true` |
| `unchanged` | `true` | `true` |
| `sourceRestored` | `true` | `true` |

<details><summary>展开原始观察字段</summary>

```json
[
  {
    "refused": true,
    "unchanged": true,
    "sourceRestored": true,
    "scenario": "V10",
    "caseId": "V10-D",
    "observationId": "slug"
  }
]
```

</details>

**断言摘录**

```ts
expect(observed).toEqual({ refused: true, unchanged: true, sourceRestored: true });
```

相关功能　[M10-03](../maps/10-knowledge-authoring-persistence/README.md#m-M10-03)

失败与恢复　[F10-FILE-COLLISION](../maps/10-knowledge-authoring-persistence/README.md#f-F10-FILE-COLLISION)

回到旅程　[J01-03](../journeys/j01.md#J01-03)

<a id="V11"></a>

## V11 · 维护扫描的预算、时间和部分写入

状态：passed · 已复核本机暂存的报告、用例、观察及来源。原始材料不随静态阅读器分发。

环境：{"node":"v26.13.1","platform":"darwin","arch":"arm64","vitest":"4.1.6"}

实际执行：2026-12-12T14:12:47.896Z；case数：4。

原始记录：`local-runs/2026-12-12/v11-2026-12-12T14-12-45-775Z/report.json`

- 本例只涉及定期扫描，不包含信号或人工执行。
- 使用 guard 分类，不触发普通知识的检索就绪检查。
- 观测的是文件拒绝、状态恢复成功的普通更新，不能套用到合并或数据库已经写入的情况。
- 本例使用没有状态专属时钟的更新时间回退路径，未模拟同时写入。

## 逐case业务结论与观察

<a id="case-V11-A"></a>

### V11-A · 未到观察期的提案也会耗用扫描额度，额度扩大后才处理旧待定提案。

**边界观察** · 测试与所列观察相符 · 真实文件或数据库

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 一条刚进入观察期的提案与一条 15 天前的待定提案。 |
| 执行动作 | 在同一时刻先给 1 个名额，再给 2 个。 |
| 测试用例 | `alembic-core-architecture-atlas/probes/decision-paths.test.ts` · Atlas maintenance charges an unripe observing row against the pending expiry budget |

- 本例只涉及定期扫描，不包含信号或人工执行。

| 观察字段 | 实际读回 | 预期或比较条件 |
| --- | --- | --- |
| `skipped` | `1` | `1` |
| `firstExpired` | `0` | `0` |
| `afterOne` | `"pending"` | `"pending"` |
| `secondExpired` | `1` | `1` |
| `afterTwo` | `"expired"` | `"expired"` |

<details><summary>展开原始观察字段</summary>

```json
[
  {
    "skipped": 1,
    "firstExpired": 0,
    "afterOne": "pending",
    "secondExpired": 1,
    "afterTwo": "expired",
    "scenario": "V11",
    "caseId": "V11-A",
    "observationId": "budget"
  }
]
```

</details>

**断言摘录**

```ts
expect(observed).toEqual({
        skipped: 1,
        firstExpired: 0,
        afterOne: 'pending',
        secondExpired: 1,
        afterTwo: 'expired',
      });
```

相关功能　[M14-07](../maps/14-sustain-proposals/README.md#m-M14-07)

失败与恢复　[F14-PROPOSAL-BUDGET](../maps/14-sustain-proposals/README.md#f-F14-PROPOSAL-BUDGET)

<a id="case-V11-B"></a>

### V11-B · 状态已写为 active 后，发布信息写入遭拒。下一次暂存扫描不再选中该条目。

**风险观察** · 测试与所列观察相符 · 真实存储与受控输入

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 只让带发布人的文件写入返回 null。 |
| 执行动作 | 读回数据库和事件，恢复写入端口后再次扫描。 |
| 测试用例 | `alembic-core-architecture-atlas/probes/decision-paths.test.ts` · Atlas maintenance keeps active after a rejected metadata write and the next staging pass cannot repair it |

- 使用 guard 分类，不触发普通知识的检索就绪检查。

| 观察字段 | 实际读回 | 预期或比较条件 |
| --- | --- | --- |
| `refused` | `1` | `1` |
| `state` | `"active"` | `"active"` |
| `publisher` | `null` | `null` |
| `events` | `1` | `1` |
| `nextPromoted` | `0` | `0` |
| `nextWaiting` | `0` | `0` |

<details><summary>展开原始观察字段</summary>

```json
[
  {
    "refused": 1,
    "state": "active",
    "publisher": null,
    "events": 1,
    "nextPromoted": 0,
    "nextWaiting": 0,
    "scenario": "V11",
    "caseId": "V11-B",
    "observationId": "metadata"
  }
]
```

</details>

**断言摘录**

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

相关功能　[M14-03](../maps/14-sustain-proposals/README.md#m-M14-03)

失败与恢复　[L3-PUBLISH-METADATA](../maps/14-sustain-proposals/README.md#f-L3-PUBLISH-METADATA)

回到旅程　[J01-06](../journeys/j01.md#J01-06)

<a id="case-V11-C"></a>

### V11-C · 普通提案的正文写入被拒绝后仍显示已执行，文件和数据库都保留旧条款。

**风险观察** · 测试与所列观察相符 · 真实存储与受控输入

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 注入一次新条款持久化失败。 |
| 执行动作 | 人工执行普通更新，核对拒写次数、提案状态、条目状态与文件内容。 |
| 测试用例 | `alembic-core-architecture-atlas/probes/decision-paths.test.ts` · Atlas maintenance records executed for a failed ordinary content write while the old clause survives |

- 观测的是文件拒绝、状态恢复成功的普通更新，不能套用到合并或数据库已经写入的情况。

| 观察字段 | 实际读回 | 预期或比较条件 |
| --- | --- | --- |
| `refused` | `1` | `1` |
| `executed` | `1` | `1` |
| `decision` | `"executed"` | `"executed"` |
| `actualState` | `"active"` | `"active"` |
| `dbKeptOld` | `true` | `true` |
| `fileKeptOld` | `true` | `true` |

<details><summary>展开原始观察字段</summary>

```json
[
  {
    "refused": 1,
    "executed": 1,
    "decision": "executed",
    "actualState": "active",
    "dbKeptOld": true,
    "fileKeptOld": true,
    "scenario": "V11",
    "caseId": "V11-C",
    "observationId": "patch"
  }
]
```

</details>

**断言摘录**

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

相关功能　[M14-05](../maps/14-sustain-proposals/README.md#m-M14-05)

失败与恢复　[F14-PATCH-REFUSED](../maps/14-sustain-proposals/README.md#f-F14-PATCH-REFUSED)

<a id="case-V11-D"></a>

### V11-D · 恰好 7 天时演化中的条目未超时，但占用了名额。再过 1 毫秒并扩大预算后，两种状态都发生迁移。

**边界观察** · 测试与所列观察相符 · 真实文件或数据库

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 同时存在更老的待审核条目。 |
| 执行动作 | 控制更新时间和扫描名额，核对实际迁移顺序。 |
| 测试用例 | `alembic-core-architecture-atlas/probes/decision-paths.test.ts` · Atlas maintenance counts scanned evolving rows before pending and uses a strict age comparison |

- 本例使用没有状态专属时钟的更新时间回退路径，未模拟同时写入。

| 观察字段 | 实际读回 | 预期或比较条件 |
| --- | --- | --- |
| `checked` | `1` | `1` |
| `changedAtSevenDays` | `0` | `0` |
| `before` | `"pending"` | `"pending"` |
| `after` | `["evolving","pending"]` | `["evolving","pending"]` |

<details><summary>展开原始观察字段</summary>

```json
[
  {
    "checked": 1,
    "changedAtSevenDays": 0,
    "before": "pending",
    "after": [
      "evolving",
      "pending"
    ],
    "scenario": "V11",
    "caseId": "V11-D",
    "observationId": "age"
  }
]
```

</details>

**断言摘录**

```ts
expect(observed).toEqual({
        checked: 1,
        changedAtSevenDays: 0,
        before: 'pending',
        after: ['evolving', 'pending'],
      });
```

相关功能　[M14-04](../maps/14-sustain-proposals/README.md#m-M14-04)

失败与恢复　[L3-CAP](../maps/14-sustain-proposals/README.md#f-L3-CAP)

<a id="V12"></a>

## V12 · 读回、重新排名与规则可见性

状态：passed · 已复核本机暂存的报告、用例、观察及来源。原始材料不随静态阅读器分发。

环境：{"node":"v26.13.1","platform":"darwin","arch":"arm64","vitest":"4.1.6"}

实际执行：2026-12-12T14:12:49.832Z；case数：3。

原始记录：`local-runs/2026-12-12/v12-2026-12-12T14-12-47-897Z/report.json`

- 只验证投影器，无实际嵌入服务或外部检索器。
- 窗口为单次请求上限，未使用真实向量服务。
- 只验证数据库规则加载与级别，不代表这些规则都能在任意源码上命中。

## 逐case业务结论与观察

<a id="case-V12-A"></a>

### V12-A · 去掉孤立和弃用命中后重排名次。同分时按条目 ID 排序。

**边界观察** · 测试与所列观察相符 · 内存或注入端口

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 重复向量、孤立记录、已弃用记录和相反的两路顺序。 |
| 执行动作 | 分别读取两路名次并核对融合分数。 |
| 测试用例 | `alembic-core-architecture-atlas/probes/decision-paths.test.ts` · Atlas reading reassigns ranks after duplicate regions, missing rows and deprecated entries |

- 只验证投影器，无实际嵌入服务或外部检索器。

| 观察字段 | 实际读回 | 预期或比较条件 |
| --- | --- | --- |
| `order` | `["a","b"]` | `["a","b"]` |
| `ranks` | `[[1,2],[2,1]]` | `[[1,2],[2,1]]` |
| `orphan` | `1` | `1` |
| `retired` | `1` | `1` |
| `aggregated` | `1` | `1` |

<details><summary>展开原始观察字段</summary>

```json
[
  {
    "order": [
      "a",
      "b"
    ],
    "ranks": [
      [
        1,
        2
      ],
      [
        2,
        1
      ]
    ],
    "orphan": 1,
    "retired": 1,
    "aggregated": 1,
    "scenario": "V12",
    "caseId": "V12-A",
    "observationId": "ranks"
  }
]
```

</details>

**断言摘录**

```ts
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
```

相关功能　[M11-02](../maps/11-retrieval-recipe-context/README.md#m-M11-02)

回到旅程　[J01-08](../journeys/j01.md#J01-08)

<a id="case-V12-B"></a>

### V12-B · 查询窗口为 4、8、10。没有当前记录可供返回，最后一轮报告 10 个孤立 ID。

**边界观察** · 测试与所列观察相符 · 内存或注入端口

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 稀疏端口每轮取满，当前记录为空。 |
| 执行动作 | 查询 1 条，上限 10，检查最后一次诊断。 |
| 测试用例 | `alembic-core-architecture-atlas/probes/decision-paths.test.ts` · Atlas reading stops on the raw candidate budget even if no live item survives |

- 窗口为单次请求上限，未使用真实向量服务。

| 观察字段 | 实际读回 | 预期或比较条件 |
| --- | --- | --- |
| `windows` | `[4,8,10]` | `[4,8,10]` |
| `returned` | `0` | `0` |
| `orphans` | `10` | `10` |
| `limit` | `true` | `true` |
| `rounds` | `2` | `2` |

<details><summary>展开原始观察字段</summary>

```json
[
  {
    "windows": [
      4,
      8,
      10
    ],
    "returned": 0,
    "orphans": 10,
    "limit": true,
    "rounds": 2,
    "scenario": "V12",
    "caseId": "V12-B",
    "observationId": "windows"
  }
]
```

</details>

**断言摘录**

```ts
expect(observed).toEqual({
      windows: [4, 8, 10],
      returned: 0,
      orphans: 10,
      limit: true,
      rounds: 2,
    });
```

相关功能　[M11-03](../maps/11-retrieval-recipe-context/README.md#m-M11-03)

失败与恢复　[Q3-BUDGET](../maps/11-retrieval-recipe-context/README.md#f-Q3-BUDGET)

回到旅程　[J01-08](../journeys/j01.md#J01-08)

<a id="case-V12-C"></a>

### V12-C · 两种读取方式都把衰退中的 error 降为 warning。显式标为 pattern 的边界约束只由注入的仓储选中。

**边界观察** · 测试与所列观察相符 · 真实文件或数据库

| 核对项 | 本次验证范围 |
| --- | --- |
| 前提或故障 | 同库放入六态规则和一条边界约束。 |
| 执行动作 | 使用两个独立 Guard 引擎，比较数据库规则 ID 和严重级别。 |
| 测试用例 | `alembic-core-architecture-atlas/probes/decision-paths.test.ts` · Atlas reading distinguishes repository and raw rule selection on the same database |

- 只验证数据库规则加载与级别，不代表这些规则都能在任意源码上命中。

| 观察字段 | 实际读回 | 预期或比较条件 |
| --- | --- | --- |
| `injected` | `["atlas-active:error","atlas-boundary:error","atlas-decaying:warning","atlas-evolving:error","atlas-staging:error"]` | `["atlas-active:error","atlas-boundary:error","atlas-decaying:warning","atlas-evolving:error","atlas-staging:error"]` |
| `raw` | `["atlas-active:error","atlas-decaying:warning","atlas-evolving:error","atlas-staging:error"]` | `["atlas-active:error","atlas-decaying:warning","atlas-evolving:error","atlas-staging:error"]` |

<details><summary>展开原始观察字段</summary>

```json
[
  {
    "injected": [
      "atlas-active:error",
      "atlas-boundary:error",
      "atlas-decaying:warning",
      "atlas-evolving:error",
      "atlas-staging:error"
    ],
    "raw": [
      "atlas-active:error",
      "atlas-decaying:warning",
      "atlas-evolving:error",
      "atlas-staging:error"
    ],
    "scenario": "V12",
    "caseId": "V12-C",
    "observationId": "guard"
  }
]
```

</details>

**断言摘录**

```ts
expect(injected).toEqual([...raw, 'atlas-boundary:error'].sort());
```

相关功能　[M13-01](../maps/13-guard-feedback/README.md#m-M13-01)
