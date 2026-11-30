import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { type Observable, tap } from 'rxjs';
import type { AuthenticatedUser } from '../interfaces/authenticated-user.interface';
import { AppLogger } from './app-logger.service';
import type { RequestWithId } from './request-id.middleware';
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(private readonly logger: AppLogger) {
    this.logger.setContext('HTTP');
  }
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();
    const http = context.switchToHttp();
    const req = http.getRequest<
      RequestWithId & {
        user?: AuthenticatedUser;
      }
    >();
    const res = http.getResponse<Response>();
    const started = process.hrtime.bigint();
    return next.handle().pipe(
      tap({
        next: () => this.write(req, res.statusCode, started),
        error: (err: unknown) => {
          const status = LoggingInterceptor.statusFromError(err);
          this.write(req, status, started);
        },
      }),
    );
  }
  private write(
    req: RequestWithId & {
      user?: AuthenticatedUser;
    },
    status: number,
    started: bigint,
  ) {
    const durationMs = Number(process.hrtime.bigint() - started) / 1000000;
    this.logger.info('request completed', {
      requestId: req.id,
      method: req.method,
      path: (req as Request).originalUrl,
      status,
      durationMs: Math.round(durationMs * 100) / 100,
      userId: req.user?.id,
    });
  }
  private static statusFromError(err: unknown): number {
    if (err && typeof err === 'object' && 'getStatus' in err) {
      const fn = (
        err as {
          getStatus: () => number;
        }
      ).getStatus;
      return typeof fn === 'function' ? fn.call(err) : 500;
    }
    return 500;
  }
}
