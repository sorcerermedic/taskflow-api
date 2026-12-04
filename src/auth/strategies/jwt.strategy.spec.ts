import { UnauthorizedException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { createConfigMock } from '../../testing/config.mock';
import { asPrismaService, createPrismaMock, type PrismaMock } from '../../testing/prisma.mock';
import { JwtStrategy } from './jwt.strategy';
describe('JwtStrategy', () => {
  let prisma: PrismaMock;
  let strategy: JwtStrategy;
  beforeEach(() => {
    prisma = createPrismaMock();
    strategy = new JwtStrategy(createConfigMock(), asPrismaService(prisma));
  });
  it('resolves the current user record for a valid access payload', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'u1', email: 'a@b.c', role: Role.ADMIN });
    await expect(
      strategy.validate({ sub: 'u1', email: 'stale@b.c', role: Role.USER, type: 'access' }),
    ).resolves.toEqual({ id: 'u1', email: 'a@b.c', role: Role.ADMIN });
  });
  it('rejects refresh tokens presented as access tokens', async () => {
    await expect(
      strategy.validate({
        sub: 'u1',
        email: 'a@b.c',
        role: Role.USER,
        type: 'refresh' as 'access',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });
  it('rejects tokens of deleted users', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(
      strategy.validate({ sub: 'gone', email: 'a@b.c', role: Role.USER, type: 'access' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
