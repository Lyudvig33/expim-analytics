import { allocateFifo, cogsOf } from './fifo';

// Test data from the assignment, money in rubles for readability.
const lotsA = [
  { id: 'pA1', date: '2026-12-01', quantity: 1, unitCost: 800 },
  { id: 'pA2', date: '2026-12-03', quantity: 3, unitCost: 1000 },
];
const salesA = [
  { id: 'sOzon', date: '2026-12-05', quantity: 2 },
  { id: 'sWb', date: '2026-12-06', quantity: 1 },
];

describe('allocateFifo', () => {
  it('takes the oldest lot first and splits a sale across lots', () => {
    const { allocations, remaining, shortages } = allocateFifo(lotsA, salesA);

    expect(cogsOf(allocations, 'sOzon')).toBe(800 + 1000);
    expect(cogsOf(allocations, 'sWb')).toBe(1000);
    expect(allocations.filter((a) => a.saleId === 'sOzon')).toHaveLength(2);
    expect(remaining).toEqual([{ lotId: 'pA2', quantity: 1, unitCost: 1000 }]);
    expect(shortages).toEqual([]);
  });

  it('does not depend on input order', () => {
    const shuffled = allocateFifo([...lotsA].reverse(), [...salesA].reverse());
    expect(cogsOf(shuffled.allocations)).toBe(2800);
  });

  it('values the rest of product B at its lot cost', () => {
    const { allocations, remaining } = allocateFifo(
      [{ id: 'pB', date: '2026-12-04', quantity: 5, unitCost: 600 }],
      [{ id: 'sB', date: '2026-12-07', quantity: 2 }],
    );
    expect(cogsOf(allocations)).toBe(1200);
    expect(remaining[0].quantity * remaining[0].unitCost).toBe(1800);
  });

  it('never uses a lot received after the sale, and reports the shortage', () => {
    const { allocations, shortages } = allocateFifo(
      [{ id: 'late', date: '2026-12-10', quantity: 5, unitCost: 500 }],
      [{ id: 's', date: '2026-12-05', quantity: 2 }],
    );
    expect(allocations).toEqual([]);
    expect(shortages).toEqual([{ saleId: 's', quantity: 2 }]);
  });

  it('puts returned units back into stock', () => {
    const { allocations, remaining } = allocateFifo(lotsA, [
      { id: 'sOzon', date: '2026-12-05', quantity: 2, returned: 1 },
    ]);
    expect(cogsOf(allocations)).toBe(800);
    expect(remaining).toEqual([{ lotId: 'pA2', quantity: 3, unitCost: 1000 }]);
  });

  it('a back-dated receipt changes the cost of later sales', () => {
    const backDated = [
      { id: 'pA0', date: '2026-11-20', quantity: 2, unitCost: 500 },
      ...lotsA,
    ];
    const { allocations } = allocateFifo(backDated, salesA);
    expect(cogsOf(allocations, 'sOzon')).toBe(1000);
    expect(cogsOf(allocations, 'sWb')).toBe(800);
  });
});
