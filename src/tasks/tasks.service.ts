import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma, Task } from '@prisma/client';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import type { Paginated } from '../common/interfaces/paginated.interface';
import { paginate, toSkipTake } from '../common/utils/pagination.util';
import { PrismaService } from '../prisma/prisma.service';
import { ProjectsService } from '../projects/projects.service';
import type { CreateTaskDto, TaskQueryDto, UpdateTaskDto } from './dto';
@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projects: ProjectsService,
  ) {}
  async create(user: AuthenticatedUser, projectId: string, dto: CreateTaskDto): Promise<Task> {
    await this.projects.findOne(user, projectId);
    return this.prisma.task.create({
      data: {
        title: dto.title,
        description: dto.description,
        status: dto.status,
        priority: dto.priority,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        projectId,
      },
    });
  }
  async findAll(
    user: AuthenticatedUser,
    projectId: string,
    query: TaskQueryDto,
  ): Promise<Paginated<Task>> {
    await this.projects.findOne(user, projectId);
    const where = TasksService.buildWhere(projectId, query);
    const { skip, take } = toSkipTake(query.page, query.limit);
    const [data, total] = await this.prisma.$transaction([
      this.prisma.task.findMany({ where, orderBy: TasksService.buildOrderBy(query), skip, take }),
      this.prisma.task.count({ where }),
    ]);
    return paginate(data, query.page, query.limit, total);
  }
  async findOne(user: AuthenticatedUser, projectId: string, taskId: string): Promise<Task> {
    await this.projects.findOne(user, projectId);
    const task = await this.prisma.task.findFirst({ where: { id: taskId, projectId } });
    if (!task) throw new NotFoundException(`Task ${taskId} not found`);
    return task;
  }
  async update(
    user: AuthenticatedUser,
    projectId: string,
    taskId: string,
    dto: UpdateTaskDto,
  ): Promise<Task> {
    await this.findOne(user, projectId, taskId);
    const data: Prisma.TaskUpdateInput = {
      title: dto.title,
      description: dto.description,
      status: dto.status,
      priority: dto.priority,
    };
    if (dto.dueDate !== undefined) data.dueDate = dto.dueDate ? new Date(dto.dueDate) : null;
    return this.prisma.task.update({ where: { id: taskId }, data });
  }
  async remove(user: AuthenticatedUser, projectId: string, taskId: string): Promise<void> {
    await this.findOne(user, projectId, taskId);
    await this.prisma.task.delete({ where: { id: taskId } });
  }
  static buildWhere(projectId: string, query: TaskQueryDto): Prisma.TaskWhereInput {
    return {
      projectId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.priority ? { priority: query.priority } : {}),
    };
  }
  static buildOrderBy(query: TaskQueryDto): Prisma.TaskOrderByWithRelationInput[] {
    const primary: Prisma.TaskOrderByWithRelationInput =
      query.sortBy === 'dueDate'
        ? { dueDate: { sort: query.order, nulls: 'last' } }
        : { [query.sortBy]: query.order };
    return [primary, { id: 'asc' }];
  }
}
