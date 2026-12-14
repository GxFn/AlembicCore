import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { expect } from 'vitest';
import type {
  SemanticDispositionReviewDurableAttestationV3,
  SemanticDispositionReviewDurableAttestationV4,
  SemanticDispositionReviewDurableAttestationV5,
  SemanticDispositionReviewRequestV1,
  SemanticDispositionReviewTrustPolicyV3,
} from '../../src/production.js';

type Fixture = { expectedTrustPolicy: SemanticDispositionReviewTrustPolicyV3 } & (
  | { attestation: SemanticDispositionReviewDurableAttestationV3 }
  | {
      attestation:
        | SemanticDispositionReviewDurableAttestationV4
        | SemanticDispositionReviewDurableAttestationV5;
      expectedSemanticRequest: SemanticDispositionReviewRequestV1;
    }
);

// 仅跨进程用例包含第二次 Vitest 冷启动。子进程先到期，给父用例保留生成凭据、
// 检查结果和清理临时文件的时间，不放宽其他测试的默认超时。
const childTimeout = 90_000;
export const freshAttestationTimeout = childTimeout + 30_000;
const run = promisify(execFile);

export async function verifyInFreshProcess(fixture: Fixture) {
  const root = mkdtempSync(path.join(tmpdir(), 'alembic-review-attestation-'));
  const fixturePath = path.join(root, 'attestation.json');
  const reportPath = path.join(root, 'verification.json');
  try {
    writeFileSync(fixturePath, JSON.stringify(fixture), 'utf8');
    // 每份凭据启动独立 Node 进程，验证方不能复用生产方的模块状态。
    // 该进程只跑一个文件，用单个线程执行，避免再派生一层 Node 进程。
    await run(
      process.execPath,
      [
        path.resolve('node_modules/vitest/vitest.mjs'),
        'run',
        'test/DurableSemanticDispositionFreshProcess.test.ts',
        '--pool=threads',
        '--maxWorkers=1',
        '--reporter=default',
        '--reporter=json',
        `--outputFile.json=${reportPath}`,
      ],
      {
        env: { ...process.env, ALEMBIC_DURABLE_ATTESTATION_FIXTURE: fixturePath },
        timeout: childTimeout,
      }
    );
    // 没有夹具时子套件会跳过且退出码仍为零，必须确认实际执行并通过了唯一用例。
    const report: unknown = JSON.parse(readFileSync(reportPath, 'utf8'));
    expect(report).toMatchObject({ success: true, numTotalTests: 1, numPassedTests: 1 });
  } finally {
    rmSync(root, { force: true, recursive: true });
  }
}
