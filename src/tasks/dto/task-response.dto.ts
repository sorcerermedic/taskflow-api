import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TaskPriority, TaskStatus } from '@prisma/client';
export class TaskResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;
  @ApiProperty()
  title!: string;
  @ApiPropertyOptional({ nullable: true })
  description!: string | null;
  @ApiProperty({ enum: TaskStatus })
  status!: TaskStatus;
  @ApiProperty({ enum: TaskPriority })
  priority!: TaskPriority;
  @ApiPropertyOptional({ nullable: true, format: 'date-time' })
  dueDate!: Date | null;
  @ApiProperty({ format: 'uuid' })
  projectId!: string;
  @ApiProperty()
  createdAt!: Date;
  @ApiProperty()
  updatedAt!: Date;
}
