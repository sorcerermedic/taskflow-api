import { NotFoundException } from '@nestjs/common';
import { TaskPriority, TaskStatus } from '@prisma/client';
import { ProjectsService } from '../projects/projects.service';
import { makeProject, makeTask, PROJECT_ID, regularUser, TASK_ID } from '../testing/fixtures';
import { asPrismaService, createPrismaMock, type PrismaMock } from '../testing/prisma.mock';
import type { TaskQueryDto } from './dto';
import { TasksService } from './tasks.service';
function query(overrides: Partial<TaskQueryDto> = {}): TaskQueryDto {
  return { page: 1, limit: 20, sortBy: 'createdAt', order: 'desc', ...overrides } as TaskQueryDto;
}
describe('TasksService', () => {
  let prisma: PrismaMock;
  let projects: ProjectsService;
  let service: TasksService;
  beforeEach(() => {
    prisma = createPrismaMock();
    projects = new ProjectsService(asPrismaService(prisma));
    service = new TasksService(asPrismaService(prisma), projects);
    prisma.project.findFirst.mockResolvedValue(makeProject());
  });
  describe('buildWhere', () => {
    it('always scopes to the project and adds only the provided filters', () => {
      expect(TasksService.buildWhere(PROJECT_ID, query())).toEqual({ projectId: PROJECT_ID });
      expect(
        TasksService.buildWhere(
          PROJECT_ID,
          query({ status: TaskStatus.DONE, priority: TaskPriority.HIGH }),
        ),
      ).toEqual({ projectId: PROJECT_ID, status: 'DONE', priority: 'HIGH' });
    });
  });
  describe('buildOrderBy', () => {
    it('sorts by the requested field with a deterministic id tie-breaker', () => {
      expect(TasksService.buildOrderBy(query({ sortBy: 'priority', order: 'asc' }))).toEqual([
        { priority: 'asc' },
        { id: 'asc' },
      ]);
    });
    it('puts tasks without a due date last when sorting by dueDate', () => {
      expect(TasksService.buildOrderBy(query({ sortBy: 'dueDate', order: 'asc' }))).toEqual([
        { dueDate: { sort: 'asc', nulls: 'last' } },
        { id: 'asc' },
      ]);
    });
  });
  it('create converts dueDate to a Date and attaches the project', async () => {
    prisma.task.create.mockResolvedValue(makeTask());
    await service.create(regularUser, PROJECT_ID, {
      title: 'T',
      priority: TaskPriority.HIGH,
      dueDate: '2026-06-01T10:00:00.000Z',
    });
    expect(prisma.task.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        title: 'T',
        priority: 'HIGH',
        projectId: PROJECT_ID,
        dueDate: new Date('2026-06-01T10:00:00.000Z'),
      }),
    });
  });
  it('create fails with 404 when the project is not visible to the caller', async () => {
    prisma.project.findFirst.mockResolvedValue(null);
    await expect(service.create(regularUser, PROJECT_ID, { title: 'T' })).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.task.create).not.toHaveBeenCalled();
  });
  it('findAll applies filters, sorting and pagination', async () => {
    prisma.task.findMany.mockResolvedValue([makeTask()]);
    prisma.task.count.mockResolvedValue(45);
    const result = await service.findAll(
      regularUser,
      PROJECT_ID,
      query({ page: 3, limit: 10, status: TaskStatus.IN_PROGRESS, sortBy: 'title', order: 'asc' }),
    );
    expect(result.meta).toEqual({ page: 3, limit: 10, total: 45, totalPages: 5 });
    expect(prisma.task.findMany).toHaveBeenCalledWith({
      where: { projectId: PROJECT_ID, status: 'IN_PROGRESS' },
      orderBy: [{ title: 'asc' }, { id: 'asc' }],
      skip: 20,
      take: 10,
    });
  });
  it('findOne returns a task belonging to the project', async () => {
    prisma.task.findFirst.mockResolvedValue(makeTask());
    await expect(service.findOne(regularUser, PROJECT_ID, TASK_ID)).resolves.toMatchObject({
      id: TASK_ID,
    });
    expect(prisma.task.findFirst).toHaveBeenCalledWith({
      where: { id: TASK_ID, projectId: PROJECT_ID },
    });
  });
  it('findOne throws 404 for a task of another project', async () => {
    prisma.task.findFirst.mockResolvedValue(null);
    await expect(service.findOne(regularUser, PROJECT_ID, TASK_ID)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
  it('update patches only provided fields and can clear dueDate with null', async () => {
    prisma.task.findFirst.mockResolvedValue(makeTask());
    prisma.task.update.mockResolvedValue(makeTask({ status: TaskStatus.DONE }));
    await service.update(regularUser, PROJECT_ID, TASK_ID, {
      status: TaskStatus.DONE,
      dueDate: null,
    });
    const { data } = prisma.task.update.mock.calls[0][0] as {
      data: Record<string, unknown>;
    };
    expect(data.status).toBe('DONE');
    expect(data.dueDate).toBeNull();
    expect(data.title).toBeUndefined();
  });
  it('update leaves dueDate untouched when it is not provided', async () => {
    prisma.task.findFirst.mockResolvedValue(makeTask());
    prisma.task.update.mockResolvedValue(makeTask());
    await service.update(regularUser, PROJECT_ID, TASK_ID, { title: 'New' });
    const { data } = prisma.task.update.mock.calls[0][0] as {
      data: Record<string, unknown>;
    };
    expect('dueDate' in data).toBe(false);
  });
  it('remove deletes after the visibility check', async () => {
    prisma.task.findFirst.mockResolvedValue(makeTask());
    prisma.task.delete.mockResolvedValue(makeTask());
    await service.remove(regularUser, PROJECT_ID, TASK_ID);
    expect(prisma.task.delete).toHaveBeenCalledWith({ where: { id: TASK_ID } });
  });
});
