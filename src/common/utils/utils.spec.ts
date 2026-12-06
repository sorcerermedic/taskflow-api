import { randomToken, sha256 } from './hash.util';
import { buildMeta, paginate, toSkipTake } from './pagination.util';
describe('pagination utils', () => {
  it('converts page/limit to skip/take', () => {
    expect(toSkipTake(1, 20)).toEqual({ skip: 0, take: 20 });
    expect(toSkipTake(3, 10)).toEqual({ skip: 20, take: 10 });
  });
  it('computes totalPages, including the empty case', () => {
    expect(buildMeta(1, 10, 0)).toEqual({ page: 1, limit: 10, total: 0, totalPages: 0 });
    expect(buildMeta(1, 10, 21)).toEqual({ page: 1, limit: 10, total: 21, totalPages: 3 });
  });
  it('wraps data with meta', () => {
    expect(paginate(['a'], 2, 1, 5)).toEqual({
      data: ['a'],
      meta: { page: 2, limit: 1, total: 5, totalPages: 5 },
    });
  });
});
describe('hash utils', () => {
  it('sha256 is deterministic and hex encoded', () => {
    expect(sha256('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
  it('randomToken yields distinct url-safe strings', () => {
    const a = randomToken();
    expect(a).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(a).not.toBe(randomToken());
  });
});
