/** All money is integer kopecks; this keeps sums exact. */
export const rub = (rubles: number): number => Math.round(rubles * 100);

/** Margin in percent with one decimal, 0 when there is no revenue. */
export const marginPercent = (profit: number, revenue: number): number =>
  revenue === 0 ? 0 : Math.round((profit / revenue) * 1000) / 10;
