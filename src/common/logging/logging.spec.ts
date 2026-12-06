import type { CallHandler, ExecutionContext } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { lastValueFrom, of, throwError } from 'rxjs';
import { AppLogger } from './app-logger.service';
import { LoggingInterceptor } from './logging.interceptor';
import {
  REQUEST_ID_HEADER,
  requestIdMiddleware,
  type RequestWithId,
} from './request-id.middleware';
describe('AppLogger', () => {
  let lines: string[];
  beforeEach(() => {
    lines = [];
    AppLogger.configure({ level: 'debug', format: 'json', write: (l) => lines.push(l) });
  });
  it('emits JSON records with level, context, message and structured fields', () => {
    const logger = new AppLogger().setContext('Test');
    logger.info('hello', { a: 1 });
    expect(JSON.parse(lines[0])).toMatchObject({
      level: 'info',
      context: 'Test',
      msg: 'hello',
      a: 1,
    });
  });
  it('respects the configured minimum level', () => {
    AppLogger.configure({ level: 'warn' });
    const logger = new AppLogger();
    logger.debug('nope');
    logger.log('nope');
    logger.warn('yes');
    logger.error('yes');
    expect(lines).toHaveLength(2);
  });
  it('understands Nest-style positional params (stack, context) and Error objects', () => {
    const logger = new AppLogger();
    logger.error('failed', 'Error: x\n    at foo (file.ts:1:1)', 'Ctx');
    logger.error(new Error('boom'), new Error('boom'));
    const first = JSON.parse(lines[0]);
    expect(first).toMatchObject({ context: 'Ctx', msg: 'failed' });
    expect(first.stack).toContain('at foo');
    expect(JSON.parse(lines[1])).toMatchObject({ msg: 'boom', errorName: 'Error' });
  });
  it('renders a readable single line in pretty mode', () => {
    AppLogger.configure({ format: 'pretty' });
    new AppLogger().setContext('Http').info('done', { status: 200 });
    expect(lines[0]).toMatch(/INFO\s+\[Http\] done \{"status":200\}$/);
  });
  it('stringifies non-string messages', () => {
    new AppLogger().log({ nested: true });
    new AppLogger().verbose(42);
    expect(JSON.parse(lines[0]).msg).toBe('{"nested":true}');
    expect(JSON.parse(lines[1]).msg).toBe('42');
  });
});
describe('requestIdMiddleware', () => {
  function run(incoming?: string) {
    const headers: Record<string, string> = {};
    const req = { header: () => incoming } as unknown as Request;
    const res = { setHeader: (k: string, v: string) => (headers[k] = v) } as unknown as Response;
    const next = jest.fn() as NextFunction;
    requestIdMiddleware(req, res, next);
    return { id: (req as RequestWithId).id, headers, next };
  }
  it('generates a uuid and echoes it in the response', () => {
    const { id, headers, next } = run();
    expect(id).toMatch(/^[0-9a-f-]{36}$/);
    expect(headers[REQUEST_ID_HEADER]).toBe(id);
    expect(next).toHaveBeenCalled();
  });
  it('propagates a reasonable incoming id and ignores oversized ones', () => {
    expect(run('trace-abc').id).toBe('trace-abc');
    expect(run('x'.repeat(200)).id).not.toBe('x'.repeat(200));
  });
});
describe('LoggingInterceptor', () => {
  let lines: string[];
  const makeContext = (status: number) =>
    ({
      getType: () => 'http',
      switchToHttp: () => ({
        getRequest: () => ({ id: 'r1', method: 'GET', originalUrl: '/x', user: { id: 'u1' } }),
        getResponse: () => ({ statusCode: status }),
      }),
    }) as unknown as ExecutionContext;
  beforeEach(() => {
    lines = [];
    AppLogger.configure({ level: 'info', format: 'json', write: (l) => lines.push(l) });
  });
  it('logs one line per successful request', async () => {
    const interceptor = new LoggingInterceptor(new AppLogger());
    const next: CallHandler = { handle: () => of('ok') };
    await lastValueFrom(interceptor.intercept(makeContext(200), next));
    expect(JSON.parse(lines[0])).toMatchObject({
      context: 'HTTP',
      requestId: 'r1',
      method: 'GET',
      path: '/x',
      status: 200,
      userId: 'u1',
    });
  });
  it('logs the error status when the handler throws an HttpException', async () => {
    const interceptor = new LoggingInterceptor(new AppLogger());
    const err = Object.assign(new Error('nf'), { getStatus: () => 404 });
    const next: CallHandler = { handle: () => throwError(() => err) };
    await expect(lastValueFrom(interceptor.intercept(makeContext(200), next))).rejects.toBe(err);
    expect(JSON.parse(lines[0]).status).toBe(404);
  });
  it('logs 500 for unknown errors and ignores non-http contexts', async () => {
    const interceptor = new LoggingInterceptor(new AppLogger());
    const next: CallHandler = { handle: () => throwError(() => new Error('x')) };
    await expect(lastValueFrom(interceptor.intercept(makeContext(200), next))).rejects.toThrow('x');
    expect(JSON.parse(lines[0]).status).toBe(500);
    const rpc = { getType: () => 'rpc' } as unknown as ExecutionContext;
    await expect(lastValueFrom(interceptor.intercept(rpc, { handle: () => of(1) }))).resolves.toBe(
      1,
    );
    expect(lines).toHaveLength(1);
  });
});
