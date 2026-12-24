import { Injectable, Logger } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, EntityManager } from 'typeorm';
import { CogsAllocation, Purchase, Sale } from '@core/entities';
import { allocateFifo } from './fifo';

export interface StockLot {
  purchaseId: string;
  date: string;
  quantity: number;
  left: number;
  unitCost: number;
  value: number;
}

export interface StockRow {
  productId: string;
  sku: string;
  name: string;
  quantity: number;
  value: number;
  lots: StockLot[];
}

@Injectable()
export class InventoryService {
  private readonly logger = new Logger(InventoryService.name);

  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  /**
   * Rebuilds FIFO allocations of the given products from scratch. Recomputing the
   * whole product (not just "the new sale") is what keeps back-dated receipts,
   * edited sales and late returns correct.
   */
  async recalculate(productIds: string[], manager?: EntityManager) {
    const run = async (em: EntityManager) => {
      for (const productId of new Set(productIds)) {
        const purchases = await em.find(Purchase, {
          where: { productId },
          order: { date: 'ASC', createdAt: 'ASC' },
        });
        const sales = await em.find(Sale, {
          where: { productId },
          relations: { returns: true },
          order: { date: 'ASC', createdAt: 'ASC' },
        });

        const { allocations, shortages } = allocateFifo(
          purchases.map((p, seq) => ({ ...p, seq })),
          sales.map((s, seq) => ({
            id: s.id,
            date: s.date,
            quantity: s.quantity,
            returned: s.returns.reduce((sum, r) => sum + r.quantity, 0),
            seq,
          })),
        );

        await em.delete(CogsAllocation, { productId });
        if (allocations.length) {
          await em.insert(
            CogsAllocation,
            allocations.map((a) => ({
              productId,
              saleId: a.saleId,
              purchaseId: a.lotId,
              quantity: a.quantity,
              unitCost: a.unitCost,
            })),
          );
        }
        if (shortages.length) {
          this.logger.warn(
            `Product ${productId}: ${shortages.length} sale(s) not covered by stock`,
          );
        }
      }
    };
    return manager ? run(manager) : this.dataSource.transaction(run);
  }

  async recalculateAll() {
    const rows: { id: string }[] = await this.dataSource.query(
      'SELECT id FROM products',
    );
    await this.recalculate(rows.map((r) => r.id));
  }

  /** Stock left at the end of `asOf`, lot by lot, valued at purchase cost. */
  async stock(asOf = '9999-12-31'): Promise<StockRow[]> {
    const [sql, params] = this.dataSource.driver.escapeQueryWithParameters(
      `SELECT p.id AS "productId", p.sku, p.name,
              pu.id AS "purchaseId", pu.date, pu.quantity, pu.unit_cost AS "unitCost",
              pu.quantity - COALESCE(SUM(a.quantity), 0) AS "left"
         FROM purchases pu
         JOIN products p ON p.id = pu.product_id
         LEFT JOIN cogs_allocations a
                ON a.purchase_id = pu.id
               AND a.sale_id IN (SELECT id FROM sales WHERE date <= :asOf)
        WHERE pu.date <= :asOf
        GROUP BY p.id, p.sku, p.name, pu.id, pu.date, pu.quantity, pu.unit_cost
        ORDER BY p.name, pu.date`,
      { asOf },
      {},
    );
    const rows = await this.dataSource.query(sql, params);

    const products = new Map<string, StockRow>();
    for (const r of rows) {
      const left = Number(r.left);
      const row =
        products.get(r.productId) ??
        products
          .set(r.productId, {
            productId: r.productId,
            sku: r.sku,
            name: r.name,
            quantity: 0,
            value: 0,
            lots: [],
          })
          .get(r.productId);
      const value = left * Number(r.unitCost);
      row.quantity += left;
      row.value += value;
      row.lots.push({
        purchaseId: r.purchaseId,
        date: r.date,
        quantity: Number(r.quantity),
        left,
        unitCost: Number(r.unitCost),
        value,
      });
    }
    return [...products.values()];
  }
}
