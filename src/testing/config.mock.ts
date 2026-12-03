import type { AppConfigService } from '../config/app-config.service';
import { NodeEnv } from '../config/env.validation';
export function createConfigMock(overrides: Partial<AppConfigService> = {}): AppConfigService {
  const base = {
    nodeEnv: NodeEnv.Test,
    isProduction: false,
    port: 0,
    jwtAccessSecret: 'test-access-secret-with-enough-length',
    jwtRefreshSecret: 'test-refresh-secret-with-enough-length',
    jwtAccessTtl: 900,
    jwtRefreshTtl: 3600,
    bcryptRounds: 4,
    throttleTtlMs: 60000,
    throttleLimit: 100,
    logLevel: 'error' as const,
    logFormat: 'json' as const,
    swaggerEnabled: false,
  };
  return { ...base, ...overrides } as AppConfigService;
}
