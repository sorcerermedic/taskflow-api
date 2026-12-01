import 'reflect-metadata';
import { Type, plainToInstance } from 'class-transformer';
import {
  IsBooleanString,
  IsEnum,
  IsInt,
  IsString,
  Max,
  Min,
  MinLength,
  validateSync,
} from 'class-validator';
export enum NodeEnv {
  Development = 'development',
  Test = 'test',
  Production = 'production',
}
export class EnvironmentVariables {
  @IsEnum(NodeEnv)
  NODE_ENV: NodeEnv = NodeEnv.Development;
  @IsInt()
  @Min(0)
  @Max(65535)
  @Type(() => Number)
  PORT: number = 3000;
  @IsString()
  @MinLength(1)
  DATABASE_URL!: string;
  @IsString()
  @MinLength(16)
  JWT_ACCESS_SECRET!: string;
  @IsString()
  @MinLength(16)
  JWT_REFRESH_SECRET!: string;
  @IsInt()
  @Min(30)
  @Type(() => Number)
  JWT_ACCESS_TTL: number = 900;
  @IsInt()
  @Min(60)
  @Type(() => Number)
  JWT_REFRESH_TTL: number = 604800;
  @IsInt()
  @Min(4)
  @Max(15)
  @Type(() => Number)
  BCRYPT_ROUNDS: number = 10;
  @IsInt()
  @Min(1)
  @Type(() => Number)
  THROTTLE_TTL: number = 60;
  @IsInt()
  @Min(1)
  @Type(() => Number)
  THROTTLE_LIMIT: number = 10;
  @IsString()
  LOG_LEVEL: 'debug' | 'info' | 'warn' | 'error' = 'info';
  @IsString()
  LOG_FORMAT: 'json' | 'pretty' = 'json';
  @IsBooleanString()
  SWAGGER_ENABLED: string = 'true';
}
export function validateEnv(config: Record<string, unknown>): EnvironmentVariables {
  const validated = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
    exposeDefaultValues: true,
  });
  const errors = validateSync(validated, { skipMissingProperties: false, whitelist: false });
  if (errors.length > 0) {
    const details = errors
      .map((e) => `${e.property}: ${Object.values(e.constraints ?? {}).join(', ')}`)
      .join('; ');
    throw new Error(`Invalid environment configuration -> ${details}`);
  }
  return validated;
}
