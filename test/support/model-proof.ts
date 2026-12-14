import {
  createStrictModelIndependenceV1,
  createStrictModelInvocationV1,
  STRICT_G2_INDEPENDENT_RULE_V3,
  type StrictAdmissionReceiptV1,
  type StrictModelRouteV1,
  strictG2ActorFromInvocationV1,
} from '../../src/production.js';

export function route(model: string): StrictModelRouteV1 {
  return {
    providerId: 'fixture',
    modelId: model,
    canonicalModelId: model,
    modelVersion: `${model}-2026`,
    artifactHash: `sha256:${(model === 'writer' ? '1' : '2').repeat(64)}`,
    deploymentHash: `sha256:${'3'.repeat(64)}`,
  };
}
export function modelProof(admission: StrictAdmissionReceiptV1) {
  const call = (role: 'producer' | 'reviewer') => {
    const binding = route(role === 'producer' ? 'writer' : 'critic');
    return createStrictModelInvocationV1({
      role,
      route: binding,
      runId: admission.runId,
      invocationId: `${role}-call`,
      servedModelId: binding.modelVersion,
      promptHash: `sha256:${'4'.repeat(64)}`,
      outputHash: `sha256:${'5'.repeat(64)}`,
    });
  };
  const producer = call('producer');
  const reviewer = call('reviewer');
  return {
    ruleVersion: STRICT_G2_INDEPENDENT_RULE_V3,
    producer: strictG2ActorFromInvocationV1(producer, 'expression'),
    reviewer: strictG2ActorFromInvocationV1(reviewer, 'value-review'),
    independentReview: {
      schemaVersion: 1,
      duplicateDecision: 'no-match',
      decisionHash: 'a'.repeat(64),
      verdict: 'pass',
      modelEvidence: createStrictModelIndependenceV1({
        producer,
        reviewer,
        admissionId: admission.admissionId,
      }),
    },
  } as const;
}
