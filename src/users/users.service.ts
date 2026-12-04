import { Injectable, NotFoundException } from '@nestjs/common';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import type { Paginated } from '../common/interfaces/paginated.interface';
import { paginate, toSkipTake } from '../common/utils/pagination.util';
import { PrismaService } from '../prisma/prisma.service';
import type { UserResponseDto } from './dto/user-response.dto';
const USER_SELECT = { id: true, email: true, role: true, createdAt: true } as const;
@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}
  async findAll(query: PaginationQueryDto): Promise<Paginated<UserResponseDto>> {
    const { skip, take } = toSkipTake(query.page, query.limit);
    const [data, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({ select: USER_SELECT, orderBy: { createdAt: 'asc' }, skip, take }),
      this.prisma.user.count(),
    ]);
    return paginate(data, query.page, query.limit, total);
  }
  async findById(id: string): Promise<UserResponseDto> {
    const user = await this.prisma.user.findUnique({ where: { id }, select: USER_SELECT });
    if (!user) throw new NotFoundException(`User ${id} not found`);
    return user;
  }
}
