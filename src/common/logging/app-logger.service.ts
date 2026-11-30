import { Injectable, type LoggerService, Scope } from '@nestjs/common';
export type LogLevel = 'debug' | 'info' | 'warn' | 'error';
export type LogFormat = 'json' | 'pretty';
const LEVEL_WEIGHT: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40 };
export interface LoggerOptions {
  level?: LogLevel;
  format?: LogFormat;
  write?: (line: string) => void;
}
@Injectable({ scope: Scope.TRANSIENT })
export class AppLogger implements LoggerService {
  private static globalLevel: LogLevel = 'info';
  private static globalFormat: LogFormat = 'json';
  private static globalWrite: (line: string) => void = (line) => process.stdout.write(line + '\n');
  private context?: string;
  static configure(options: LoggerOptions): void {
    if (options.level) AppLogger.globalLevel = options.level;
    if (options.format) AppLogger.globalFormat = options.format;
    if (options.write) AppLogger.globalWrite = options.write;
  }
  setContext(context: string): this {
    this.context = context;
    return this;
  }
  log(message: unknown, ...optionalParams: unknown[]): void {
    this.emit('info', message, optionalParams);
  }
  error(message: unknown, ...optionalParams: unknown[]): void {
    this.emit('error', message, optionalParams);
  }
  warn(message: unknown, ...optionalParams: unknown[]): void {
    this.emit('warn', message, optionalParams);
  }
  debug(message: unknown, ...optionalParams: unknown[]): void {
    this.emit('debug', message, optionalParams);
  }
  verbose(message: unknown, ...optionalParams: unknown[]): void {
    this.emit('debug', message, optionalParams);
  }
  info(message: string, fields: Record<string, unknown> = {}): void {
    this.emit('info', message, [fields]);
  }
  private emit(level: LogLevel, message: unknown, params: unknown[]): void {
    if (LEVEL_WEIGHT[level] < LEVEL_WEIGHT[AppLogger.globalLevel]) return;
    const { context, fields, stack } = AppLogger.splitParams(this.context, params);
    const record: Record<string, unknown> = {
      level,
      time: new Date().toISOString(),
      context,
      msg: AppLogger.stringify(message),
      ...fields,
    };
    if (stack) record.stack = stack;
    AppLogger.globalWrite(
      AppLogger.globalFormat === 'json' ? JSON.stringify(record) : AppLogger.pretty(record),
    );
  }
  private static splitParams(
    defaultContext: string | undefined,
    params: unknown[],
  ): {
    context?: string;
    fields: Record<string, unknown>;
    stack?: string;
  } {
    let context = defaultContext;
    let stack: string | undefined;
    const fields: Record<string, unknown> = {};
    for (const param of params) {
      if (typeof param === 'string') {
        if (param.includes('\n    at ')) stack = param;
        else context = param;
      } else if (param instanceof Error) {
        stack = param.stack;
        fields.errorName = param.name;
      } else if (param && typeof param === 'object') {
        Object.assign(fields, param as Record<string, unknown>);
      }
    }
    return { context, fields, stack };
  }
  private static stringify(message: unknown): string {
    if (typeof message === 'string') return message;
    if (message instanceof Error) return message.message;
    try {
      return JSON.stringify(message);
    } catch {
      return String(message);
    }
  }
  private static pretty(record: Record<string, unknown>): string {
    const { level, time, context, msg, stack, ...rest } = record as {
      level: string;
      time: string;
      context?: string;
      msg: string;
      stack?: string;
      [key: string]: unknown;
    };
    const extras = Object.keys(rest).length ? ' ' + JSON.stringify(rest) : '';
    const ctx = context ? ` [${context}]` : '';
    const base = `${time} ${level.toUpperCase().padEnd(5)}${ctx} ${msg}${extras}`;
    return stack ? `${base}\n${stack}` : base;
  }
}
