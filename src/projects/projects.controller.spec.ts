import { Test } from '@nestjs/testing';
import { makeProject, PROJECT_ID, regularUser } from '../testing/fixtures';
import { ProjectsController } from './projects.controller';
import { ProjectsService } from './projects.service';
describe('ProjectsController', () => {
  const projects = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };
  let controller: ProjectsController;
  beforeEach(async () => {
    const module = await Test.createTestingModule({
      controllers: [ProjectsController],
      providers: [{ provide: ProjectsService, useValue: projects }],
    }).compile();
    controller = module.get(ProjectsController);
  });
  it('passes the current user to every service call', async () => {
    projects.create.mockResolvedValue(makeProject());
    projects.findAll.mockResolvedValue({ data: [], meta: {} });
    projects.findOne.mockResolvedValue(makeProject());
    projects.update.mockResolvedValue(makeProject());
    projects.remove.mockResolvedValue(undefined);
    await controller.create(regularUser, { name: 'n' });
    await controller.findAll(regularUser, { page: 1, limit: 5 });
    await controller.findOne(regularUser, PROJECT_ID);
    await controller.update(regularUser, PROJECT_ID, { description: 'd' });
    await controller.remove(regularUser, PROJECT_ID);
    expect(projects.create).toHaveBeenCalledWith(regularUser, { name: 'n' });
    expect(projects.findAll).toHaveBeenCalledWith(regularUser, { page: 1, limit: 5 });
    expect(projects.findOne).toHaveBeenCalledWith(regularUser, PROJECT_ID);
    expect(projects.update).toHaveBeenCalledWith(regularUser, PROJECT_ID, { description: 'd' });
    expect(projects.remove).toHaveBeenCalledWith(regularUser, PROJECT_ID);
  });
});
