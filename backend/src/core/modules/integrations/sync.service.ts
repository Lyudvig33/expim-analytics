import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { createHash } from 'crypto';
import { DataSource, EntityManager } from 'typeorm';
import {
  Expense,
  ImportBatch,
  MarketplaceProduct,
  Sale,
  SaleReturn,
} from '@core/entities';
import { ImportStatus, Marketplace, OperationSource } from '@core/enums';
import { InventoryService } from '@core/modules/inventory';
import {
  MARKETPLACE_ADAPTERS,
  MarketplaceAdapter,
  NormalizedOperation,
} from './adapters/marketplace-adapter.interface';

export interface SyncResult {
  batchId: string;
  received: number;
  inserted: number;
  updated: number;
  unchanged: number;
  unmapped: string[];
}

const SOURCE: Record<Marketplace, OperationSource> = {
  [Marketplace.OZON]: OperationSource.OZON_API,
  [Marketplace.WB]: OperationSource.WB_API,
};

/**
 * Pulls a period from a marketplace and upserts it by external id:
 *  - the same operation received twice changes nothing (idempotent);
 *  - a changed operation (back-dated correction) is updated in place;
 *  - FIFO is rebuilt for every touched product, so figures for past periods follow.
 * Every run is logged in import_batches for completeness checks.
 */
@Injectable()
export class SyncService {
  private readonly logger = new Logger(SyncService.name);

  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    @Inject(MARKETPLACE_ADAPTERS)
    private readonly adapters: MarketplaceAdapter[],
    private readonly inventoryService: InventoryService,
  ) {}

  async sync(marketplace: Marketplace, from: string, to: string): Promise<SyncResult> {
    const adapter = this.adapters.find((a) => a.marketplace === marketplace);
    if (!adapter) throw new BadRequestException('err_unknown_marketplace');

    const batch = await this.dataSource.getRepository(ImportBatch).save({
      marketplace,
      periodFrom: from,
      periodTo: to,
      status: ImportStatus.RUNNING,
    });

    try {
      const raw = await adapter.fetchRaw(from, to);
      const ops = adapter
        .normalize(raw)
        .filter((o) => o.date >= from && o.date <= to);
      const result = await this.dataSource.transaction((em) =>
        this.apply(em, marketplace, ops),
      );
      await this.dataSource.getRepository(ImportBatch).update(batch.id, {
        status: ImportStatus.SUCCESS,
        receivedCount: ops.length,
        insertedCount: result.inserted,
        updatedCount: result.updated,
        payloadHash: createHash('sha256').update(JSON.stringify(raw)).digest('hex'),
      });
      return { batchId: batch.id, received: ops.length, ...result };
    } catch (e) {
      await this.dataSource
        .getRepository(ImportBatch)
        .update(batch.id, { status: ImportStatus.FAILED, error: String(e) });
      this.logger.error(`Sync ${marketplace} failed: ${e}`);
      throw e;
    }
  }

  private async apply(
    em: EntityManager,
    marketplace: Marketplace,
    ops: NormalizedOperation[],
  ) {
    const source = SOURCE[marketplace];
    const touched = new Set<string>();
    const unmapped = new Set<string>();
    let inserted = 0;
    let updated = 0;
    let unchanged = 0;
    const count = (r: 'inserted' | 'updated' | 'unchanged') =>
      r === 'inserted' ? inserted++ : r === 'updated' ? updated++ : unchanged++;

    for (const op of ops) {
      if (op.kind === 'sale') {
        const mapping = await em.findOne(MarketplaceProduct, {
          where: { marketplace, externalId: op.offerId },
        });
        if (!mapping) {
          unmapped.add(op.offerId);
          continue;
        }
        const fields = {
          date: op.date,
          productId: mapping.productId,
          quantity: op.quantity,
          unitPrice: op.unitPrice,
        };
        const existing = await em.findOne(Sale, {
          where: { marketplace, externalId: op.externalId },
        });
        let sale: Sale;
        let outcome: 'inserted' | 'updated' | 'unchanged';
        if (!existing) {
          sale = await em.save(Sale, { ...fields, marketplace, externalId: op.externalId, source });
          outcome = 'inserted';
        } else if (differs(existing, fields)) {
          touched.add(existing.productId); // the old product loses the sale
          sale = await em.save(Sale, { ...existing, ...fields });
          outcome = 'updated';
        } else {
          sale = existing;
          outcome = 'unchanged';
        }

        for (const cost of op.costs) {
          const externalId = `${op.externalId}:${cost.type}`;
          const exp = await em.findOne(Expense, { where: { marketplace, externalId } });
          const values = {
            date: op.date,
            amount: cost.amount,
            productId: sale.productId,
            saleId: sale.id,
            type: cost.type,
          };
          if (!exp) {
            if (cost.amount === 0) continue;
            await em.save(Expense, { ...values, marketplace, externalId, source });
            if (outcome === 'unchanged') outcome = 'updated';
          } else if (differs(exp, values)) {
            await em.save(Expense, { ...exp, ...values });
            if (outcome === 'unchanged') outcome = 'updated';
          }
        }
        count(outcome);
        touched.add(sale.productId);
      } else {
        const sale = await em.findOne(Sale, {
          where: { marketplace, externalId: op.saleExternalId },
        });
        if (!sale) {
          unmapped.add(`sale:${op.saleExternalId}`);
          continue;
        }
        const existing = await em.findOne(SaleReturn, {
          where: { externalId: op.externalId },
        });
        const values = { date: op.date, quantity: op.quantity, saleId: sale.id };
        if (!existing) {
          await em.save(SaleReturn, { ...values, externalId: op.externalId });
          count('inserted');
        } else if (differs(existing, values)) {
          await em.save(SaleReturn, { ...existing, ...values });
          count('updated');
        } else count('unchanged');
        touched.add(sale.productId);
      }
    }

    await this.inventoryService.recalculate([...touched], em);
    return { inserted, updated, unchanged, unmapped: [...unmapped] };
  }
}

const differs = (row: object, values: Record<string, unknown>) =>
  Object.entries(values).some(([k, v]) => row[k] !== v);
