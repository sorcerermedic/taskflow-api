import type { Paginated, PaginationMeta } from '../interfaces/paginated.interface';
export function toSkipTake(
  page: number,
  limit: number,
): {
  skip: number;
  take: number;
} {
  return { skip: (page - 1) * limit, take: limit };
}
export function buildMeta(page: number, limit: number, total: number): PaginationMeta {
  return { page, limit, total, totalPages: total === 0 ? 0 : Math.ceil(total / limit) };
}
export function paginate<T>(data: T[], page: number, limit: number, total: number): Paginated<T> {
  return { data, meta: buildMeta(page, limit, total) };
}
