import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { sha256 } from '../common/utils/hash.util';
import { createConfigMock } from '../testing/config.mock';
import { makeUser, USER_ID } from '../testing/fixtures';
import { asPrismaService, createPrismaMock, type PrismaMock } from '../testing/prisma.mock';
import { AuthService } from './auth.service';
import { TokenService } from './token.service';
describe('AuthService', () => {
  let prisma: PrismaMock;
  let tokens: TokenService;
  let service: AuthService;
  const config = createConfigMock();
  beforeEach(() => {
    prisma = createPrismaMock();
    tokens = new TokenService(new JwtService({}), config);
    service = new AuthService(asPrismaService(prisma), tokens, config);
  });
  describe('register', () => {
    it('normalizes the email, hashes the password and returns the public profile', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockImplementation(
        ({
          data,
        }: {
          data: {
            email: string;
            passwordHash: string;
          };
        }) =>
          Promise.resolve({ id: USER_ID, email: data.email, role: 'USER', createdAt: new Date() }),
      );
      const result = await service.register({
        email: '  Jane@Example.COM ',
        password: 'Passw0rd!',
      });
      expect(result.email).toBe('jane@example.com');
      expect(result).not.toHaveProperty('passwordHash');
      const { data } = prisma.user.create.mock.calls[0][0] as {
        data: {
          passwordHash: string;
        };
      };
      expect(data.passwordHash).not.toBe('Passw0rd!');
      expect(await bcrypt.compare('Passw0rd!', data.passwordHash)).toBe(true);
    });
    it('throws 409 when the email is taken', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'existing' });
      await expect(
        service.register({ email: 'a@b.c', password: 'Passw0rd!' }),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(prisma.user.create).not.toHaveBeenCalled();
    });
  });
  describe('login', () => {
    it('returns a token pair and persists the hashed refresh token', async () => {
      const passwordHash = await bcrypt.hash('Passw0rd!', 4);
      prisma.user.findUnique.mockResolvedValue(makeUser({ passwordHash }));
      prisma.refreshToken.create.mockResolvedValue({});
      const result = await service.login({ email: 'user@test.local', password: 'Passw0rd!' });
      expect(result.tokenType).toBe('Bearer');
      expect(result.expiresIn).toBe(config.jwtAccessTtl);
      expect(tokens.verifyRefreshToken(result.refreshToken)?.sub).toBe(USER_ID);
      expect(prisma.refreshToken.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ tokenHash: sha256(result.refreshToken), userId: USER_ID }),
      });
    });
    it('rejects a wrong password with 401 and never issues tokens', async () => {
      prisma.user.findUnique.mockResolvedValue(
        makeUser({ passwordHash: await bcrypt.hash('right', 4) }),
      );
      await expect(
        service.login({ email: 'user@test.local', password: 'wrong' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(prisma.refreshToken.create).not.toHaveBeenCalled();
    });
    it('rejects an unknown email with the same 401 (no user enumeration)', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(service.login({ email: 'ghost@test.local', password: 'x' })).rejects.toThrow(
        'Invalid credentials',
      );
    });
  });
  describe('refresh', () => {
    function storedFor(token: string, overrides: Record<string, unknown> = {}) {
      return {
        id: 'rt1',
        tokenHash: sha256(token),
        userId: USER_ID,
        expiresAt: new Date(Date.now() + 60000),
        revokedAt: null,
        createdAt: new Date(),
        ...overrides,
      };
    }
    it('rotates: revokes the presented token and issues a new pair', async () => {
      const { token } = tokens.signRefreshToken(USER_ID);
      prisma.refreshToken.findUnique.mockResolvedValue(storedFor(token));
      prisma.user.findUnique.mockResolvedValue(makeUser());
      prisma.refreshToken.update.mockResolvedValue({});
      prisma.refreshToken.create.mockResolvedValue({});
      const result = await service.refresh(token);
      expect(result.refreshToken).not.toBe(token);
      expect(prisma.refreshToken.update).toHaveBeenCalledWith({
        where: { id: 'rt1' },
        data: { revokedAt: expect.any(Date) },
      });
      expect(prisma.refreshToken.create).toHaveBeenCalledTimes(1);
    });
    it('rejects a token that is not in the database', async () => {
      const { token } = tokens.signRefreshToken(USER_ID);
      prisma.refreshToken.findUnique.mockResolvedValue(null);
      await expect(service.refresh(token)).rejects.toBeInstanceOf(UnauthorizedException);
    });
    it('rejects a malformed token without touching the database', async () => {
      await expect(service.refresh('garbage')).rejects.toBeInstanceOf(UnauthorizedException);
      expect(prisma.refreshToken.findUnique).not.toHaveBeenCalled();
    });
    it('treats reuse of a revoked token as theft and revokes all sessions', async () => {
      const { token } = tokens.signRefreshToken(USER_ID);
      prisma.refreshToken.findUnique.mockResolvedValue(storedFor(token, { revokedAt: new Date() }));
      prisma.refreshToken.updateMany.mockResolvedValue({ count: 3 });
      await expect(service.refresh(token)).rejects.toThrow(/reuse detected/);
      expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
        where: { userId: USER_ID, revokedAt: null },
        data: { revokedAt: expect.any(Date) },
      });
      expect(prisma.refreshToken.create).not.toHaveBeenCalled();
    });
    it('rejects a token whose database expiry has passed', async () => {
      const { token } = tokens.signRefreshToken(USER_ID);
      prisma.refreshToken.findUnique.mockResolvedValue(
        storedFor(token, { expiresAt: new Date(Date.now() - 1000) }),
      );
      await expect(service.refresh(token)).rejects.toThrow('Refresh token expired');
    });
    it('rejects a token whose owner no longer exists', async () => {
      const { token } = tokens.signRefreshToken(USER_ID);
      prisma.refreshToken.findUnique.mockResolvedValue(storedFor(token));
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(service.refresh(token)).rejects.toThrow('User no longer exists');
    });
  });
  describe('logout', () => {
    it('revokes only the matching, still-active token of that user', async () => {
      prisma.refreshToken.updateMany.mockResolvedValue({ count: 1 });
      await service.logout(USER_ID, 'some-token');
      expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
        where: { tokenHash: sha256('some-token'), userId: USER_ID, revokedAt: null },
        data: { revokedAt: expect.any(Date) },
      });
    });
  });
});
