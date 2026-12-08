import { validateEnv } from './env.validation';
const valid = {
  DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
  JWT_ACCESS_SECRET: 'access-secret-that-is-long-enough',
  JWT_REFRESH_SECRET: 'refresh-secret-that-is-long-enough',
};
describe('validateEnv', () => {
  it('applies defaults and coerces numeric strings', () => {
    const env = validateEnv({ ...valid, PORT: '8080', THROTTLE_LIMIT: '3' });
    expect(env.PORT).toBe(8080);
    expect(env.THROTTLE_LIMIT).toBe(3);
    expect(env.NODE_ENV).toBe('development');
    expect(env.JWT_ACCESS_TTL).toBe(900);
    expect(env.BCRYPT_ROUNDS).toBe(10);
  });
  it('rejects missing required variables with a descriptive message', () => {
    expect(() => validateEnv({ JWT_ACCESS_SECRET: valid.JWT_ACCESS_SECRET })).toThrow(
      /DATABASE_URL/,
    );
  });
  it('rejects short secrets and out-of-range values', () => {
    expect(() => validateEnv({ ...valid, JWT_ACCESS_SECRET: 'short' })).toThrow(
      /JWT_ACCESS_SECRET/,
    );
    expect(() => validateEnv({ ...valid, PORT: '70000' })).toThrow(/PORT/);
    expect(() => validateEnv({ ...valid, NODE_ENV: 'staging' })).toThrow(/NODE_ENV/);
  });
});
