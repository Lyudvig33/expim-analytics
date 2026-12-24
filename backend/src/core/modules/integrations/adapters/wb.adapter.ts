import { Injectable } from '@nestjs/common';
import { ExpenseType, Marketplace } from '@core/enums';
import { rub } from '@core/helpers';
import {
  MarketplaceAdapter,
  NormalizedOperation,
} from './marketplace-adapter.interface';
import { readFileSync } from 'fs';
import { join } from 'path';

interface WbReportRow {
  rrd_id: number;
  srid: string;
  doc_type_name: string;
  nm_id: number;
  sale_dt: string;
  quantity: number;
  retail_price_withdisc_rub: number;
  ppvz_sales_commission: number;
  delivery_rub: number;
}

/**
 * Wildberries statistics API: GET /api/v5/supplier/reportDetailByPeriod, paged by
 * rrdid. The weekly realisation report is the source of truth for money, and it
 * revises earlier days — which is why sync upserts instead of appending.
 */
const WB_RETURN = 'Возврат';

@Injectable()
export class WbAdapter implements MarketplaceAdapter {
  readonly marketplace = Marketplace.WB;

  async fetchRaw(): Promise<unknown> {
    return JSON.parse(
      readFileSync(join(__dirname, '..', 'mocks', 'wb-report-detail.json'), 'utf-8'),
    );
  }

  normalize(raw: WbReportRow[]): NormalizedOperation[] {
    return raw.map((r): NormalizedOperation => {
      const date = r.sale_dt.slice(0, 10);
      // WB sends document types in Russian: 'Продажа' (sale) / 'Возврат' (return).
      if (r.doc_type_name === WB_RETURN) {
        return {
          kind: 'return',
          externalId: `wb-return-${r.rrd_id}`,
          saleExternalId: r.srid,
          date,
          quantity: r.quantity,
        };
      }
      return {
        kind: 'sale',
        externalId: r.srid,
        date,
        offerId: String(r.nm_id),
        quantity: r.quantity,
        unitPrice: rub(r.retail_price_withdisc_rub),
        costs: [
          { type: ExpenseType.COMMISSION, amount: rub(r.ppvz_sales_commission) },
          { type: ExpenseType.LOGISTICS, amount: rub(r.delivery_rub) },
        ],
      };
    });
  }
}
