/**
 * CO4 E2 — infrastructure/logging floor suite.
 *
 * Real-behavior tests for Logger: file-transport routing (error/combined/
 * audit), audit isolation, level filtering, ALEMBIC_LOG_LEVEL precedence,
 * ALEMBIC_QUIET console suppression, and singleton reconfiguration.
 */

import { channel } from 'node:diagnostics_channel';
import { once } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { vi } from 'vitest';
import Logger from '../src/infrastructure/logging/Logger.js';
import pathGuard from '../src/shared/PathGuard.js';

// 这些用例只在最后一次写入后读盘。等所有 transport 写完再检查缺失项，
// 避免固定睡眠在慢盘上读早了，也避免只等到第一行就断言后续消息不存在。
async function finishWrites(logger: ReturnType<typeof Logger.getInstance>) {
  const finished = once(logger, 'finish', { signal: AbortSignal.timeout(5000) });
  logger.end();
  await finished;
}

function readJsonLines(file: string): Array<Record<string, unknown>> {
  if (!fs.existsSync(file)) {
    return [];
  }
  return fs
    .readFileSync(file, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line));
}

describe('Logger floor', () => {
  let tmpDir: string;
  let logDir: string;
  const savedEnv = { ...process.env };

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'co4-logger-'));
    // Must live under .asd/ — other project-relative prefixes are redirected
    // by the PathGuard write-safety net (covered by LoggerRuntimeBoundary).
    logDir = path.join(tmpDir, '.asd', 'logs');
    delete process.env.ALEMBIC_LOG_LEVEL;
    process.env.ALEMBIC_QUIET = '1';
    pathGuard._reset();
    pathGuard.configure({ projectRoot: tmpDir, knowledgeBaseDir: 'Alembic' });
    Logger.instance?.close();
    Logger.instance = null;
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    Logger.instance?.close();
    Logger.instance = null;
    pathGuard._reset();
    process.env.ALEMBIC_LOG_LEVEL = savedEnv.ALEMBIC_LOG_LEVEL;
    process.env.ALEMBIC_QUIET = savedEnv.ALEMBIC_QUIET;
    if (savedEnv.ALEMBIC_LOG_LEVEL === undefined) {
      delete process.env.ALEMBIC_LOG_LEVEL;
    }
    if (savedEnv.ALEMBIC_QUIET === undefined) {
      delete process.env.ALEMBIC_QUIET;
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  test('errors route to error.log AND combined.log; info only to combined.log', async () => {
    const logger = Logger.getInstance({ file: { enabled: true, path: logDir } });
    Logger.error('boom happened', { code: 'X1' });
    Logger.info('plain info');
    await finishWrites(logger);

    const errorLines = readJsonLines(path.join(logDir, 'error.log'));
    const combinedLines = readJsonLines(path.join(logDir, 'combined.log'));
    expect(errorLines.some((line) => line.message === 'boom happened')).toBe(true);
    expect(errorLines.some((line) => line.message === 'plain info')).toBe(false);
    expect(combinedLines.some((line) => line.message === 'boom happened')).toBe(true);
    expect(combinedLines.some((line) => line.message === 'plain info')).toBe(true);
    // Structured meta survives JSON serialization.
    const errorEntry = combinedLines.find((line) => line.message === 'boom happened');
    expect(errorEntry?.code).toBe('X1');
  });

  test('audit events land in audit.log; plain info does not', async () => {
    const logger = Logger.getInstance({ file: { enabled: true, path: logDir } });
    Logger.audit('knowledge_published', { entryId: 'k1' });
    Logger.info('not an audit event');
    await finishWrites(logger);

    const auditLines = readJsonLines(path.join(logDir, 'audit.log'));
    expect(auditLines.some((line) => line.message === 'knowledge_published')).toBe(true);
    expect(auditLines.some((line) => line.message === 'not an audit event')).toBe(false);
    const audited = auditLines.find((line) => line.message === 'knowledge_published');
    expect(audited?.entryId).toBe('k1');
    expect(audited?.audit).toBe(true);
  });

  test('level filtering: at level=error, info/warn are suppressed in combined.log', async () => {
    const logger = Logger.getInstance({ level: 'error', file: { enabled: true, path: logDir } });
    Logger.info('filtered info');
    Logger.warn('filtered warn');
    Logger.error('kept error');
    await finishWrites(logger);

    const combinedLines = readJsonLines(path.join(logDir, 'combined.log'));
    expect(combinedLines.some((line) => line.message === 'kept error')).toBe(true);
    expect(combinedLines.some((line) => line.message === 'filtered info')).toBe(false);
    expect(combinedLines.some((line) => line.message === 'filtered warn')).toBe(false);
  });

  test('ALEMBIC_LOG_LEVEL env var overrides the configured level', () => {
    process.env.ALEMBIC_LOG_LEVEL = 'debug';
    const logger = Logger.getInstance({ level: 'error', file: { enabled: true, path: logDir } });
    expect(logger.level).toBe('debug');
  });

  test('ALEMBIC_QUIET=1 suppresses the console transport entirely', () => {
    const logger = Logger.getInstance({ file: { enabled: true, path: logDir } });
    const transportNames = logger.transports.map((transport) => transport.constructor.name);
    expect(transportNames).not.toContain('Console');
    // The three file transports are still attached.
    expect(transportNames.filter((name) => name === 'File')).toHaveLength(3);
  });

  test.each([
    { mode: 'quiet', quiet: '1', mcp: '0', console: true },
    { mode: 'MCP', quiet: '0', mcp: '1', console: true },
    { mode: 'deferred setup', quiet: '0', mcp: '0', console: false },
  ])('drops logs without an output in $mode and never replays them into a later file', async (mode) => {
    vi.stubEnv('ALEMBIC_QUIET', mode.quiet);
    vi.stubEnv('ALEMBIC_MCP_MODE', mode.mcp);
    const warning = vi.spyOn(console, 'error').mockImplementation(() => {});
    const logger = Logger.getInstance({ console: mode.console, file: { enabled: false } });

    // 模拟宿主先初始化服务，完成工作区准备后才启用文件日志。写入量超过流的高水位。
    for (let i = 0; i < 256; i++) {
      logger.info('before setup', { i });
    }
    Logger.audit('before audit');
    expect(logger.transports).toHaveLength(0);
    expect(logger.readableLength).toBe(0);
    expect(logger.writableLength).toBe(0);
    expect(warning).not.toHaveBeenCalled();
    expect(fs.existsSync(logDir)).toBe(false);

    const configured = Logger.getInstance({
      console: mode.console,
      file: { enabled: true, path: logDir },
    });
    expect(configured).toBe(logger);
    // 模块可能一直持有首次取得的实例，必须能从这个引用继续写入。
    logger.info('after setup');
    Logger.audit('after audit');
    await vi.waitFor(
      () => {
        expect(readJsonLines(path.join(logDir, 'combined.log')).map((l) => l.message)).toEqual([
          'after setup',
          'after audit',
        ]);
        expect(readJsonLines(path.join(logDir, 'audit.log')).map((l) => l.message)).toEqual([
          'after audit',
        ]);
      },
      { timeout: 5000, interval: 10 }
    );
  });

  test('keeps the default console active when no file is configured', () => {
    vi.stubEnv('ALEMBIC_QUIET', '0');
    vi.stubEnv('ALEMBIC_MCP_MODE', '0');
    const logger = Logger.getInstance();
    expect(logger.transports.map((t) => t.constructor.name)).toEqual(['Console']);
    expect(logger.silent).toBeFalsy();
  });

  test('resumes an explicitly enabled console without leaking messages to diagnostics', () => {
    vi.stubEnv('ALEMBIC_QUIET', '0');
    vi.stubEnv('ALEMBIC_MCP_MODE', '0');
    const configuration = channel('alembic.core.logger.configuration');
    const events: unknown[] = [];
    const collect = (value: unknown) => events.push(value);
    configuration.subscribe(collect);
    try {
      const first = Logger.getInstance({ console: false });
      Logger.warn('private setup message');
      expect(first.silent).toBe(true);
      expect(Logger.getInstance({ console: true })).toBe(first);
      expect(first.silent).toBe(false);
      expect(first.transports.map((t) => t.constructor.name)).toEqual(['Console']);
      expect(events).toEqual([
        { quiet: false, mcp: false, enableConsole: false, transportCount: 0, silent: true },
        { quiet: false, mcp: false, enableConsole: true, transportCount: 1, silent: false },
      ]);
    } finally {
      configuration.unsubscribe(collect);
    }
  });

  test('getInstance reconfigures the existing singleton in place (same reference, new files)', async () => {
    const first = Logger.getInstance({ file: { enabled: true, path: logDir } });
    const otherDir = path.join(tmpDir, '.asd', 'logs-moved');
    const second = Logger.getInstance({ file: { enabled: true, path: otherDir } });

    expect(second).toBe(first);
    Logger.info('after reconfigure');
    await finishWrites(first);
    const movedCombined = readJsonLines(path.join(otherDir, 'combined.log'));
    expect(movedCombined.some((line) => line.message === 'after reconfigure')).toBe(true);
  });
});
