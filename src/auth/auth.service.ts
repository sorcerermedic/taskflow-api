import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import type { User } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { sha256 } from '../common/utils/hash.util';
import { AppConfigService } from '../config/app-config.service';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthTokensDto, LoginDto, RegisterDto } from './dto';
import { TokenService } from './token.service';
export type PublicUser = Pick<User, 'id' | 'email' | 'role' | 'createdAt'>;
const PUBLIC_USER_SELECT = { id: true, email: true, role: true, createdAt: true } as const;
@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokenService,
    private readonly config: AppConfigService,
  ) {}
  async register(dto: RegisterDto): Promise<PublicUser> {
    const email = AuthService.normalizeEmail(dto.email);
    const existing = await this.prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) throw new ConflictException('Email is already registered');
    const passwordHash = await bcrypt.hash(dto.password, this.config.bcryptRounds);
    return this.prisma.user.create({
      data: { email, passwordHash },
      select: PUBLIC_USER_SELECT,
    });
  }
  async login(dto: LoginDto): Promise<AuthTokensDto> {
    const email = AuthService.normalizeEmail(dto.email);
    const user = await this.prisma.user.findUnique({ where: { email } });
    const hash = user?.passwordHash ?? AuthService.DUMMY_HASH;
    const valid = await bcrypt.compare(dto.password, hash);
    if (!user || !valid) throw new UnauthorizedException('Invalid credentials');
    return this.issueTokens(user);
  }
  async refresh(refreshToken: string): Promise<AuthTokensDto> {
    const payload = this.tokens.verifyRefreshToken(refreshToken);
    if (!payload) throw new UnauthorizedException('Invalid refresh token');
    const tokenHash = sha256(refreshToken);
    const stored = await this.prisma.refreshToken.findUnique({ where: { tokenHash } });
    if (!stored || stored.userId !== payload.sub) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    if (stored.revokedAt) {
      await this.revokeAllForUser(stored.userId);
      throw new UnauthorizedException('Refresh token reuse detected; all sessions revoked');
    }
    if (stored.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException('Refresh token expired');
    }
    const user = await this.prisma.user.findUnique({ where: { id: stored.userId } });
    if (!user) throw new UnauthorizedException('User no longer exists');
    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });
    return this.issueTokens(user);
  }
  async logout(userId: string, refreshToken: string): Promise<void> {
    const tokenHash = sha256(refreshToken);
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
  async revokeAllForUser(userId: string): Promise<number> {
    const result = await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return result.count;
  }
  private async issueTokens(user: User): Promise<AuthTokensDto> {
    const accessToken = this.tokens.signAccessToken(user);
    const refresh = this.tokens.signRefreshToken(user.id);
    await this.prisma.refreshToken.create({
      data: { tokenHash: sha256(refresh.token), userId: user.id, expiresAt: refresh.expiresAt },
    });
    return {
      accessToken,
      refreshToken: refresh.token,
      tokenType: 'Bearer',
      expiresIn: this.config.jwtAccessTtl,
    };
  }
  static normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }
  private static readonly DUMMY_HASH =
    '$2b$10$CwTycUXWue0Thq9StjUM0uJ8gD5aFJn5h9wEt6GmYd1gJx4sYt2xS';
}
