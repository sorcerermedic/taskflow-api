import { ApiProperty } from '@nestjs/swagger';
import { Role } from '@prisma/client';
export class UserResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;
  @ApiProperty({ example: 'jane@example.com' })
  email!: string;
  @ApiProperty({ enum: Role, example: Role.USER })
  role!: Role;
  @ApiProperty()
  createdAt!: Date;
}
