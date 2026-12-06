import type { ExecutionContext } from '@nestjs/common';
import { type Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { JwtAuthGuard } from './jwt-auth.guard';
describe('JwtAuthGuard', () => {
  const context = {
    getHandler: () => undefined,
    getClass: () => undefined,
  } as unknown as ExecutionContext;
  it('skips authentication for @Public() routes', () => {
    const reflector = { getAllAndOverride: jest.fn(() => true) } as unknown as Reflector;
    const guard = new JwtAuthGuard(reflector);
    expect(guard.canActivate(context)).toBe(true);
  });
  it('defers to passport for protected routes', () => {
    const reflector = { getAllAndOverride: jest.fn(() => undefined) } as unknown as Reflector;
    const guard = new JwtAuthGuard(reflector);
    const spy = jest
      .spyOn(
        AuthGuard('jwt').prototype as {
          canActivate: () => boolean;
        },
        'canActivate',
      )
      .mockReturnValue(true);
    expect(guard.canActivate(context)).toBe(true);
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});
