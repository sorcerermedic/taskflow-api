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
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import type { Paginated } from '../common/interfaces/paginated.interface';
import { CreateTaskDto, TaskQueryDto, TaskResponseDto, UpdateTaskDto } from './dto';
import { TasksService } from './tasks.service';
@ApiTags('tasks')
@ApiBearerAuth()
@ApiParam({ name: 'projectId', format: 'uuid' })
@ApiNotFoundResponse({ description: 'Project (or task) not found or not visible to you' })
@Controller('projects/:projectId/tasks')
export class TasksController {
  constructor(private readonly tasks: TasksService) {}
  @Post()
  @ApiOperation({ summary: 'Create a task in a project' })
  @ApiCreatedResponse({ type: TaskResponseDto })
  create(
    @CurrentUser()
    user: AuthenticatedUser,
    @Param('projectId', ParseUUIDPipe)
    projectId: string,
    @Body()
    dto: CreateTaskDto,
  ): Promise<TaskResponseDto> {
    return this.tasks.create(user, projectId, dto);
  }
  @Get()
  @ApiOperation({ summary: 'List tasks with filtering, sorting and pagination' })
  @ApiOkResponse({ type: [TaskResponseDto] })
  findAll(
    @CurrentUser()
    user: AuthenticatedUser,
    @Param('projectId', ParseUUIDPipe)
    projectId: string,
    @Query()
    query: TaskQueryDto,
  ): Promise<Paginated<TaskResponseDto>> {
    return this.tasks.findAll(user, projectId, query);
  }
  @Get(':taskId')
  @ApiOperation({ summary: 'Get a single task' })
  @ApiOkResponse({ type: TaskResponseDto })
  findOne(
    @CurrentUser()
    user: AuthenticatedUser,
    @Param('projectId', ParseUUIDPipe)
    projectId: string,
    @Param('taskId', ParseUUIDPipe)
    taskId: string,
  ): Promise<TaskResponseDto> {
    return this.tasks.findOne(user, projectId, taskId);
  }
  @Patch(':taskId')
  @ApiOperation({ summary: 'Update a task (partial)' })
  @ApiOkResponse({ type: TaskResponseDto })
  update(
    @CurrentUser()
    user: AuthenticatedUser,
    @Param('projectId', ParseUUIDPipe)
    projectId: string,
    @Param('taskId', ParseUUIDPipe)
    taskId: string,
    @Body()
    dto: UpdateTaskDto,
  ): Promise<TaskResponseDto> {
    return this.tasks.update(user, projectId, taskId, dto);
  }
  @Delete(':taskId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a task' })
  @ApiNoContentResponse()
  remove(
    @CurrentUser()
    user: AuthenticatedUser,
    @Param('projectId', ParseUUIDPipe)
    projectId: string,
    @Param('taskId', ParseUUIDPipe)
    taskId: string,
  ): Promise<void> {
    return this.tasks.remove(user, projectId, taskId);
  }
}
