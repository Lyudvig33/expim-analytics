export interface Period {
  from?: string;
  to?: string;
}

/** Open bounds stand for "all time"; ISO dates compare correctly as strings. */
export const periodBounds = (p: Period) => ({
  from: p.from ?? '0000-01-01',
  to: p.to ?? '9999-12-31',
});
