import { TestingModule } from '@nestjs/testing';
import { rub } from '@core/helpers';
import { Marketplace } from '@core/enums';
import { createTestApp } from '@core/testing/test-app';
import { InventoryService } from '@core/modules/inventory';
import { PurchasesService } from '@core/modules/purchases';
import { SalesService } from '@core/modules/sales';
import { AnalyticsService } from './analytics.service';

describe('AnalyticsService on the assignment data', () => {
  let app: TestingModule;
  let ids: Record<string, string>;
  let analytics: AnalyticsService;

  beforeEach(async () => {
    ({ moduleRef: app, ids } = await createTestApp());
    analytics = app.get(AnalyticsService);
  });
  afterEach(() => app.close());

  it('computes revenue, FIFO cost, expenses, profit, margin and stock', async () => {
    const s = await analytics.summary({});
    expect(s.revenue).toBe(rub(6900)); // 2×1500 + 1×1500 + 2×1200
    expect(s.cogs).toBe(rub(4000)); // A: 800+1000, 1000; B: 2×600
    expect(s.expenses).toBe(rub(1290)); // 550 + 300 + 440
    expect(s.profit).toBe(rub(1610));
    expect(s.margin).toBe(23.3);
    expect(s.inventory).toEqual({ quantity: 4, value: rub(2800) }); // A 1×1000 + B 3×600
    expect(s.warnings).toEqual([]);
  });

  it('splits profit by product and marketplace consistently', async () => {
    const byProduct = await analytics.byProduct({});
    const a = byProduct.find((r) => r.productName === 'Product A');
    const b = byProduct.find((r) => r.productName === 'Product B');
    expect(a).toMatchObject({ revenue: rub(4500), cogs: rub(2800), expenses: rub(850), profit: rub(850) });
    expect(b).toMatchObject({ revenue: rub(2400), cogs: rub(1200), expenses: rub(440), profit: rub(760) });

    const byMp = await analytics.byMarketplace({});
    const ozon = byMp.find((r) => r.marketplace === Marketplace.OZON);
    const wb = byMp.find((r) => r.marketplace === Marketplace.WB);
    expect(ozon.profit).toBe(rub(5400 - 3000 - 990));
    expect(wb.profit).toBe(rub(1500 - 1000 - 300));
    expect(ozon.profit + wb.profit).toBe(rub(1610));
  });

  it('filters by period, and the drill-down adds up to the summary', async () => {
    const dec5 = await analytics.summary({ from: '2026-12-05', to: '2026-12-05' });
    expect(dec5.revenue).toBe(rub(3000));
    expect(dec5.cogs).toBe(rub(1800));

    const d = await analytics.drilldown({});
    expect(d.totals.profit).toBe(rub(1610));
    const ozonA = d.sales.find((s) => s.date === '2026-12-05');
    expect(ozonA.lots.map((l) => l.unitCost)).toEqual([rub(800), rub(1000)]);
  });

  it('recalculates everything after a new receipt and sale', async () => {
    await app.get(PurchasesService).create({
      date: '2026-12-08', productId: ids['SKU-A'], quantity: 2, unitCost: rub(900),
    });
    await app.get(SalesService).create({
      date: '2026-12-09', marketplace: Marketplace.WB, productId: ids['SKU-A'],
      quantity: 2, unitPrice: rub(1600), commission: rub(160),
    });
    // FIFO: the last A unit at 1000 goes first, then one of the new lot at 900.
    const s = await analytics.summary({});
    expect(s.revenue).toBe(rub(6900 + 3200));
    expect(s.cogs).toBe(rub(4000 + 1000 + 900));
    expect(s.expenses).toBe(rub(1290 + 160));
    expect(s.inventory.value).toBe(rub(900 + 1800));

    const stock = await app.get(InventoryService).stock();
    expect(stock.find((r) => r.sku === 'SKU-A').quantity).toBe(1);
  });

  it('flags sales that stock cannot cover instead of costing them at zero', async () => {
    await app.get(SalesService).create({
      date: '2026-12-10', marketplace: Marketplace.OZON, productId: ids['SKU-B'],
      quantity: 5, unitPrice: rub(1200),
    });
    const s = await analytics.summary({});
    expect(s.warnings).toHaveLength(1);
    expect(s.warnings[0]).toMatchObject({ uncovered: 2, productName: 'Product B' });
  });
});
