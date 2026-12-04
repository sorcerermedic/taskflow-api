import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerModule } from '@nestjs/throttler';
import request from 'supertest';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
describe('Auth rate limiting (HTTP)', () => {
  let app: INestApplication;
  const auth = { login: jest.fn().mockResolvedValue({ accessToken: 'a', refreshToken: 'r' }) };
  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ThrottlerModule.forRoot({ throttlers: [{ name: 'default', ttl: 60000, limit: 3 }] }),
      ],
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: auth }],
    }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));
    await app.init();
  });
  afterAll(async () => {
    await app.close();
  });
  it('returns 429 once the per-IP limit is exhausted', async () => {
    const body = { email: 'a@example.com', password: 'Passw0rd!' };
    for (let i = 0; i < 3; i++) {
      await request(app.getHttpServer()).post('/auth/login').send(body).expect(200);
    }
    const res = await request(app.getHttpServer()).post('/auth/login').send(body).expect(429);
    expect(res.headers['retry-after']).toBeDefined();
    expect(auth.login).toHaveBeenCalledTimes(3);
  });
});
