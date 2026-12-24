import dayjs from 'dayjs';
import type { ExpenseType, Marketplace, Metric } from '../services/analytics/entities';

/** Money arrives in kopecks. */
export const money = (kopecks: number) =>
  `${(kopecks / 100).toLocaleString('en-US', { maximumFractionDigits: 2 })} ₽`;

export const percent = (v: number) => `${v.toLocaleString('en-US')}%`;

export const date = (iso: string) => dayjs(iso).format('MMM D, YYYY');

export const MARKETPLACE_LABEL: Record<Marketplace, string> = { ozon: 'Ozon', wb: 'Wildberries' };

export const EXPENSE_LABEL: Record<ExpenseType, string> = {
  commission: 'Commission',
  logistics: 'Logistics',
  advertising: 'Advertising',
  storage: 'Storage',
  other: 'Other',
};

export const METRIC_LABEL: Record<Metric, string> = {
  revenue: 'Revenue',
  cogs: 'Cost of goods (FIFO)',
  expenses: 'Marketplace fees',
  profit: 'Profit',
};

/** Categorical slots 1–2 of the validated palette; colour follows the marketplace. */
export const MARKETPLACE_COLOR: Record<Marketplace, string> = { ozon: '#257de0', wb: '#f47230' };
export const SERIES_COLOR = '#257de0';
