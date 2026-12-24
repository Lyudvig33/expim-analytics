import { ALL_DATA_TAGS, api, ApiEnvelope, unwrap } from '../common/api';
import type { AnalyticsFilter, Marketplace } from '../analytics/entities';
import type {
  CreatePurchaseInput,
  CreateSaleInput,
  Expense,
  ImportBatch,
  Product,
  Purchase,
  Sale,
  StockRow,
  SyncResult,
} from './entities';

const period = (f: AnalyticsFilter) =>
  Object.fromEntries(Object.entries(f).filter(([, v]) => v));

export const operationsApi = api.injectEndpoints({
  endpoints: (b) => ({
    getProducts: b.query<Product[], void>({
      query: () => '/products',
      transformResponse: unwrap<Product[]>,
      providesTags: ['Product'],
    }),
    getPurchases: b.query<Purchase[], AnalyticsFilter>({
      query: (f) => ({ url: '/purchases', params: period(f) }),
      transformResponse: (r: ApiEnvelope<Purchase[]>) => r.results,
      providesTags: ['Purchase'],
    }),
    getSales: b.query<Sale[], AnalyticsFilter>({
      query: (f) => ({ url: '/sales', params: period(f) }),
      transformResponse: (r: ApiEnvelope<Sale[]>) => r.results,
      providesTags: ['Sale'],
    }),
    getExpenses: b.query<Expense[], AnalyticsFilter>({
      query: (f) => ({ url: '/expenses', params: period(f) }),
      transformResponse: (r: ApiEnvelope<Expense[]>) => r.results,
      providesTags: ['Expense'],
    }),
    getStock: b.query<StockRow[], { asOf?: string }>({
      query: ({ asOf }) => ({ url: '/inventory', params: asOf ? { asOf } : {} }),
      transformResponse: unwrap<StockRow[]>,
      providesTags: ['Inventory'],
    }),
    getImportBatches: b.query<ImportBatch[], void>({
      query: () => '/integrations/batches',
      transformResponse: unwrap<ImportBatch[]>,
      providesTags: ['Import'],
    }),
    createPurchase: b.mutation<Purchase, CreatePurchaseInput>({
      query: (body) => ({ url: '/purchases', method: 'POST', body }),
      transformResponse: unwrap<Purchase>,
      invalidatesTags: [...ALL_DATA_TAGS],
    }),
    createSale: b.mutation<Sale, CreateSaleInput>({
      query: (body) => ({ url: '/sales', method: 'POST', body }),
      transformResponse: unwrap<Sale>,
      invalidatesTags: [...ALL_DATA_TAGS],
    }),
    createReturn: b.mutation<unknown, { saleId: string; date: string; quantity: number }>({
      query: ({ saleId, ...body }) => ({ url: `/sales/${saleId}/returns`, method: 'POST', body }),
      invalidatesTags: [...ALL_DATA_TAGS],
    }),
    syncMarketplace: b.mutation<SyncResult, { marketplace: Marketplace; from: string; to: string }>({
      query: ({ marketplace, from, to }) => ({
        url: `/integrations/${marketplace}/sync`,
        method: 'POST',
        params: { from, to },
      }),
      transformResponse: unwrap<SyncResult>,
      invalidatesTags: [...ALL_DATA_TAGS],
    }),
    resetDemo: b.mutation<unknown, void>({
      query: () => ({ url: '/demo/reset', method: 'POST' }),
      invalidatesTags: [...ALL_DATA_TAGS, 'Product'],
    }),
  }),
});

export const {
  useGetProductsQuery,
  useGetPurchasesQuery,
  useGetSalesQuery,
  useGetExpensesQuery,
  useGetStockQuery,
  useGetImportBatchesQuery,
  useCreatePurchaseMutation,
  useCreateSaleMutation,
  useCreateReturnMutation,
  useSyncMarketplaceMutation,
  useResetDemoMutation,
} = operationsApi;
