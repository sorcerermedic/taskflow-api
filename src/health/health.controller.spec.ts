import { ServiceUnavailableException } from '@nestjs/common';
import { asPrismaService, createPrismaMock, type PrismaMock } from '../testing/prisma.mock';
import { HealthController } from './health.controller';
describe('HealthController', () => {
  let prisma: PrismaMock;
  let controller: HealthController;
  beforeEach(() => {
    prisma = createPrismaMock();
    controller = new HealthController(asPrismaService(prisma));
  });
  it('liveness reports ok without touching the database', () => {
    const result = controller.live();
    expect(result.status).toBe('ok');
    expect(typeof result.uptime).toBe('number');
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });
  it('readiness reports database up when SELECT 1 succeeds', async () => {
    prisma.$queryRaw.mockResolvedValue([{ '?column?': 1 }]);
    await expect(controller.ready()).resolves.toMatchObject({
      status: 'ok',
      checks: { database: 'up' },
    });
  });
  it('readiness throws 503 when the database is unreachable', async () => {
    prisma.$queryRaw.mockRejectedValue(new Error('connection refused'));
    await expect(controller.ready()).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
