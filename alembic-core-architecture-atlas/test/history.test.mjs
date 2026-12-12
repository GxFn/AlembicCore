import { test } from 'node:test';
import assert from 'node:assert/strict';
import { archivedReview, verifyArchive } from '../scripts/review-archive.mjs';
const sample = {
  path: 'src/demo.ts',
  sha256: 'a',
  readLevel: 'full',
  reviewStatus: 'reviewed',
  reviewRecordId: 'archive',
  responsibility: '原职责',
  flow: '原路径',
};
test('旧台账缺失时不赋予任何当前阅读状态，不移植不同字节的职责或旧记录编号', () => {
  const old = archivedReview(sample, 'a');
  assert.equal(old.reviewStatus, 'historical-only');
  assert.equal(old.reviewRecordId, undefined);
  assert.equal(archivedReview(sample, 'b').readLevel, 'none');
  assert.equal(archivedReview(sample, 'b').reviewStatus, 'source-changed');
  assert.equal(archivedReview(undefined, 'x').reviewStatus, 'unreviewed');
});
test('历史快照不能吞掉新记录、改写原件身份或覆盖部分恢复的原件', () => {
  const snapshot = { originSha256: 'abc', recordHistory: [{ id: 'one' }] };
  assert.throws(() => verifyArchive(snapshot, 'def', [{ id: 'one' }]), /identity/);
  assert.throws(() => verifyArchive(snapshot, 'abc', []), /identity/);
  assert.throws(() => verifyArchive(snapshot, 'abc', [{ id: 'one' }, { id: 'extra' }]), /identity/);
  assert.doesNotThrow(() => verifyArchive(snapshot, 'abc', [{ id: 'one' }]));
});
