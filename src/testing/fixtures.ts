import { type Project, Role, type Task, TaskPriority, TaskStatus, type User } from '@prisma/client';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
export const USER_ID = '11111111-1111-4111-8111-111111111111';
export const ADMIN_ID = '22222222-2222-4222-8222-222222222222';
export const OTHER_ID = '33333333-3333-4333-8333-333333333333';
export const PROJECT_ID = '44444444-4444-4444-8444-444444444444';
export const TASK_ID = '55555555-5555-4555-8555-555555555555';
export const regularUser: AuthenticatedUser = {
  id: USER_ID,
  email: 'user@test.local',
  role: Role.USER,
};
export const adminUser: AuthenticatedUser = {
  id: ADMIN_ID,
  email: 'admin@test.local',
  role: Role.ADMIN,
};
export function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: USER_ID,
    email: 'user@test.local',
    passwordHash: '$2b$04$invalidhashfortestsonlyxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
    role: Role.USER,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
}
export function makeProject(overrides: Partial<Project> = {}): Project {
  return {
    id: PROJECT_ID,
    name: 'Demo project',
    description: null,
    ownerId: USER_ID,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
}
export function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: TASK_ID,
    title: 'Demo task',
    description: null,
    status: TaskStatus.TODO,
    priority: TaskPriority.MEDIUM,
    dueDate: null,
    projectId: PROJECT_ID,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
}
