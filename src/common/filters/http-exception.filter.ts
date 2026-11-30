import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { STATUS_CODES } from 'node:http';
import type { Request, Response } from 'express';
import { AppLogger } from '../logging/app-logger.service';
import type { RequestWithId } from '../logging/request-id.middleware';
function statusText(status: number): string {
  return STATUS_CODES[status] ?? 'Error';
}
export interface ErrorResponseBody {
  statusCode: number;
  error: string;
  message: string | string[];
  path: string;
  timestamp: string;
  requestId?: string;
}
const PRISMA_ERROR_MAP: Record<
  string,
  {
    status: HttpStatus;
    message: (meta?: unknown) => string;
  }
> = {
  P2002: {
    status: HttpStatus.CONFLICT,
    message: (meta) => {
      const target = (
        meta as
          | {
              target?: string[] | string;
            }
          | undefined
      )?.target;
      const fields = Array.isArray(target) ? target.join(', ') : target;
      return fields ? `A record with the same ${fields} already exists` : 'Resource already exists';
    },
  },
  P2003: { status: HttpStatus.BAD_REQUEST, message: () => 'Related record does not exist' },
  P2025: { status: HttpStatus.NOT_FOUND, message: () => 'Resource not found' },
};
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  constructor(private readonly logger: AppLogger) {
    this.logger.setContext(HttpExceptionFilter.name);
  }
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request & Partial<RequestWithId>>();
    const { status, error, message } = HttpExceptionFilter.normalize(exception);
    const body: ErrorResponseBody = {
      statusCode: status,
      error,
      message,
      path: request.originalUrl ?? request.url,
      timestamp: new Date().toISOString(),
      requestId: request.id,
    };
    if (status >= 500) {
      this.logger.error(
        exception instanceof Error ? exception.message : 'Unhandled exception',
        exception instanceof Error ? exception.stack : undefined,
        { requestId: request.id, path: body.path },
      );
    }
    response.status(status).json(body);
  }
  static normalize(exception: unknown): {
    status: number;
    error: string;
    message: string | string[];
  } {
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const res = exception.getResponse();
      if (typeof res === 'string') {
        return { status, error: statusText(status), message: res };
      }
      const obj = res as {
        message?: string | string[];
        error?: string;
      };
      return {
        status,
        error: obj.error ?? statusText(status),
        message: obj.message ?? exception.message,
      };
    }
    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      const mapped = PRISMA_ERROR_MAP[exception.code];
      if (mapped) {
        return {
          status: mapped.status,
          error: statusText(mapped.status),
          message: mapped.message(exception.meta),
        };
      }
      return {
        status: HttpStatus.BAD_REQUEST,
        error: 'Bad Request',
        message: `Database request failed (${exception.code})`,
      };
    }
    if (exception instanceof Prisma.PrismaClientValidationError) {
      return { status: HttpStatus.BAD_REQUEST, error: 'Bad Request', message: 'Invalid query' };
    }
    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      error: 'Internal Server Error',
      message: 'Internal server error',
    };
  }
}
