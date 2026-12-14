import { describe, expect, it } from 'vitest';
// @ts-expect-error 与其它本地门禁相同，直接验证实际运行的 ESM 脚本。
import { selectTests } from '../scripts/test-focus.mjs';

const files = new Map([
  ['src/domain/value.ts', ''],
  ['src/domain/index.ts', "export * as V from './value.js';"],
  ['src/service/use.ts', "import type { V } from '../domain/index.js'; import './cycle.js';"],
  ['src/service/cycle.ts', "import './use.js';"],
  ['test/use.test.ts', "await import('../src/service/use.js');"],
  ['test/other.test.ts', ''],
  ['test/child.test.ts', ''],
  ['test/support/runner.ts', "run('test/child.test.ts');"],
  ['test/parent.test.ts', "import './support/runner.js';"],
  ['src/domain/uncovered.ts', ''],
  ['src/index.ts', "export * from './domain/index.js';"],
  ['src/infrastructure/database/migrations/new.ts', ''],
  ['test/setup.ts', ''],
]);

describe('test:focus', () => {
  it('无改动也检查四道包边界，跨循环引用、纯类型和再导出查找测试且不重复', () => {
    const baseline = [
      'CoreCodexBoundary',
      'CoreDeliveryBoundary',
      'CorePackage',
      'CoreToolSystemBoundary',
    ].map((name) => `test/${name}.test.ts`);
    expect(selectTests([], files)).toEqual({ full: false, tests: baseline });
    const changes = ['src/domain/value.ts', 'test/use.test.ts', 'test/other.test.ts'];
    expect(selectTests(['src/domain/value.ts'], files).tests).toEqual([
      ...baseline,
      'test/use.test.ts',
    ]);
    expect(selectTests(changes, files).tests).toEqual([
      ...baseline,
      'test/other.test.ts',
      'test/use.test.ts',
    ]);
  });

  it('单改子进程夹具也要运行真正提供凭据的父测试', () => {
    expect(selectTests(['test/child.test.ts'], files).tests).toContain('test/parent.test.ts');
  });

  it('混合改动中任何一个无法限界的输入都会切回全量', () => {
    for (const file of [
      'src/domain/uncovered.ts',
      'src/domain/deleted.ts',
      'src/index.ts',
      'src/infrastructure/database/migrations/new.ts',
      'test/setup.ts',
      'package.json',
      'vitest.config.ts',
    ]) {
      expect(selectTests(['test/use.test.ts', file], files), file).toMatchObject({
        full: true,
        reason: expect.stringContaining(file),
      });
    }
  });
});
