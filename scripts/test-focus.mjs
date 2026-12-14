// 仅供本地迭代。完整门禁仍由 npm run check 执行，不能用选测结果代替。
import { execFileSync, spawnSync } from 'node:child_process';
import { globSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const boundaries = [
  'test/CoreDeliveryBoundary.test.ts',
  'test/CoreToolSystemBoundary.test.ts',
  'test/CoreCodexBoundary.test.ts',
  'test/CorePackage.test.ts',
];

function changedFiles() {
  const git = (...args) =>
    execFileSync('git', args, { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);
  // 以 HEAD 为基准同时看暂存区和工作树。重命名拆成删除和新增，旧路径不能漏掉。
  return [
    ...git('diff', '--name-only', '--no-renames', '-z', 'HEAD', '--'),
    ...git('ls-files', '--others', '--exclude-standard', '-z'),
  ];
}

// 本仓 ESM 路径以 .js 结尾。按路径字面量保守收集，涵盖纯类型、再导出、
// import()、AST 语言注册表、按文件读取的合同及由父测试启动的 test/... 子套件。
// 注释/夹具里的同名路径可能多选。目录枚举、配置与非字面量依赖另行处理。
function consumersOf(files) {
  const consumers = new Map();
  for (const [file, source] of files) {
    for (const [, specifier] of source.matchAll(
      /['"`]((?:\.{1,2}\/|test\/)[^'"`\r\n]+?\.[jt]s)['"`]/g
    )) {
      const base = specifier.startsWith('test/') ? '.' : path.posix.dirname(file);
      const target = path.posix.join(base, specifier.replace(/\.js$/, '.ts'));
      if (!files.has(target)) {
        continue;
      }
      if (!consumers.has(target)) {
        consumers.set(target, new Set());
      }
      consumers.get(target).add(file);
    }
  }
  return consumers;
}

export function selectTests(changes, files) {
  const selected = new Set(boundaries);
  const consumers = consumersOf(files);
  for (const file of new Set(changes)) {
    if (/^(?:README(?:\.zh-CN)?\.md|docs\/.*\.md)$/.test(file)) {
      continue;
    }
    // 顶层包入口、环境设置、按目录加载的数据库迁移等无法仅靠引用关系限界。
    if (
      !files.has(file) ||
      file === 'test/setup.ts' ||
      /^src\/[^/]+$/.test(file) ||
      file.endsWith('.d.ts') ||
      file.startsWith('src/infrastructure/database/migrations/')
    ) {
      return { full: true, reason: `全局输入、删除或未识别路径 ${file}` };
    }
    // 分别检查每个起点，避免一个命中的改动掩盖另一个没有测试的改动。
    const reachable = new Set([file]);
    for (const current of reachable) {
      for (const parent of consumers.get(current) ?? []) {
        reachable.add(parent);
      }
    }
    const tests = [...reachable].filter(
      (name) => name.startsWith('test/') && name.endsWith('.test.ts')
    );
    if (!tests.length) {
      return { full: true, reason: `找不到引用测试 ${file}` };
    }
    for (const test of tests) {
      selected.add(test);
    }
  }
  return { full: false, tests: [...selected].sort() };
}

function main(args) {
  const unknown = args.find((arg) => arg.startsWith('-') && arg !== '--list');
  if (unknown) {
    throw new Error(`不支持的选项 ${unknown}，用法为 npm run test:focus -- [--list] [文件 ...]`);
  }
  const list = args.includes('--list');
  const paths = args.filter((arg) => arg !== '--list');
  const files = new Map(
    globSync(['src/**/*.ts', 'test/**/*.ts'], { cwd: root }).map((file) => [
      file.split(path.sep).join('/'),
      readFileSync(path.join(root, file), 'utf8'),
    ])
  );
  const all = [...files.keys()]
    .filter((file) => file.endsWith('.test.ts') && file.startsWith('test/'))
    .sort();
  for (const boundary of boundaries) {
    if (!files.has(boundary)) {
      throw new Error(`缺少必跑边界测试 ${boundary}`);
    }
  }
  let plan;
  try {
    const changes = paths.length
      ? paths.map((file) => path.relative(root, path.resolve(root, file)).split(path.sep).join('/'))
      : changedFiles();
    plan = selectTests(changes, files);
  } catch (error) {
    plan = { full: true, reason: `无法确定影响范围 ${error.message}` };
  }
  const tests = plan.full ? all : plan.tests;
  const mode = plan.full
    ? `全量（${plan.reason}）`
    : paths.length
      ? '指定文件及四项边界'
      : '工作树及四项边界';
  process.stdout.write(`[test:focus] ${mode}，${tests.length}/${all.length} 个测试文件\n`);
  if (list) {
    process.stdout.write(`${tests.join('\n')}\n`);
    return;
  }
  const runner = path.join(root, 'node_modules/vitest/vitest.mjs');
  // 仅选测复用 Vitest 的模块转换缓存。全量回退与 CI 一样重新转换，所有测试仍独立执行。
  const filters = plan.full ? [] : ['--experimental.fsModuleCache', ...tests];
  const result = spawnSync(process.execPath, [runner, 'run', ...filters], {
    cwd: root,
    stdio: 'inherit',
  });
  if (result.error) {
    throw result.error;
  }
  if (result.signal) {
    console.error(`[test:focus] Vitest 被信号 ${result.signal} 中止`);
  }
  process.exitCode = result.status ?? 1;
}

if (import.meta.main) {
  main(process.argv.slice(2));
}
