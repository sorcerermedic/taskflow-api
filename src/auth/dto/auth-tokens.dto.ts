import { ApiProperty } from '@nestjs/swagger';
export class AuthTokensDto {
  @ApiProperty({ description: 'Short-lived JWT used as Bearer token' })
  accessToken!: string;
  @ApiProperty({ description: 'Long-lived rotating JWT; single use' })
  refreshToken!: string;
  @ApiProperty({ example: 'Bearer' })
  tokenType = 'Bearer' as const;
  @ApiProperty({ description: 'Access token lifetime in seconds', example: 900 })
  expiresIn!: number;
}
