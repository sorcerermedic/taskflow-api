import type { Role } from '@prisma/client';
export interface AccessTokenPayload {
  sub: string;
  email: string;
  role: Role;
  type: 'access';
}
export interface RefreshTokenPayload {
  sub: string;
  jti: string;
  type: 'refresh';
}
