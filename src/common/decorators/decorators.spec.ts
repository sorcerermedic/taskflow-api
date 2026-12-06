import { type ExecutionContext } from '@nestjs/common';
import { ROUTE_ARGS_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { regularUser } from '../../testing/fixtures';
import { CurrentUser } from './current-user.decorator';
import { IS_PUBLIC_KEY, Public } from './public.decorator';
import { ROLES_KEY, Roles } from './roles.decorator';
class Sample {
  @Public()
  open() {}
  @Roles(Role.ADMIN, Role.USER)
  restricted() {}
  withUser(
    @CurrentUser()
    _user: unknown,
    @CurrentUser('email')
    _email: unknown,
  ) {}
}
function paramFactory(index: number) {
  const meta = Reflect.getMetadata(ROUTE_ARGS_METADATA, Sample, 'withUser') as Record<
    string,
    {
      index: number;
      data: unknown;
      factory: (data: unknown, ctx: ExecutionContext) => unknown;
    }
  >;
  const entry = Object.values(meta).find((m) => m.index === index);
  if (!entry) throw new Error('no param metadata');
  return (ctx: ExecutionContext) => entry.factory(entry.data, ctx);
}
describe('decorators', () => {
  const reflector = new Reflector();
  it('@Public marks a handler', () => {
    expect(reflector.get<boolean>(IS_PUBLIC_KEY, Sample.prototype.open)).toBe(true);
    expect(reflector.get<boolean>(IS_PUBLIC_KEY, Sample.prototype.restricted)).toBeUndefined();
  });
  it('@Roles stores the required roles', () => {
    expect(reflector.get<Role[]>(ROLES_KEY, Sample.prototype.restricted)).toEqual([
      Role.ADMIN,
      Role.USER,
    ]);
  });
  it('@CurrentUser returns the whole user or a single property', () => {
    const ctx = {
      switchToHttp: () => ({ getRequest: () => ({ user: regularUser }) }),
    } as unknown as ExecutionContext;
    expect(paramFactory(0)(ctx)).toEqual(regularUser);
    expect(paramFactory(1)(ctx)).toBe(regularUser.email);
  });
  it('@CurrentUser yields undefined when the request is anonymous', () => {
    const ctx = { switchToHttp: () => ({ getRequest: () => ({}) }) } as unknown as ExecutionContext;
    expect(paramFactory(0)(ctx)).toBeUndefined();
  });
});
