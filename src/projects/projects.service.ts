import { Injectable, NotFoundException } from '@nestjs/common';
import { type Prisma, type Project, Role } from '@prisma/client';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import type { Paginated } from '../common/interfaces/paginated.interface';
import { paginate, toSkipTake } from '../common/utils/pagination.util';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateProjectDto, UpdateProjectDto } from './dto';
@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}
  create(user: AuthenticatedUser, dto: CreateProjectDto): Promise<Project> {
    return this.prisma.project.create({
      data: { name: dto.name, description: dto.description, ownerId: user.id },
    });
  }
  async findAll(user: AuthenticatedUser, query: PaginationQueryDto): Promise<Paginated<Project>> {
    const where = ProjectsService.scopeFor(user);
    const { skip, take } = toSkipTake(query.page, query.limit);
    const [data, total] = await this.prisma.$transaction([
      this.prisma.project.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take }),
      this.prisma.project.count({ where }),
    ]);
    return paginate(data, query.page, query.limit, total);
  }
  async findOne(user: AuthenticatedUser, id: string): Promise<Project> {
    const project = await this.prisma.project.findFirst({
      where: { id, ...ProjectsService.scopeFor(user) },
    });
    if (!project) throw new NotFoundException(`Project ${id} not found`);
    return project;
  }
  async update(user: AuthenticatedUser, id: string, dto: UpdateProjectDto): Promise<Project> {
    await this.findOne(user, id);
    return this.prisma.project.update({ where: { id }, data: dto });
  }
  async remove(user: AuthenticatedUser, id: string): Promise<void> {
    await this.findOne(user, id);
    await this.prisma.project.delete({ where: { id } });
  }
  static scopeFor(user: AuthenticatedUser): Prisma.ProjectWhereInput {
    return user.role === Role.ADMIN ? {} : { ownerId: user.id };
  }
}
