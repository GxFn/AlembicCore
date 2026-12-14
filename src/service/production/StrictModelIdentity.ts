import { hashCanonicalJson } from '../../shared/canonicalJson.js';

/**
 * 授权方用同一受控模型目录签发两条路由。artifactHash 是跨部署的模型指纹；
 * modelId 可为请求别名，modelVersion 必须是服务端实际返回的固定模型标识。
 * 角色、评审方法、调用 ID、部署位置均不能用来证明底层模型不同。
 */
export interface StrictModelRouteV1 {
  readonly providerId: string;
  readonly modelId: string;
  readonly canonicalModelId: string;
  readonly modelVersion: string;
  readonly artifactHash: string;
  readonly deploymentHash: string;
}

export interface StrictModelInvocationV1 {
  readonly schemaVersion: 1;
  readonly role: 'producer' | 'reviewer';
  readonly runId: string;
  readonly invocationId: string;
  readonly route: StrictModelRouteV1;
  readonly servedModelId: string;
  readonly promptHash: string;
  readonly outputHash: string;
  readonly loadReceiptHash: string;
  readonly invocationHash: string;
}

export interface StrictModelIndependenceV1 {
  readonly schemaVersion: 1;
  readonly policy: 'different-models-v1';
  readonly producer: StrictModelInvocationV1;
  readonly reviewer: StrictModelInvocationV1;
  readonly admissionId: string;
  readonly verdict: 'different';
  readonly evidenceHash: string;
}

const SHA256 = /^sha256:[a-f0-9]{64}$/u;

function identifier(value: unknown): string {
  if (typeof value !== 'string' || !value.trim() || value !== value.trim() || /\s/u.test(value)) {
    throw new Error('STRICT_MODEL_IDENTITY_UNKNOWN');
  }
  return value;
}

function digest(value: unknown): string {
  if (typeof value !== 'string' || !SHA256.test(value)) {
    throw new Error('STRICT_MODEL_IDENTITY_UNKNOWN');
  }
  return value;
}

export function canonicalModelProviderV1(value: string): string {
  const provider = identifier(value).toLowerCase();
  switch (provider) {
    case 'google-gemini':
    case 'googlegemini':
    case 'gemini':
      return 'google';
    case 'anthropic':
      return 'claude';
    case 'open-ai':
      return 'openai';
    case 'deep-seek':
      return 'deepseek';
    default:
      return provider;
  }
}

/** 只保留端点摘要，绝不将密钥或原始连接串写入回执。 */
export function modelDeploymentHashV1(providerId: string, endpoint: string): string {
  const url = new URL(endpoint);
  if (
    !['https:', 'http:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error('STRICT_MODEL_ENDPOINT_INVALID');
  }
  return hashCanonicalJson({
    providerId: canonicalModelProviderV1(providerId),
    endpoint: url.href.replace(/\/+$/u, ''),
  });
}

export function normalizeStrictModelRouteV1(route: StrictModelRouteV1): StrictModelRouteV1 {
  const modelVersion = identifier(route?.modelVersion);
  const canonicalModelId = identifier(route.canonicalModelId);
  if (
    [modelVersion, canonicalModelId].some((value) =>
      /(?:^|[/:_.-])(?:auto|latest|unknown|default|unavailable)$/iu.test(value)
    )
  ) {
    throw new Error('STRICT_MODEL_VERSION_UNPINNED');
  }
  return Object.freeze({
    providerId: canonicalModelProviderV1(route.providerId),
    modelId: identifier(route.modelId),
    canonicalModelId,
    modelVersion,
    artifactHash: digest(route.artifactHash),
    deploymentHash: digest(route.deploymentHash),
  });
}

/** 缺证与矛盾都不能升级为独立。模型名中的斜线是数据，不拆解旧身份字符串。 */
export function compareStrictModelsV1(
  producer: StrictModelRouteV1 | undefined,
  reviewer: StrictModelRouteV1 | undefined
): 'same' | 'different' | 'unknown' {
  if (!producer || !reviewer) {
    return 'unknown';
  }
  try {
    const left = normalizeStrictModelRouteV1(producer);
    const right = normalizeStrictModelRouteV1(reviewer);
    if (left.artifactHash === right.artifactHash) {
      return 'same';
    }
    // 两条授权宣称的指纹不一致，但存在同一解析目标或同一请求入口，视为目录冲突。
    const ids = (route: StrictModelRouteV1) =>
      [route.canonicalModelId, route.modelVersion, route.modelId].map((id) => id.toLowerCase());
    const aliases = new Set(ids(left));
    return ids(right).some((id) => aliases.has(id)) ? 'unknown' : 'different';
  } catch (err: unknown) {
    if (err instanceof Error && err.message.startsWith('STRICT_MODEL_')) {
      return 'unknown';
    }
    throw err;
  }
}

export function createStrictModelInvocationV1(
  input: Omit<StrictModelInvocationV1, 'schemaVersion' | 'loadReceiptHash' | 'invocationHash'>
): StrictModelInvocationV1 {
  const route = normalizeStrictModelRouteV1(input.route);
  if (
    (input.role !== 'producer' && input.role !== 'reviewer') ||
    input.servedModelId !== route.modelVersion
  ) {
    throw new Error('STRICT_MODEL_SERVED_MISMATCH');
  }
  const semantic = {
    schemaVersion: 1 as const,
    role: input.role,
    runId: identifier(input.runId),
    invocationId: identifier(input.invocationId),
    route,
    servedModelId: input.servedModelId,
    promptHash: digest(input.promptHash),
    outputHash: digest(input.outputHash),
    loadReceiptHash: hashCanonicalJson(route),
  };
  return Object.freeze({ ...semantic, invocationHash: hashCanonicalJson(semantic) });
}

export function assertStrictModelInvocationV1(invocation: StrictModelInvocationV1): void {
  if (
    !invocation ||
    hashCanonicalJson(createStrictModelInvocationV1(invocation)) !== hashCanonicalJson(invocation)
  ) {
    throw new Error('STRICT_MODEL_INVOCATION_INVALID');
  }
}

export function createStrictModelIndependenceV1(
  input: Pick<StrictModelIndependenceV1, 'producer' | 'reviewer' | 'admissionId'>
): StrictModelIndependenceV1 {
  const { producer, reviewer } = input;
  assertStrictModelInvocationV1(producer);
  assertStrictModelInvocationV1(reviewer);
  if (
    producer.role !== 'producer' ||
    reviewer.role !== 'reviewer' ||
    producer.runId !== reviewer.runId ||
    producer.invocationId === reviewer.invocationId ||
    compareStrictModelsV1(producer.route, reviewer.route) !== 'different'
  ) {
    throw new Error('STRICT_G2_REVIEWER_NOT_INDEPENDENT');
  }
  const semantic = {
    schemaVersion: 1 as const,
    policy: 'different-models-v1' as const,
    verdict: 'different' as const,
    admissionId: identifier(input.admissionId),
    producer: createStrictModelInvocationV1(producer),
    reviewer: createStrictModelInvocationV1(reviewer),
  };
  return Object.freeze({ ...semantic, evidenceHash: hashCanonicalJson(semantic) });
}

export function assertStrictModelIndependenceV1(proof: StrictModelIndependenceV1): void {
  if (
    !proof ||
    hashCanonicalJson(createStrictModelIndependenceV1(proof)) !== hashCanonicalJson(proof)
  ) {
    throw new Error('STRICT_MODEL_INDEPENDENCE_INVALID');
  }
}
