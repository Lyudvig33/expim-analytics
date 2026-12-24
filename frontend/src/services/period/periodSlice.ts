import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { Marketplace } from '../analytics/entities';

/** Global filter: every page reads the same period and marketplace. */
export interface FilterState {
  from: string | null;
  to: string | null;
  marketplace: Marketplace | null;
}

const initialState: FilterState = {
  from: '2026-12-01',
  to: '2026-12-31',
  marketplace: null,
};

export const periodSlice = createSlice({
  name: 'filter',
  initialState,
  reducers: {
    setPeriod: (s, a: PayloadAction<{ from: string | null; to: string | null }>) => {
      s.from = a.payload.from;
      s.to = a.payload.to;
    },
    setMarketplace: (s, a: PayloadAction<Marketplace | null>) => {
      s.marketplace = a.payload;
    },
  },
});

export const periodActions = periodSlice.actions;
