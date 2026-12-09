import { NotFoundException } from '@nestjs/common';
import { asPrismaService, createPrismaMock, type PrismaMock } from '../testing/prisma.mock';
import { UsersService } from './users.service';
describe('UsersService', () => {
  let prisma: PrismaMock;
  let service: UsersService;
  beforeEach(() => {
    prisma = createPrismaMock();
    service = new UsersService(asPrismaService(prisma));
  });
  it('paginates users and never selects the password hash', async () => {
    prisma.user.findMany.mockResolvedValue([{ id: 'u1' }, { id: 'u2' }]);
    prisma.user.count.mockResolvedValue(7);
    const result = await service.findAll({ page: 2, limit: 2 });
    expect(result.data).toHaveLength(2);
    expect(result.meta).toEqual({ page: 2, limit: 2, total: 7, totalPages: 4 });
    const args = prisma.user.findMany.mock.calls[0][0] as {
      skip: number;
      take: number;
      select: object;
    };
    expect(args).toMatchObject({ skip: 2, take: 2 });
    expect(args.select).not.toHaveProperty('passwordHash');
  });
  it('returns a user by id', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'u1', email: 'a@b.c' });
    await expect(service.findById('u1')).resolves.toMatchObject({ id: 'u1' });
  });
  it('throws 404 for an unknown id', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(service.findById('nope')).rejects.toBeInstanceOf(NotFoundException);
  });
});
