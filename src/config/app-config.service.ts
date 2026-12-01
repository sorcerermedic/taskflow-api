import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { type EnvironmentVariables, NodeEnv } from './env.validation';
@Injectable()
export class AppConfigService {
  constructor(private readonly config: ConfigService<EnvironmentVariables, true>) {}
  get nodeEnv(): NodeEnv {
    return this.config.get('NODE_ENV', { infer: true });
  }
  get isProduction(): boolean {
    return this.nodeEnv === NodeEnv.Production;
  }
  get port(): number {
    return this.config.get('PORT', { infer: true });
  }
  get jwtAccessSecret(): string {
    return this.config.get('JWT_ACCESS_SECRET', { infer: true });
  }
  get jwtRefreshSecret(): string {
    return this.config.get('JWT_REFRESH_SECRET', { infer: true });
  }
  get jwtAccessTtl(): number {
    return this.config.get('JWT_ACCESS_TTL', { infer: true });
  }
  get jwtRefreshTtl(): number {
    return this.config.get('JWT_REFRESH_TTL', { infer: true });
  }
  get bcryptRounds(): number {
    return this.config.get('BCRYPT_ROUNDS', { infer: true });
  }
  get throttleTtlMs(): number {
    return this.config.get('THROTTLE_TTL', { infer: true }) * 1000;
  }
  get throttleLimit(): number {
    return this.config.get('THROTTLE_LIMIT', { infer: true });
  }
  get logLevel(): 'debug' | 'info' | 'warn' | 'error' {
    return this.config.get('LOG_LEVEL', { infer: true });
  }
  get logFormat(): 'json' | 'pretty' {
    return this.config.get('LOG_FORMAT', { infer: true });
  }
  get swaggerEnabled(): boolean {
    return String(this.config.get('SWAGGER_ENABLED', { infer: true })) === 'true';
  }
}
