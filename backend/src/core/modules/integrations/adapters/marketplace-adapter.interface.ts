import { ExpenseType, Marketplace } from '@core/enums';

/**
 * The one shape the core understands. Each marketplace adapter turns its own API
 * (Ozon postings + finance, WB reportDetailByPeriod) into these operations, so
 * the core never knows marketplace field names and a new channel is a new adapter.
 */
export type NormalizedOperation =
  | {
      kind: 'sale';
      externalId: string;
      date: string;
      offerId: string;
      quantity: number;
      unitPrice: number; // kopecks
      costs: { type: ExpenseType; amount: number }[]; // kopecks
    }
  | {
      kind: 'return';
      externalId: string;
      saleExternalId: string;
      date: string;
      quantity: number;
    };

export interface MarketplaceAdapter {
  readonly marketplace: Marketplace;
  /** Raw payload as received, kept for hashing and audit. */
  fetchRaw(from: string, to: string): Promise<unknown>;
  normalize(raw: unknown): NormalizedOperation[];
}

export const MARKETPLACE_ADAPTERS = Symbol('MARKETPLACE_ADAPTERS');
