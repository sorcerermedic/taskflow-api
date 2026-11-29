import { Body, Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { AuthService } from './auth.service';
import { AuthTokensDto, LoginDto, RefreshTokenDto, RegisterDto } from './dto';
import { UserResponseDto } from '../users/dto/user-response.dto';
@ApiTags('auth')
@ApiTooManyRequestsResponse({ description: 'Rate limit exceeded' })
@UseGuards(ThrottlerGuard)
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}
  @Public()
  @Post('register')
  @ApiOperation({ summary: 'Create a new account (role USER)' })
  @ApiCreatedResponse({ type: UserResponseDto })
  register(
    @Body()
    dto: RegisterDto,
  ): Promise<UserResponseDto> {
    return this.auth.register(dto);
  }
  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Exchange credentials for an access/refresh token pair' })
  @ApiOkResponse({ type: AuthTokensDto })
  @ApiUnauthorizedResponse({ description: 'Invalid credentials' })
  login(
    @Body()
    dto: LoginDto,
  ): Promise<AuthTokensDto> {
    return this.auth.login(dto);
  }
  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate a refresh token and get a new token pair' })
  @ApiOkResponse({ type: AuthTokensDto })
  @ApiUnauthorizedResponse({ description: 'Invalid, expired or reused refresh token' })
  refresh(
    @Body()
    dto: RefreshTokenDto,
  ): Promise<AuthTokensDto> {
    return this.auth.refresh(dto.refreshToken);
  }
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Revoke a refresh token (requires a valid access token)' })
  @ApiNoContentResponse()
  async logout(
    @CurrentUser('id')
    userId: string,
    @Body()
    dto: RefreshTokenDto,
  ): Promise<void> {
    await this.auth.logout(userId, dto.refreshToken);
  }
}
