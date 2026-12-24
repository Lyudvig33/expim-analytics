-- =====================================================================
-- P&L by product and marketplace for a period (used by /v1/analytics/pnl,
-- /summary, /by-product, /by-marketplace — see analytics.sql.ts).
-- Money in kopecks. Portable SQL: SQLite and PostgreSQL.
--
-- Idea: every sale, every FIFO allocation and every fee becomes one
-- "fact line" (revenue | cogs | expenses), then the lines are grouped.
-- Any cut is the same query with another GROUP BY, so the totals of
-- every widget always agree.
-- =====================================================================
WITH returned AS (                       -- returns reduce the quantity sold
  SELECT sale_id, SUM(quantity) AS qty
    FROM sale_returns
   GROUP BY sale_id
),
facts AS (
  -- 1. Revenue: (sold − returned) × price
  SELECT s.product_id, s.marketplace,
         (s.quantity - COALESCE(r.qty, 0)) * s.unit_price AS revenue,
         0 AS cogs, 0 AS expenses,
         s.quantity - COALESCE(r.qty, 0) AS units
    FROM sales s
    LEFT JOIN returned r ON r.sale_id = s.id
   WHERE s.date BETWEEN :from AND :to
  UNION ALL
  -- 2. Cost of goods: FIFO allocations from receipt lots
  SELECT s.product_id, s.marketplace, 0, a.quantity * a.unit_cost, 0, 0
    FROM cogs_allocations a
    JOIN sales s ON s.id = a.sale_id
   WHERE s.date BETWEEN :from AND :to
  UNION ALL
  -- 3. Marketplace fees (commission, logistics, advertising…)
  SELECT e.product_id, e.marketplace, 0, 0, e.amount, 0
    FROM expenses e
   WHERE e.date BETWEEN :from AND :to
)
SELECT f.product_id                                  AS "productId",
       p.name                                        AS "productName",
       f.marketplace                                 AS "marketplace",
       SUM(f.units)                                  AS "units",
       SUM(f.revenue)                                AS "revenue",
       SUM(f.cogs)                                   AS "cogs",
       SUM(f.expenses)                               AS "expenses",
       SUM(f.revenue) - SUM(f.cogs) - SUM(f.expenses) AS "profit",
       CASE WHEN SUM(f.revenue) = 0 THEN 0
            ELSE ROUND(100.0 * (SUM(f.revenue) - SUM(f.cogs) - SUM(f.expenses)) / SUM(f.revenue), 1)
       END                                           AS "marginPct"
  FROM facts f
  LEFT JOIN products p ON p.id = f.product_id
 GROUP BY f.product_id, p.name, f.marketplace
 ORDER BY "profit" DESC;

-- Result on the test data (in RUB; the database holds kopecks, i.e. ×100):
--  Product B | ozon | 2 | 2400 | 1200 | 440 | 760 | 31.7
--  Product A | ozon | 2 | 3000 | 1800 | 550 | 650 | 21.7
--  Product A | wb   | 1 | 1500 | 1000 | 300 | 200 | 13.3
--  Total: revenue 6900, cost of goods 4000, fees 1290, profit 1610, margin 23.3%


-- =====================================================================
-- Stock and its value at a date (used by /v1/inventory).
-- Lot balance = received − taken by sales up to and including the date.
-- =====================================================================
SELECT p.name, pu.date AS lot_date, pu.unit_cost,
       pu.quantity - COALESCE(SUM(a.quantity), 0)                  AS left_qty,
       (pu.quantity - COALESCE(SUM(a.quantity), 0)) * pu.unit_cost AS left_value
  FROM purchases pu
  JOIN products p ON p.id = pu.product_id
  LEFT JOIN cogs_allocations a
         ON a.purchase_id = pu.id
        AND a.sale_id IN (SELECT id FROM sales WHERE date <= :asOf)
 WHERE pu.date <= :asOf
 GROUP BY p.name, pu.id, pu.date, pu.quantity, pu.unit_cost
HAVING pu.quantity - COALESCE(SUM(a.quantity), 0) > 0;
-- Product A: 1 × 1000 = 1000; Product B: 3 × 600 = 1800; total 2800 RUB
