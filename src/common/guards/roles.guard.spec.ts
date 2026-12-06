import { type ExecutionContext, ForbiddenException } from '@nestjs/common';
import { type Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { adminUser, regularUser } from '../../testing/fixtures';
import type { AuthenticatedUser } from '../interfaces/authenticated-user.interface';
import { RolesGuard } from './roles.guard';
function contextFor(
  user: AuthenticatedUser | undefined,
  roles: Role[] | undefined,
): ExecutionContext {
  const handler = () => undefined;
  return {
    getHandler: () => handler,
    getClass: () => class Dummy {},
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
    __roles: roles,
  } as unknown as ExecutionContext;
}
describe('RolesGuard', () => {
  let guard: RolesGuard;
  beforeEach(() => {
    const reflector = {
      getAllAndOverride: jest.fn((_key: string, [handler]: [unknown, unknown]) => {
        void handler;
        return undefined;
      }),
    } as unknown as Reflector;
    guard = new RolesGuard(reflector);
  });
  function withRoles(roles: Role[] | undefined) {
    (
      guard as unknown as {
        reflector: {
          getAllAndOverride: jest.Mock;
        };
      }
    ).reflector.getAllAndOverride = jest.fn(() => roles);
  }
  it('allows any authenticated user when no roles are required', () => {
    withRoles(undefined);
    expect(guard.canActivate(contextFor(regularUser, undefined))).toBe(true);
    withRoles([]);
    expect(guard.canActivate(contextFor(regularUser, []))).toBe(true);
  });
  it('allows users holding one of the required roles', () => {
    withRoles([Role.ADMIN]);
    expect(guard.canActivate(contextFor(adminUser, [Role.ADMIN]))).toBe(true);
  });
  it('forbids users lacking the role', () => {
    withRoles([Role.ADMIN]);
    expect(() => guard.canActivate(contextFor(regularUser, [Role.ADMIN]))).toThrow(
      ForbiddenException,
    );
  });
  it('forbids when no user is attached', () => {
    withRoles([Role.USER]);
    expect(() => guard.canActivate(contextFor(undefined, [Role.USER]))).toThrow(ForbiddenException);
  });
});
