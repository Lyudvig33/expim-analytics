import { Injectable } from '@nestjs/common';
import { ExpenseType, Marketplace } from '@core/enums';
import { rub } from '@core/helpers';
import {
  MarketplaceAdapter,
  NormalizedOperation,
} from './marketplace-adapter.interface';
import { readFileSync } from 'fs';
import { join } from 'path';

interface OzonPosting {
  posting_number: string;
  status: string;
  in_process_at: string;
  products: { offer_id: string; quantity: number; price: string }[];
  financial_data?: {
    products: {
      commission_amount: number;
      item_services?: Record<string, number>;
    }[];
  };
}

/**
 * Ozon Seller API. In production fetchRaw calls POST /v3/posting/fbs/list (+ /fbo)
 * with Client-Id / Api-Key, paginated by offset; here it returns a recorded mock.
 */
@Injectable()
export class OzonAdapter implements MarketplaceAdapter {
  readonly marketplace = Marketplace.OZON;

  async fetchRaw(): Promise<unknown> {
    return JSON.parse(
      readFileSync(join(__dirname, '..', 'mocks', 'ozon-postings.json'), 'utf-8'),
    );
  }

  normalize(raw: { result: OzonPosting[] }): NormalizedOperation[] {
    return raw.result
      .filter((p) => p.status === 'delivered')
      .flatMap((p) =>
        p.products.map((item, i) => {
          const fin = p.financial_data?.products?.[i];
          const logistics = Object.values(fin?.item_services ?? {}).reduce(
            (s, v) => s + Math.abs(v),
            0,
          );
          return {
            kind: 'sale' as const,
            externalId:
              p.products.length > 1 ? `${p.posting_number}:${i}` : p.posting_number,
            date: p.in_process_at.slice(0, 10),
            offerId: item.offer_id,
            quantity: item.quantity,
            unitPrice: rub(parseFloat(item.price)),
            costs: [
              { type: ExpenseType.COMMISSION, amount: rub(Math.abs(fin?.commission_amount ?? 0)) },
              { type: ExpenseType.LOGISTICS, amount: rub(logistics) },
            ],
          };
        }),
      );
  }
}
