import type { ExpenseType, Marketplace } from '../analytics/entities';

export interface Product {
  id: string;
  sku: string;
  name: string;
  marketplaceProducts: { id: string; marketplace: Marketplace; externalId: string }[];
}

export interface Purchase {
  id: string;
  date: string;
  productId: string;
  product: Product;
  quantity: number;
  unitCost: number;
  source: string;
}

export interface Sale {
  id: string;
  date: string;
  marketplace: Marketplace;
  productId: string;
  product: Product;
  quantity: number;
  unitPrice: number;
  externalId: string | null;
  source: string;
  returns: { id: string; date: string; quantity: number }[];
}

export interface Expense {
  id: string;
  date: string;
  marketplace: Marketplace;
  type: ExpenseType;
  amount: number;
  product: Product | null;
  saleId: string | null;
  source: string;
}

export interface StockRow {
  productId: string;
  sku: string;
  name: string;
  quantity: number;
  value: number;
  lots: { purchaseId: string; date: string; quantity: number; left: number; unitCost: number; value: number }[];
}

export interface ImportBatch {
  id: string;
  createdAt: string;
  marketplace: Marketplace;
  periodFrom: string;
  periodTo: string;
  status: 'running' | 'success' | 'failed';
  receivedCount: number;
  insertedCount: number;
  updatedCount: number;
  error: string | null;
}

export interface SyncResult {
  received: number;
  inserted: number;
  updated: number;
  unchanged: number;
  unmapped: string[];
}

export interface CreatePurchaseInput {
  date: string;
  productId: string;
  quantity: number;
  unitCost: number;
}

export interface CreateSaleInput {
  date: string;
  marketplace: Marketplace;
  productId: string;
  quantity: number;
  unitPrice: number;
  commission?: number;
  logistics?: number;
  advertising?: number;
}
