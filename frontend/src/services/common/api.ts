import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

/** Backend envelope (same as spesen): `{ results, status, count? }`. */
export interface ApiEnvelope<T> {
  results: T;
  status: string;
  count?: number;
}

export const unwrap = <T>(raw: ApiEnvelope<T>) => raw.results;

/**
 * One API slice; domains add endpoints with injectEndpoints. A single slice lets a
 * new sale invalidate analytics, stock and lists at once — that is the automatic
 * recalculation the user sees.
 */
export const api = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({ baseUrl: '/v1' }),
  tagTypes: ['Analytics', 'Sale', 'Purchase', 'Expense', 'Product', 'Inventory', 'Import'],
  endpoints: () => ({}),
});

/** Every tag whose data depends on operations. */
export const ALL_DATA_TAGS = ['Analytics', 'Sale', 'Purchase', 'Expense', 'Inventory', 'Import'] as const;
