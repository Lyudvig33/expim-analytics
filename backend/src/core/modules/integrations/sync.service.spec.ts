import { TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { rub } from '@core/helpers';
import { Marketplace } from '@core/enums';
import { Expense, Sale } from '@core/entities';
import { createTestApp } from '@core/testing/test-app';
import { AnalyticsService } from '@core/modules/analytics';
import { SyncService } from './sync.service';

describe('SyncService', () => {
  let app: TestingModule;
  let sync: SyncService;

  beforeEach(async () => {
    ({ moduleRef: app } = await createTestApp());
    sync = app.get(SyncService);
  });
  afterEach(() => app.close());

  it('is idempotent: the same Ozon operations received twice are stored once', async () => {
    const first = await sync.sync(Marketplace.OZON, '2026-12-01', '2026-12-31');
    // OZ-0001 is already known; OZ-0004 is new and comes twice in the payload.
    expect(first).toMatchObject({ received: 3, inserted: 1, unchanged: 2 });

    const second = await sync.sync(Marketplace.OZON, '2026-12-01', '2026-12-31');
    expect(second).toMatchObject({ inserted: 0, updated: 0, unchanged: 3 });

    const ds = app.get(DataSource);
    expect(await ds.getRepository(Sale).count()).toBe(4);
  });

  it('applies back-dated WB corrections and returns to past figures', async () => {
    const r = await sync.sync(Marketplace.WB, '2026-12-01', '2026-12-31');
    expect(r).toMatchObject({ inserted: 1, updated: 1 }); // the return; logistics 50 → 70

    const ds = app.get(DataSource);
    const logistics = await ds.getRepository(Expense).findOneBy({ externalId: 'WB-0002:logistics' });
    expect(logistics.amount).toBe(rub(70));

    // The WB sale of 06.12 is fully returned: no revenue, no cost, unit back in stock.
    const s = await app.get(AnalyticsService).summary({ marketplace: Marketplace.WB });
    expect(s.revenue).toBe(0);
    expect(s.cogs).toBe(0);
    expect(s.expenses).toBe(rub(150 + 70 + 100));
  });
});
