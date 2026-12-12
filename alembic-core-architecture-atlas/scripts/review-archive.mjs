// 只在旧工作区完全缺席时读取已提交的 0.3 派生快照。原件的 SHA 校验与
// provenance 独立保留。部分恢复、损坏或出现新追加记录必须走原件复验。
import { execFileSync } from 'node:child_process';
import { lstatSync } from 'node:fs';
import { resolve } from 'node:path';
const revision = '637e77b99e39da83b086347b42ab204568fe11fa';
export function verifyArchive(summary, originSha256, index) {
  if (
    summary.originSha256 !== originSha256 ||
    JSON.stringify(summary.recordHistory) !== JSON.stringify(index)
  )
    throw Error('archive-identity-mismatch');
}
export function historicalSnapshot(core, ledger, pins, index, originSha256) {
  // 不读取当前待生成的 inventory，防止手改派生状态自证。权限故障不能降级为原件缺失。
  if (
    [...pins, ...index].some(({ path }) =>
      lstatSync(resolve(ledger, path), { throwIfNoEntry: false }),
    )
  )
    return null;
  const load = (name) =>
    JSON.parse(
      execFileSync(
        'git',
        ['show', revision + ':alembic-core-architecture-atlas/data/' + name + '.json'],
        { cwd: core, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 },
      ),
    );
  const summary = load('review-summary');
  verifyArchive(summary, originSha256, index);
  if (JSON.stringify(load('provenance-inputs')) !== JSON.stringify(pins))
    throw Error('archive-provenance-identity');
  console.warn(
    'original-unavailable: 仅展示 637e77b 的历史阅读摘要，原件未核验。独立检查见 check:provenance。',
  );
  return { files: load('source-inventory').files, appended: summary.appendedReviews };
}
export function archivedReview(prior, hash) {
  if (prior?.sha256 === hash)
    return {
      readLevel: prior.readLevel,
      reviewStatus: 'historical-only',
      responsibility: prior.responsibility,
      flow: prior.flow,
    };
  return {
    readLevel: 'none',
    reviewStatus: prior ? 'source-changed' : 'unreviewed',
    responsibility: '没有适用于当前字节的逐文件记录',
    flow: '专题内的局部核对另列',
  };
}
