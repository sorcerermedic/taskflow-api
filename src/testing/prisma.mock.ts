import type { PrismaService } from '../prisma/prisma.service';
type MockFn = jest.Mock;
export interface PrismaMock {
  user: Record<'findUnique' | 'findMany' | 'create' | 'count' | 'update', MockFn>;
  refreshToken: Record<'findUnique' | 'create' | 'update' | 'updateMany', MockFn>;
  project: Record<'findFirst' | 'findMany' | 'create' | 'update' | 'delete' | 'count', MockFn>;
  task: Record<'findFirst' | 'findMany' | 'create' | 'update' | 'delete' | 'count', MockFn>;
  $transaction: MockFn;
  $queryRaw: MockFn;
}
export function createPrismaMock(): PrismaMock {
  return {
    user: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      count: jest.fn(),
      update: jest.fn(),
    },
    refreshToken: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    project: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    task: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    $transaction: jest.fn((ops: Promise<unknown>[]) => Promise.all(ops)),
    $queryRaw: jest.fn(),
  };
}
export function asPrismaService(mock: PrismaMock): PrismaService {
  return mock as unknown as PrismaService;
}
