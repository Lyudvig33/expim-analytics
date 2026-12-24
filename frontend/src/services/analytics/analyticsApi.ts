import { api, unwrap } from '../common/api';
import type {
  AnalyticsFilter,
  Drilldown,
  ExpenseSlice,
  MarketplacePnl,
  Metric,
  PnlRow,
  ProductPnl,
  Summary,
} from './entities';

const clean = (f: AnalyticsFilter) =>
  Object.fromEntries(Object.entries(f).filter(([, v]) => v !== undefined && v !== null && v !== ''));

export const analyticsApi = api.injectEndpoints({
  endpoints: (b) => ({
    getSummary: b.query<Summary, AnalyticsFilter>({
      query: (f) => ({ url: '/analytics/summary', params: clean(f) }),
      transformResponse: unwrap<Summary>,
      providesTags: ['Analytics'],
    }),
    getPnl: b.query<PnlRow[], AnalyticsFilter>({
      query: (f) => ({ url: '/analytics/pnl', params: clean(f) }),
      transformResponse: unwrap<PnlRow[]>,
      providesTags: ['Analytics'],
    }),
    getByProduct: b.query<ProductPnl[], AnalyticsFilter>({
      query: (f) => ({ url: '/analytics/by-product', params: clean(f) }),
      transformResponse: unwrap<ProductPnl[]>,
      providesTags: ['Analytics'],
    }),
    getByMarketplace: b.query<MarketplacePnl[], AnalyticsFilter>({
      query: (f) => ({ url: '/analytics/by-marketplace', params: clean(f) }),
      transformResponse: unwrap<MarketplacePnl[]>,
      providesTags: ['Analytics'],
    }),
    getExpensesBreakdown: b.query<ExpenseSlice[], AnalyticsFilter>({
      query: (f) => ({ url: '/analytics/expenses-breakdown', params: clean(f) }),
      transformResponse: unwrap<ExpenseSlice[]>,
      providesTags: ['Analytics'],
    }),
    getDrilldown: b.query<Drilldown, AnalyticsFilter & { metric?: Metric }>({
      query: (f) => ({ url: '/analytics/drilldown', params: clean(f) }),
      transformResponse: unwrap<Drilldown>,
      providesTags: ['Analytics'],
    }),
  }),
});

export const {
  useGetSummaryQuery,
  useGetPnlQuery,
  useGetByProductQuery,
  useGetByMarketplaceQuery,
  useGetExpensesBreakdownQuery,
  useGetDrilldownQuery,
} = analyticsApi;
