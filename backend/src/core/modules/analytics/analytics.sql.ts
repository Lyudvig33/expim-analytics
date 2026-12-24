/**
 * Reporting SQL. Portable (SQLite / Postgres): only CTEs, UNION ALL, COALESCE, SUM.
 * The same query is kept readable in sql/reports.sql.
 *
 * P&L is built from "fact lines" — every sale, FIFO allocation and expense becomes
 * one row with revenue / cogs / expenses columns — and then grouped. Any cut
 * (product, marketplace, day) is the same query with a different GROUP BY, so the
 * totals of every widget add up to the same numbers.
 */
export const PNL_FACTS_SQL = (where: { sales: string; expenses: string }) => `
WITH returned AS (
  SELECT sale_id, SUM(quantity) AS qty
    FROM sale_returns
   GROUP BY sale_id
),
facts AS (
  SELECT s.product_id, s.marketplace,
         (s.quantity - COALESCE(r.qty, 0)) * s.unit_price AS revenue,
         0 AS cogs, 0 AS expenses,
         s.quantity - COALESCE(r.qty, 0) AS units
    FROM sales s
    LEFT JOIN returned r ON r.sale_id = s.id
   WHERE ${where.sales}
  UNION ALL
  SELECT s.product_id, s.marketplace, 0, a.quantity * a.unit_cost, 0, 0
    FROM cogs_allocations a
    JOIN sales s ON s.id = a.sale_id
   WHERE ${where.sales}
  UNION ALL
  SELECT e.product_id, e.marketplace, 0, 0, e.amount, 0
    FROM expenses e
   WHERE ${where.expenses}
)
SELECT f.product_id      AS "productId",
       p.name            AS "productName",
       f.marketplace     AS "marketplace",
       SUM(f.units)      AS "units",
       SUM(f.revenue)    AS "revenue",
       SUM(f.cogs)       AS "cogs",
       SUM(f.expenses)   AS "expenses",
       SUM(f.revenue) - SUM(f.cogs) - SUM(f.expenses) AS "profit"
  FROM facts f
  LEFT JOIN products p ON p.id = f.product_id
 GROUP BY f.product_id, p.name, f.marketplace
 ORDER BY p.name, f.marketplace
`;

export const EXPENSES_BREAKDOWN_SQL = (where: string) => `
SELECT e.marketplace AS "marketplace", e.type AS "type", SUM(e.amount) AS "amount"
  FROM expenses e
 WHERE ${where}
 GROUP BY e.marketplace, e.type
 ORDER BY SUM(e.amount) DESC
`;

/** Sales whose net quantity is not fully covered by FIFO lots (cost unknown). */
export const SHORTAGES_SQL = (where: string) => `
SELECT s.id AS "saleId", s.date AS "date", s.marketplace AS "marketplace",
       p.name AS "productName",
       s.quantity - COALESCE((SELECT SUM(quantity) FROM sale_returns r WHERE r.sale_id = s.id), 0)
         - COALESCE((SELECT SUM(quantity) FROM cogs_allocations a WHERE a.sale_id = s.id), 0)
         AS "uncovered"
  FROM sales s
  JOIN products p ON p.id = s.product_id
 WHERE ${where}
   AND s.quantity - COALESCE((SELECT SUM(quantity) FROM sale_returns r WHERE r.sale_id = s.id), 0)
       - COALESCE((SELECT SUM(quantity) FROM cogs_allocations a WHERE a.sale_id = s.id), 0) > 0
`;

export const DAILY_SQL = (where: { sales: string; expenses: string }) => `
WITH returned AS (
  SELECT sale_id, SUM(quantity) AS qty FROM sale_returns GROUP BY sale_id
),
facts AS (
  SELECT s.date, (s.quantity - COALESCE(r.qty, 0)) * s.unit_price AS revenue, 0 AS cogs, 0 AS expenses
    FROM sales s LEFT JOIN returned r ON r.sale_id = s.id
   WHERE ${where.sales}
  UNION ALL
  SELECT s.date, 0, a.quantity * a.unit_cost, 0
    FROM cogs_allocations a JOIN sales s ON s.id = a.sale_id
   WHERE ${where.sales}
  UNION ALL
  SELECT e.date, 0, 0, e.amount FROM expenses e WHERE ${where.expenses}
)
SELECT date AS "date", SUM(revenue) AS "revenue", SUM(cogs) AS "cogs", SUM(expenses) AS "expenses",
       SUM(revenue) - SUM(cogs) - SUM(expenses) AS "profit"
  FROM facts
 GROUP BY date
 ORDER BY date
`;
