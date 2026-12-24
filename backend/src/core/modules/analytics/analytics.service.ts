import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Expense, Sale } from '@core/entities';
import { marginPercent, periodBounds } from '@core/helpers';
import { InventoryService } from '@core/modules/inventory';
import { AnalyticsFilterDto, DrilldownDto } from './dto';
import {
  DAILY_SQL,
  EXPENSES_BREAKDOWN_SQL,
  PNL_FACTS_SQL,
  SHORTAGES_SQL,
} from './analytics.sql';

export interface PnlRow {
  productId: string | null;
  productName: string | null;
  marketplace: string;
  units: number;
  revenue: number;
  cogs: number;
  expenses: number;
  profit: number;
  margin: number;
}

type Totals = Omit<PnlRow, 'productId' | 'productName' | 'marketplace'>;

const NUMERIC = ['units', 'revenue', 'cogs', 'expenses', 'profit', 'amount', 'uncovered'];

/** Drivers return SUM() as string (pg) or number (sqlite): normalise. */
const numbers = <T>(rows: any[]): T[] =>
  rows.map((r) => {
    for (const k of NUMERIC) if (k in r) r[k] = Number(r[k] ?? 0);
    return r;
  });

const withMargin = <T extends { revenue: number; profit: number }>(r: T) => ({
  ...r,
  margin: marginPercent(r.profit, r.revenue),
});

