import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Role } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { AppConfigService } from '../config/app-config.service';
import type { AccessTokenPayload, RefreshTokenPayload } from './interfaces/jwt-payload.interface';
export interface IssuedRefreshToken {
  token: string;
  jti: string;
  expiresAt: Date;
}
@Injectable()
export class TokenService {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: AppConfigService,
  ) {}
  signAccessToken(user: { id: string; email: string; role: Role }): string {
    const payload: AccessTokenPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      type: 'access',
    };
    return this.jwt.sign(payload, {
      secret: this.config.jwtAccessSecret,
      expiresIn: this.config.jwtAccessTtl,
    });
  }
  signRefreshToken(userId: string): IssuedRefreshToken {
    const jti = randomUUID();
    const payload: RefreshTokenPayload = { sub: userId, jti, type: 'refresh' };
    const ttl = this.config.jwtRefreshTtl;
    const token = this.jwt.sign(payload, { secret: this.config.jwtRefreshSecret, expiresIn: ttl });
    return { token, jti, expiresAt: new Date(Date.now() + ttl * 1000) };
  }
  verifyRefreshToken(token: string): RefreshTokenPayload | null {
    try {
      const payload = this.jwt.verify<RefreshTokenPayload>(token, {
        secret: this.config.jwtRefreshSecret,
      });
      return payload.type === 'refresh' && typeof payload.sub === 'string' ? payload : null;
    } catch {
      return null;
    }
  }
}
