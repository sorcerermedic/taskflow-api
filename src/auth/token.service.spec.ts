import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import { createConfigMock } from '../testing/config.mock';
import { TokenService } from './token.service';
describe('TokenService', () => {
  const config = createConfigMock();
  const jwt = new JwtService({});
  const service = new TokenService(jwt, config);
  it('signs an access token carrying sub, email, role and type', () => {
    const token = service.signAccessToken({ id: 'u1', email: 'a@b.c', role: Role.USER });
    const payload = jwt.verify<Record<string, unknown>>(token, { secret: config.jwtAccessSecret });
    expect(payload).toMatchObject({ sub: 'u1', email: 'a@b.c', role: 'USER', type: 'access' });
    expect(typeof payload.exp).toBe('number');
  });
  it('signs refresh tokens with a unique jti and an expiry matching the TTL', () => {
    const before = Date.now();
    const a = service.signRefreshToken('u1');
    const b = service.signRefreshToken('u1');
    expect(a.token).not.toEqual(b.token);
    expect(a.jti).not.toEqual(b.jti);
    const expected = before + config.jwtRefreshTtl * 1000;
    expect(Math.abs(a.expiresAt.getTime() - expected)).toBeLessThan(2000);
  });
  it('verifies a refresh token it issued', () => {
    const { token, jti } = service.signRefreshToken('u1');
    expect(service.verifyRefreshToken(token)).toMatchObject({ sub: 'u1', jti, type: 'refresh' });
  });
  it('rejects garbage, tokens signed with the wrong secret and access tokens', () => {
    expect(service.verifyRefreshToken('not-a-jwt')).toBeNull();
    const forged = jwt.sign({ sub: 'u1', type: 'refresh' }, { secret: 'wrong-secret' });
    expect(service.verifyRefreshToken(forged)).toBeNull();
    const access = service.signAccessToken({ id: 'u1', email: 'a@b.c', role: Role.USER });
    expect(service.verifyRefreshToken(access)).toBeNull();
  });
  it('rejects expired refresh tokens', () => {
    const expired = jwt.sign(
      { sub: 'u1', jti: 'x', type: 'refresh' },
      { secret: config.jwtRefreshSecret, expiresIn: -10 },
    );
    expect(service.verifyRefreshToken(expired)).toBeNull();
  });
});
