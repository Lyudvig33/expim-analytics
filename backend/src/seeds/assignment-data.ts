import { DataSource } from 'typeorm';
import {
  CogsAllocation,
  Expense,
  ImportBatch,
  MarketplaceProduct,
  Product,
  Purchase,
  Sale,
  SaleReturn,
} from '@core/entities';
import { ExpenseType, Marketplace, OperationSource } from '@core/enums';
import { rub } from '@core/helpers';

/** The test data of the assignment (December 2026), money converted to kopecks. */
export const ASSIGNMENT = {
  products: [
    { sku: 'SKU-A', name: 'Product A', ozon: 'OZ-A', wb: '100500' },
    { sku: 'SKU-B', name: 'Product B', ozon: 'OZ-B', wb: '100600' },
  ],
  purchases: [
    { date: '2026-12-01', sku: 'SKU-A', quantity: 1, unitCost: rub(800) },
    { date: '2026-12-03', sku: 'SKU-A', quantity: 3, unitCost: rub(1000) },
    { date: '2026-12-04', sku: 'SKU-B', quantity: 5, unitCost: rub(600) },
  ],
  sales: [
    {
      externalId: 'OZ-0001', date: '2026-12-05', marketplace: Marketplace.OZON,
      sku: 'SKU-A', quantity: 2, unitPrice: rub(1500),
      costs: { commission: 300, logistics: 100, advertising: 150 },
    },
    {
      externalId: 'WB-0002', date: '2026-12-06', marketplace: Marketplace.WB,
      sku: 'SKU-A', quantity: 1, unitPrice: rub(1500),
      costs: { commission: 150, logistics: 50, advertising: 100 },
    },
    {
      externalId: 'OZ-0003', date: '2026-12-07', marketplace: Marketplace.OZON,
      sku: 'SKU-B', quantity: 2, unitPrice: rub(1200),
      costs: { commission: 240, logistics: 120, advertising: 80 },
    },
  ],
};

/** Wipes the operational tables and loads the assignment data. Returns sku → id. */
export async function seedAssignmentData(ds: DataSource) {
  return ds.transaction(async (em) => {
    for (const entity of [
      CogsAllocation, Expense, SaleReturn, Sale, Purchase,
      MarketplaceProduct, Product, ImportBatch,
    ]) {
      await em.createQueryBuilder().delete().from(entity).execute();
    }

    const ids: Record<string, string> = {};
    for (const p of ASSIGNMENT.products) {
      const product = await em.save(Product, { sku: p.sku, name: p.name });
      ids[p.sku] = product.id;
      await em.save(MarketplaceProduct, [
        { productId: product.id, marketplace: Marketplace.OZON, externalId: p.ozon },
        { productId: product.id, marketplace: Marketplace.WB, externalId: p.wb },
      ]);
    }
    for (const p of ASSIGNMENT.purchases) {
      await em.save(Purchase, {
        date: p.date, productId: ids[p.sku], quantity: p.quantity,
        unitCost: p.unitCost, source: OperationSource.SEED,
      });
    }
    for (const s of ASSIGNMENT.sales) {
      const sale = await em.save(Sale, {
        externalId: s.externalId, date: s.date, marketplace: s.marketplace,
        productId: ids[s.sku], quantity: s.quantity, unitPrice: s.unitPrice,
        source: OperationSource.SEED,
      });
      const costs: [ExpenseType, number][] = [
        [ExpenseType.COMMISSION, s.costs.commission],
        [ExpenseType.LOGISTICS, s.costs.logistics],
        [ExpenseType.ADVERTISING, s.costs.advertising],
      ];
      for (const [type, amount] of costs) {
        await em.save(Expense, {
          date: s.date, marketplace: s.marketplace, productId: sale.productId,
          saleId: sale.id, type, amount: rub(amount),
          externalId: `${s.externalId}:${type}`, source: OperationSource.SEED,
        });
      }
    }
    return ids;
  });
}
