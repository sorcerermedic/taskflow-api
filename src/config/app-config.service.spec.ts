import { ConfigService } from '@nestjs/config';
import { AppConfigService } from './app-config.service';
import { NodeEnv, validateEnv } from './env.validation';
describe('AppConfigService', () => {
  const env = validateEnv({
    NODE_ENV: 'production',
    DATABASE_URL: 'postgresql://u:p@h:5432/db',
    JWT_ACCESS_SECRET: 'access-secret-that-is-long-enough',
    JWT_REFRESH_SECRET: 'refresh-secret-that-is-long-enough',
    THROTTLE_TTL: '30',
    SWAGGER_ENABLED: 'false',
    LOG_FORMAT: 'pretty',
  });
  const service = new AppConfigService(
    new ConfigService(env as unknown as Record<string, unknown>) as never,
  );
  it('exposes typed getters derived from the validated environment', () => {
    expect(service.nodeEnv).toBe(NodeEnv.Production);
    expect(service.isProduction).toBe(true);
    expect(service.port).toBe(3000);
    expect(service.jwtAccessSecret).toBe('access-secret-that-is-long-enough');
    expect(service.jwtRefreshSecret).toBe('refresh-secret-that-is-long-enough');
    expect(service.jwtAccessTtl).toBe(900);
    expect(service.jwtRefreshTtl).toBe(604800);
    expect(service.bcryptRounds).toBe(10);
    expect(service.throttleTtlMs).toBe(30000);
    expect(service.throttleLimit).toBe(10);
    expect(service.logLevel).toBe('info');
    expect(service.logFormat).toBe('pretty');
    expect(service.swaggerEnabled).toBe(false);
  });
});
