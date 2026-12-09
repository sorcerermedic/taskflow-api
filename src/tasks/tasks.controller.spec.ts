import { Test } from '@nestjs/testing';
import { makeTask, PROJECT_ID, regularUser, TASK_ID } from '../testing/fixtures';
import type { TaskQueryDto } from './dto';
import { TasksController } from './tasks.controller';
import { TasksService } from './tasks.service';
describe('TasksController', () => {
  const tasks = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };
  let controller: TasksController;
  beforeEach(async () => {
    const module = await Test.createTestingModule({
      controllers: [TasksController],
      providers: [{ provide: TasksService, useValue: tasks }],
    }).compile();
    controller = module.get(TasksController);
  });
  it('forwards user, projectId and taskId to the service', async () => {
    tasks.create.mockResolvedValue(makeTask());
    tasks.findAll.mockResolvedValue({ data: [], meta: {} });
    tasks.findOne.mockResolvedValue(makeTask());
    tasks.update.mockResolvedValue(makeTask());
    tasks.remove.mockResolvedValue(undefined);
    const q = { page: 1, limit: 20, sortBy: 'createdAt', order: 'desc' } as TaskQueryDto;
    await controller.create(regularUser, PROJECT_ID, { title: 't' });
    await controller.findAll(regularUser, PROJECT_ID, q);
    await controller.findOne(regularUser, PROJECT_ID, TASK_ID);
    await controller.update(regularUser, PROJECT_ID, TASK_ID, { title: 'u' });
    await controller.remove(regularUser, PROJECT_ID, TASK_ID);
    expect(tasks.create).toHaveBeenCalledWith(regularUser, PROJECT_ID, { title: 't' });
    expect(tasks.findAll).toHaveBeenCalledWith(regularUser, PROJECT_ID, q);
    expect(tasks.findOne).toHaveBeenCalledWith(regularUser, PROJECT_ID, TASK_ID);
    expect(tasks.update).toHaveBeenCalledWith(regularUser, PROJECT_ID, TASK_ID, { title: 'u' });
    expect(tasks.remove).toHaveBeenCalledWith(regularUser, PROJECT_ID, TASK_ID);
  });
});