const sum = (rows: Totals[]): Totals =>
  withMargin(
    rows.reduce(
      (t, r) => ({
        units: t.units + r.units,
        revenue: t.revenue + r.revenue,
        cogs: t.cogs + r.cogs,
        expenses: t.expenses + r.expenses,
        profit: t.profit + r.profit,
        margin: 0,
      }),
      { units: 0, revenue: 0, cogs: 0, expenses: 0, profit: 0, margin: 0 },
    ),
  );

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly inventoryService: InventoryService,
  ) {}

  /** WHERE clauses for sales (alias s) and expenses (alias e) from one filter. */
  private where(f: AnalyticsFilterDto) {
    const { from, to } = periodBounds(f);
    const params: Record<string, unknown> = { from, to };
    const sales = ['s.date BETWEEN :from AND :to'];
    const expenses = ['e.date BETWEEN :from AND :to'];
    if (f.marketplace) {
      params.marketplace = f.marketplace;
      sales.push('s.marketplace = :marketplace');
      expenses.push('e.marketplace = :marketplace');
    }
    if (f.productId) {
      params.productId = f.productId;
      sales.push('s.product_id = :productId');
      expenses.push('e.product_id = :productId');
    }
    return {
      sales: sales.join(' AND '),
      expenses: expenses.join(' AND '),
      params,
    };
  }

  private async run<T>(sql: string, params: Record<string, unknown>) {
    const [query, values] = this.dataSource.driver.escapeQueryWithParameters(
      sql,
      params,
      {},
    );
    return numbers<T>(await this.dataSource.query(query, values));
  }

  async pnl(f: AnalyticsFilterDto): Promise<PnlRow[]> {
    const w = this.where(f);
    const rows = await this.run<PnlRow>(PNL_FACTS_SQL(w), w.params);
    return rows.map(withMargin);
  }

  async byProduct(f: AnalyticsFilterDto) {
    return this.groupBy(await this.pnl(f), (r) => r.productId ?? 'none', (r) => ({
      productId: r.productId,
      productName: r.productName ?? 'No product',
    }));
  }

  async byMarketplace(f: AnalyticsFilterDto) {
    return this.groupBy(await this.pnl(f), (r) => r.marketplace, (r) => ({
      marketplace: r.marketplace,
    }));
  }

  private groupBy<K extends object>(
    rows: PnlRow[],
    key: (r: PnlRow) => string,
    head: (r: PnlRow) => K,
  ) {
    const groups = new Map<string, PnlRow[]>();
    for (const r of rows) groups.set(key(r), [...(groups.get(key(r)) ?? []), r]);
    return [...groups.values()]
      .map((g) => ({ ...head(g[0]), ...sum(g), breakdown: g }))
      .sort((a, b) => b.profit - a.profit);
  }

  async expensesBreakdown(f: AnalyticsFilterDto) {
    const w = this.where(f);
    return this.run<{ marketplace: string; type: string; amount: number }>(
      EXPENSES_BREAKDOWN_SQL(w.expenses),
      w.params,
    );
  }

  async daily(f: AnalyticsFilterDto) {
    const w = this.where(f);
    return this.run(DAILY_SQL(w), w.params);
  }

  /** Everything the owner sees first: totals, stock value and data warnings. */
  async summary(f: AnalyticsFilterDto) {
    const w = this.where(f);
    const [rows, stock, shortages] = await Promise.all([
      this.pnl(f),
      this.inventoryService.stock(periodBounds(f).to),
      this.run(SHORTAGES_SQL(w.sales), w.params),
    ]);
    const filteredStock = f.productId
      ? stock.filter((s) => s.productId === f.productId)
      : stock;
    return {
      ...sum(rows),
      inventory: {
        quantity: filteredStock.reduce((s, r) => s + r.quantity, 0),
        value: filteredStock.reduce((s, r) => s + r.value, 0),
      },
      warnings: shortages,
    };
  }

  /**
   * The operations a number is made of: each sale with its FIFO lots and costs,
   * plus expenses not tied to a sale. Totals here equal the dashboard numbers.
   */
  async drilldown(f: DrilldownDto) {
    const { from, to } = periodBounds(f);
    const qb = this.dataSource
      .getRepository(Sale)
      .createQueryBuilder('s')
      .leftJoinAndSelect('s.product', 'product')
      .leftJoinAndSelect('s.returns', 'returns')
      .where('s.date BETWEEN :from AND :to', { from, to })
      .orderBy('s.date', 'ASC');
    if (f.marketplace) qb.andWhere('s.marketplace = :mp', { mp: f.marketplace });
    if (f.productId) qb.andWhere('s.product_id = :pid', { pid: f.productId });
    const sales = await qb.getMany();

    const saleIds = sales.map((s) => s.id);
    const allocations = saleIds.length
      ? await this.dataSource.query(
          ...this.dataSource.driver.escapeQueryWithParameters(
            `SELECT a.sale_id AS "saleId", a.quantity, a.unit_cost AS "unitCost",
                    p.date AS "purchaseDate", p.id AS "purchaseId"
               FROM cogs_allocations a JOIN purchases p ON p.id = a.purchase_id
              WHERE a.sale_id IN (:...ids)
              ORDER BY p.date`,
            { ids: saleIds },
            {},
          ),
        )
      : [];

    const eqb = this.dataSource
      .getRepository(Expense)
      .createQueryBuilder('e')
      .leftJoinAndSelect('e.product', 'product')
      .where('e.date BETWEEN :from AND :to', { from, to })
      .orderBy('e.date', 'ASC');
    if (f.marketplace) eqb.andWhere('e.marketplace = :mp', { mp: f.marketplace });
    if (f.productId) eqb.andWhere('e.product_id = :pid', { pid: f.productId });
    const expenses = await eqb.getMany();

    const lines = sales.map((s) => {
      const returned = s.returns.reduce((t, r) => t + r.quantity, 0);
      const lots = allocations
        .filter((a) => a.saleId === s.id)
        .map((a) => ({
          purchaseId: a.purchaseId,
          purchaseDate: a.purchaseDate,
          quantity: Number(a.quantity),
          unitCost: Number(a.unitCost),
          total: Number(a.quantity) * Number(a.unitCost),
        }));
      const saleExpenses = expenses.filter((e) => e.saleId === s.id);
      const revenue = (s.quantity - returned) * s.unitPrice;
      const cogs = lots.reduce((t, l) => t + l.total, 0);
      const exp = saleExpenses.reduce((t, e) => t + e.amount, 0);
      return {
        saleId: s.id,
        date: s.date,
        marketplace: s.marketplace,
        productName: s.product.name,
        quantity: s.quantity,
        returned,
        unitPrice: s.unitPrice,
        revenue,
        cogs,
        expenses: exp,
        profit: revenue - cogs - exp,
        lots,
        costs: saleExpenses.map((e) => ({ id: e.id, type: e.type, amount: e.amount })),
      };
    });
    const linked = new Set(saleIds);
    const otherExpenses = expenses
      .filter((e) => !e.saleId || !linked.has(e.saleId))
      .map((e) => ({
        id: e.id,
        date: e.date,
        marketplace: e.marketplace,
        productName: e.product?.name ?? null,
        type: e.type,
        amount: e.amount,
      }));

    const otherTotal = otherExpenses.reduce((t, e) => t + e.amount, 0);
    const totals = sum(
      lines.map((l) => ({ ...l, units: l.quantity - l.returned, margin: 0 })),
    );
    totals.expenses += otherTotal;
    totals.profit -= otherTotal;
    return {
      metric: f.metric ?? 'profit',
      totals: withMargin(totals),
      sales: lines,
      otherExpenses,
    };
  }
}
