import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import type { Paginated } from '../common/interfaces/paginated.interface';
import { CreateProjectDto, ProjectResponseDto, UpdateProjectDto } from './dto';
import { ProjectsService } from './projects.service';
@ApiTags('projects')
@ApiBearerAuth()
@Controller('projects')
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}
  @Post()
  @ApiOperation({ summary: 'Create a project owned by the current user' })
  @ApiCreatedResponse({ type: ProjectResponseDto })
  @ApiConflictResponse({ description: 'You already have a project with this name' })
  create(
    @CurrentUser()
    user: AuthenticatedUser,
    @Body()
    dto: CreateProjectDto,
  ): Promise<ProjectResponseDto> {
    return this.projects.create(user, dto);
  }
  @Get()
  @ApiOperation({ summary: 'List projects visible to the current user (paginated)' })
  @ApiOkResponse({ type: [ProjectResponseDto] })
  findAll(
    @CurrentUser()
    user: AuthenticatedUser,
    @Query()
    query: PaginationQueryDto,
  ): Promise<Paginated<ProjectResponseDto>> {
    return this.projects.findAll(user, query);
  }
  @Get(':id')
  @ApiOperation({ summary: 'Get a single project' })
  @ApiOkResponse({ type: ProjectResponseDto })
  @ApiNotFoundResponse()
  findOne(
    @CurrentUser()
    user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe)
    id: string,
  ): Promise<ProjectResponseDto> {
    return this.projects.findOne(user, id);
  }
  @Patch(':id')
  @ApiOperation({ summary: 'Update a project' })
  @ApiOkResponse({ type: ProjectResponseDto })
  @ApiNotFoundResponse()
  update(
    @CurrentUser()
    user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe)
    id: string,
    @Body()
    dto: UpdateProjectDto,
  ): Promise<ProjectResponseDto> {
    return this.projects.update(user, id, dto);
  }
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a project and all of its tasks' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  remove(
    @CurrentUser()
    user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe)
    id: string,
  ): Promise<void> {
    return this.projects.remove(user, id);
  }
}
