import type { PaginatedResponse } from '@visitapp/shared'

export type PageParams = { page: number; pageSize: number }

export function parsePage(page?: string, pageSize?: string, defaultSize = 20): PageParams {
  const p = Math.max(1, Number(page) || 1)
  const s = Math.min(10000, Math.max(1, Number(pageSize) || defaultSize))
  return { page: p, pageSize: s }
}

export function paginate<T>(data: T[], total: number, { page, pageSize }: PageParams): PaginatedResponse<T> {
  return { data, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) }
}
