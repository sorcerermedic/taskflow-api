import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import type { Paginated } from '../common/interfaces/paginated.interface';
import { UserResponseDto } from './dto/user-response.dto';
import { UsersService } from './users.service';
@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}
  @Get('me')
  @ApiOperation({ summary: 'Profile of the authenticated user' })
  @ApiOkResponse({ type: UserResponseDto })
  me(
    @CurrentUser()
    user: AuthenticatedUser,
  ): Promise<UserResponseDto> {
    return this.users.findById(user.id);
  }
  @Get()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'List all users (ADMIN only)' })
  @ApiOkResponse({ type: [UserResponseDto] })
  @ApiForbiddenResponse({ description: 'Requires ADMIN role' })
  findAll(
    @Query()
    query: PaginationQueryDto,
  ): Promise<Paginated<UserResponseDto>> {
    return this.users.findAll(query);
  }
  @Get(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Get a user by id (ADMIN only)' })
  @ApiOkResponse({ type: UserResponseDto })
  findOne(
    @Param('id', ParseUUIDPipe)
    id: string,
  ): Promise<UserResponseDto> {
    return this.users.findById(id);
  }
}
