import { Test } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
describe('AuthController', () => {
  const auth = {
    register: jest.fn(),
    login: jest.fn(),
    refresh: jest.fn(),
    logout: jest.fn(),
  };
  let controller: AuthController;
  beforeEach(async () => {
    const module = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: auth }],
    })
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();
    controller = module.get(AuthController);
  });
  it('delegates register', async () => {
    auth.register.mockResolvedValue({ id: 'u1' });
    await expect(controller.register({ email: 'a@b.c', password: 'Passw0rd1' })).resolves.toEqual({
      id: 'u1',
    });
  });
  it('delegates login', async () => {
    auth.login.mockResolvedValue({ accessToken: 'a' });
    await expect(controller.login({ email: 'a@b.c', password: 'x' })).resolves.toEqual({
      accessToken: 'a',
    });
  });
  it('delegates refresh with the raw token', async () => {
    auth.refresh.mockResolvedValue({ accessToken: 'b' });
    await controller.refresh({ refreshToken: 'rt' });
    expect(auth.refresh).toHaveBeenCalledWith('rt');
  });
  it('delegates logout with the current user id', async () => {
    auth.logout.mockResolvedValue(undefined);
    await controller.logout('u1', { refreshToken: 'rt' });
    expect(auth.logout).toHaveBeenCalledWith('u1', 'rt');
  });
});
