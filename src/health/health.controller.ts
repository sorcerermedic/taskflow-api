import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator';
import { PrismaService } from '../prisma/prisma.service';
export interface HealthStatus {
  status: 'ok' | 'error';
  uptime: number;
  timestamp: string;
  checks: Record<string, 'up' | 'down'>;
}
@ApiTags('health')
@Public()
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}
  @Get()
  @ApiOperation({ summary: 'Liveness probe: the process is up' })
  @ApiOkResponse()
  live(): HealthStatus {
    return HealthController.build({});
  }
  @Get('ready')
  @ApiOperation({ summary: 'Readiness probe: the database answers queries' })
  @ApiOkResponse()
  @ApiServiceUnavailableResponse({ description: 'Database unreachable' })
  async ready(): Promise<HealthStatus> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return HealthController.build({ database: 'up' });
    } catch {
      throw new ServiceUnavailableException(HealthController.build({ database: 'down' }));
    }
  }
  static build(checks: Record<string, 'up' | 'down'>): HealthStatus {
    const healthy = Object.values(checks).every((c) => c === 'up');
    return {
      status: healthy ? 'ok' : 'error',
      uptime: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      checks,
    };
  }
}
