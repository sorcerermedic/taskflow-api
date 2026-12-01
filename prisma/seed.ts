import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
const DEFAULT_EMAIL = 'admin@taskflow.local';
const DEFAULT_PASSWORD = 'Admin123!';
export async function seed(prisma: PrismaClient, env: NodeJS.ProcessEnv = process.env) {
  const email = (env.SEED_ADMIN_EMAIL ?? DEFAULT_EMAIL).trim().toLowerCase();
  const password = env.SEED_ADMIN_PASSWORD ?? DEFAULT_PASSWORD;
  const rounds = Number(env.BCRYPT_ROUNDS ?? 10);
  const passwordHash = await bcrypt.hash(password, rounds);
  const admin = await prisma.user.upsert({
    where: { email },
    update: { role: Role.ADMIN },
    create: { email, passwordHash, role: Role.ADMIN },
    select: { id: true, email: true, role: true },
  });
  await prisma.project.upsert({
    where: { ownerId_name: { ownerId: admin.id, name: 'Getting started' } },
    update: {},
    create: {
      name: 'Getting started',
      description: 'Demo project created by the seed script',
      ownerId: admin.id,
      tasks: {
        create: [
          { title: 'Read the API docs at /docs', priority: 'HIGH' },
          { title: 'Create your first project', status: 'IN_PROGRESS' },
          { title: 'Invite the team', priority: 'LOW' },
        ],
      },
    },
  });
  return admin;
}
async function main(): Promise<void> {
  const prisma = new PrismaClient();
  try {
    const admin = await seed(prisma);
    console.log(`Seeded admin user ${admin.email} (${admin.role})`);
  } finally {
    await prisma.$disconnect();
  }
}
if (require.main === module) {
  main().catch((err: unknown) => {
    console.error('Seeding failed', err);
    process.exit(1);
  });
}
