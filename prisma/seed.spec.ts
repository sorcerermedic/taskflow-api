import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { seed } from './seed';
describe('seed', () => {
  const prisma = {
    user: { upsert: jest.fn() },
    project: { upsert: jest.fn() },
  };
  beforeEach(() => {
    prisma.user.upsert.mockResolvedValue({
      id: 'admin-1',
      email: 'boss@example.com',
      role: Role.ADMIN,
    });
    prisma.project.upsert.mockResolvedValue({ id: 'p1' });
  });
  it('upserts an ADMIN with a bcrypt-hashed password from the environment', async () => {
    const admin = await seed(prisma as never, {
      SEED_ADMIN_EMAIL: ' Boss@Example.com ',
      SEED_ADMIN_PASSWORD: 'S3cret!pass',
      BCRYPT_ROUNDS: '4',
    });
    expect(admin.role).toBe(Role.ADMIN);
    const args = prisma.user.upsert.mock.calls[0][0];
    expect(args.where).toEqual({ email: 'boss@example.com' });
    expect(args.create.role).toBe(Role.ADMIN);
    expect(args.create.passwordHash).not.toBe('S3cret!pass');
    await expect(bcrypt.compare('S3cret!pass', args.create.passwordHash)).resolves.toBe(true);
  });
  it('creates the demo project idempotently for the admin', async () => {
    await seed(prisma as never, { BCRYPT_ROUNDS: '4' });
    const args = prisma.project.upsert.mock.calls[0][0];
    expect(args.where).toEqual({ ownerId_name: { ownerId: 'admin-1', name: 'Getting started' } });
    expect(args.update).toEqual({});
    expect(args.create.tasks.create).toHaveLength(3);
  });
});
