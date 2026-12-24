/**
 * FIFO cost of goods sold, as a pure function: no database, no Nest.
 *
 * Rules:
 *  - lots are consumed oldest first (date, then insertion order);
 *  - a sale may only take units from lots received on or before its date;
 *  - returned units are not sold: a sale consumes `quantity - returned`;
 *  - units a sale could not cover are reported as a shortage, never costed at 0
 *    silently — the report shows them, and a later (back-dated) receipt fixes them
 *    on the next recalculation.
 */
export interface FifoLot {
  id: string;
  date: string;
  quantity: number;
  unitCost: number;
  seq?: number;
}

export interface FifoSale {
  id: string;
  date: string;
  quantity: number;
  returned?: number;
  seq?: number;
}

export interface FifoAllocation {
  saleId: string;
  lotId: string;
  quantity: number;
  unitCost: number;
}

export interface FifoResult {
  allocations: FifoAllocation[];
  remaining: { lotId: string; quantity: number; unitCost: number }[];
  shortages: { saleId: string; quantity: number }[];
}

const byDateThenSeq = <T extends { date: string; seq?: number }>(a: T, b: T) =>
  a.date === b.date ? (a.seq ?? 0) - (b.seq ?? 0) : a.date < b.date ? -1 : 1;

export function allocateFifo(lots: FifoLot[], sales: FifoSale[]): FifoResult {
  const queue = [...lots]
    .sort(byDateThenSeq)
    .map((l) => ({ ...l, left: l.quantity }));
  const allocations: FifoAllocation[] = [];
  const shortages: FifoResult['shortages'] = [];

  let head = 0;
  for (const sale of [...sales].sort(byDateThenSeq)) {
    let need = Math.max(0, sale.quantity - (sale.returned ?? 0));
    while (need > 0 && head < queue.length && queue[head].date <= sale.date) {
      const lot = queue[head];
      const take = Math.min(need, lot.left);
      allocations.push({
        saleId: sale.id,
        lotId: lot.id,
        quantity: take,
        unitCost: lot.unitCost,
      });
      lot.left -= take;
      need -= take;
      if (lot.left === 0) head++;
    }
    if (need > 0) shortages.push({ saleId: sale.id, quantity: need });
  }

  return {
    allocations,
    remaining: queue
      .filter((l) => l.left > 0)
      .map((l) => ({ lotId: l.id, quantity: l.left, unitCost: l.unitCost })),
    shortages,
  };
}

export const cogsOf = (allocations: FifoAllocation[], saleId?: string) =>
  allocations
    .filter((a) => !saleId || a.saleId === saleId)
    .reduce((sum, a) => sum + a.quantity * a.unitCost, 0);
