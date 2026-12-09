import { Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { Role } from '@prisma/client';
import { ROLES_KEY } from '../common/decorators/roles.decorator';
import { adminUser, regularUser } from '../testing/fixtures';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
describe('UsersController', () => {
  const users = { findAll: jest.fn(), findById: jest.fn() };
  let controller: UsersController;
  beforeEach(async () => {
    const module = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [{ provide: UsersService, useValue: users }],
    }).compile();
    controller = module.get(UsersController);
  });
  it('GET /users/me returns the caller profile', async () => {
    users.findById.mockResolvedValue({ id: regularUser.id });
    await controller.me(regularUser);
    expect(users.findById).toHaveBeenCalledWith(regularUser.id);
  });
  it('GET /users delegates with pagination', async () => {
    users.findAll.mockResolvedValue({ data: [], meta: {} });
    await controller.findAll({ page: 1, limit: 10 });
    expect(users.findAll).toHaveBeenCalledWith({ page: 1, limit: 10 });
  });
  it('GET /users/:id delegates', async () => {
    users.findById.mockResolvedValue({ id: adminUser.id });
    await controller.findOne(adminUser.id);
    expect(users.findById).toHaveBeenCalledWith(adminUser.id);
  });
  it('restricts list and detail routes to ADMIN via @Roles metadata', () => {
    const reflector = new Reflector();
    expect(reflector.get<Role[]>(ROLES_KEY, controller.findAll)).toEqual([Role.ADMIN]);
    expect(reflector.get<Role[]>(ROLES_KEY, controller.findOne)).toEqual([Role.ADMIN]);
    expect(reflector.get<Role[]>(ROLES_KEY, controller.me)).toBeUndefined();
  });
});
