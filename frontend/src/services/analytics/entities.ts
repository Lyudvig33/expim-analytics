export type Marketplace = 'ozon' | 'wb';
export type ExpenseType = 'commission' | 'logistics' | 'advertising' | 'storage' | 'other';
export type Metric = 'revenue' | 'cogs' | 'expenses' | 'profit';

export interface AnalyticsFilter {
  from?: string;
  to?: string;
  marketplace?: Marketplace;
  productId?: string;
}

export interface Totals {
  units: number;
  revenue: number;
  cogs: number;
  expenses: number;
  profit: number;
  margin: number;
}

export interface Summary extends Totals {
  inventory: { quantity: number; value: number };
  warnings: { saleId: string; date: string; marketplace: Marketplace; productName: string; uncovered: number }[];
}

export interface PnlRow extends Totals {
  productId: string | null;
  productName: string | null;
  marketplace: Marketplace;
}

export interface ProductPnl extends Totals {
  productId: string | null;
  productName: string;
  breakdown: PnlRow[];
}

export interface MarketplacePnl extends Totals {
  marketplace: Marketplace;
  breakdown: PnlRow[];
}

export interface ExpenseSlice {
  marketplace: Marketplace;
  type: ExpenseType;
  amount: number;
}

export interface DrilldownSale {
  saleId: string;
  date: string;
  marketplace: Marketplace;
  productName: string;
  quantity: number;
  returned: number;
  unitPrice: number;
  revenue: number;
  cogs: number;
  expenses: number;
  profit: number;
  lots: { purchaseId: string; purchaseDate: string; quantity: number; unitCost: number; total: number }[];
  costs: { id: string; type: ExpenseType; amount: number }[];
}

export interface Drilldown {
  metric: Metric;
  totals: Totals;
  sales: DrilldownSale[];
  otherExpenses: { id: string; date: string; marketplace: Marketplace; productName: string | null; type: ExpenseType; amount: number }[];
}
