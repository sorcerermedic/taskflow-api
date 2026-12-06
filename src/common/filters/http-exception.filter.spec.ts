import {
  type ArgumentsHost,
  BadRequestException,
  HttpStatus,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AppLogger } from '../logging/app-logger.service';
import { type ErrorResponseBody, HttpExceptionFilter } from './http-exception.filter';
function prismaError(code: string, meta?: Record<string, unknown>) {
  return new Prisma.PrismaClientKnownRequestError('db failed', {
    code,
    clientVersion: 'test',
    meta,
  });
}
describe('HttpExceptionFilter.normalize', () => {
  it('passes through HttpExceptions, keeping validation message arrays', () => {
    const result = HttpExceptionFilter.normalize(
      new BadRequestException(['email must be an email']),
    );
    expect(result).toEqual({
      status: 400,
      error: 'Bad Request',
      message: ['email must be an email'],
    });
  });
  it('handles string-bodied HttpExceptions', () => {
    const result = HttpExceptionFilter.normalize(new NotFoundException('Project x not found'));
    expect(result.status).toBe(404);
    expect(result.message).toBe('Project x not found');
  });
  it('maps Prisma P2002 to 409 with the conflicting fields', () => {
    const result = HttpExceptionFilter.normalize(
      prismaError('P2002', { target: ['ownerId', 'name'] }),
    );
    expect(result.status).toBe(HttpStatus.CONFLICT);
    expect(result.error).toBe('Conflict');
    expect(result.message).toContain('ownerId, name');
  });
  it('maps Prisma P2025 to 404 and P2003 to 400', () => {
    expect(HttpExceptionFilter.normalize(prismaError('P2025'))).toMatchObject({
      status: 404,
      error: 'Not Found',
    });
    expect(HttpExceptionFilter.normalize(prismaError('P2003')).status).toBe(400);
  });
  it('maps unknown Prisma request errors to 400 without leaking internals', () => {
    const result = HttpExceptionFilter.normalize(prismaError('P9999'));
    expect(result.status).toBe(400);
    expect(result.message).toBe('Database request failed (P9999)');
  });
  it('maps Prisma validation errors to 400', () => {
    const err = new Prisma.PrismaClientValidationError('bad args', { clientVersion: 'test' });
    expect(HttpExceptionFilter.normalize(err).status).toBe(400);
  });
  it('hides unexpected errors behind a generic 500', () => {
    const result = HttpExceptionFilter.normalize(new Error('secret db password leaked'));
    expect(result).toEqual({
      status: 500,
      error: 'Internal Server Error',
      message: 'Internal server error',
    });
  });
});
describe('HttpExceptionFilter.catch', () => {
  function hostFor(url: string, id?: string) {
    const json = jest.fn();
    const status = jest.fn(() => ({ json }));
    const host = {
      switchToHttp: () => ({
        getResponse: () => ({ status }),
        getRequest: () => ({ originalUrl: url, url, id }),
      }),
    } as unknown as ArgumentsHost;
    return { host, status, json };
  }
  it('writes the consistent error envelope with path, timestamp and requestId', () => {
    const lines: string[] = [];
    AppLogger.configure({ level: 'error', write: (l) => lines.push(l) });
    const filter = new HttpExceptionFilter(new AppLogger());
    const { host, status, json } = hostFor('/projects/abc', 'req-1');
    filter.catch(new NotFoundException('Project abc not found'), host);
    expect(status).toHaveBeenCalledWith(404);
    const body = json.mock.calls[0][0] as ErrorResponseBody;
    expect(body).toMatchObject({
      statusCode: 404,
      error: 'Not Found',
      message: 'Project abc not found',
      path: '/projects/abc',
      requestId: 'req-1',
    });
    expect(new Date(body.timestamp).toString()).not.toBe('Invalid Date');
    expect(lines).toHaveLength(0);
  });
  it('logs 5xx errors with the request id', () => {
    const lines: string[] = [];
    AppLogger.configure({ level: 'error', format: 'json', write: (l) => lines.push(l) });
    const filter = new HttpExceptionFilter(new AppLogger());
    const { host, status } = hostFor('/boom', 'req-2');
    filter.catch(new Error('kaboom'), host);
    expect(status).toHaveBeenCalledWith(500);
    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0])).toMatchObject({
      level: 'error',
      msg: 'kaboom',
      requestId: 'req-2',
    });
  });
});
