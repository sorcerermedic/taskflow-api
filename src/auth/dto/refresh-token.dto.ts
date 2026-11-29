import { ApiProperty } from '@nestjs/swagger';
import { IsJWT } from 'class-validator';
export class RefreshTokenDto {
  @ApiProperty({ description: 'Refresh token previously issued by /auth/login or /auth/refresh' })
  @IsJWT()
  refreshToken!: string;
}
