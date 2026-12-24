# Task 3. Growing the system and running it

## 1. Integrations

**Getting data automatically.** A scheduler (`@nestjs/schedule` / EventBridge) puts
"marketplace × period" jobs into a queue (SQS, as in spesen); workers call the adapters. Frequency:
orders and sales every 15–60 minutes (operational view), financial reports (Ozon finance
transactions, WB reportDetailByPeriod) once a day, at night. Marketplace API tokens live in Secrets
Manager; marketplace rate limits are respected (retry with exponential backoff, paging by offset / rrdid).

**Receiving the same operations again.** Every operation has an external id (posting_number, srid,
rrd_id, operation_id) → a unique key `(marketplace, external_id)` and an upsert: no record — insert;
a record that differs — update; identical — skip. Implemented in `SyncService` and covered by
`sync.service.spec.ts` (two loads in a row → the second changes nothing; a duplicate inside one
response is stored once).

**Marketplace data changed for a past period.** Every sync reloads a sliding window (30–60 days: how
far back WB and Ozon can correct their reports). Changed records are updated and FIFO is recalculated
for the products touched, so reports for past days change automatically. Closed periods (after
reporting) are locked: changes do not overwrite them but go into a separate adjustment in the current
period plus a notification to the accountant. Raw responses are stored (raw layer + sha256), so
normalisation can be replayed without calling the API again and the UI can show "what changed".

**Checking completeness.** `import_batches` per period and marketplace (what was received, how much
was inserted/changed, errors). Daily checks:
* no gaps — every day has a successful load;
* sums reconciled with the marketplace's sales report (Σ sales, Σ commissions — to the kopeck);
* every product is mapped (`unmapped` is empty) and every sale has FIFO lots (shortages are already
  shown on the dashboard);
* anomalies: a day with no sales for a product that usually sells; a sudden jump in commission.
A mismatch → an alert in Telegram/Slack and a "data for this period is incomplete" banner in the UI.

## 2. Performance: the financial report takes 40 seconds

**What to check:**
1. Where the time goes: logs/tracing (Sentry performance, `pg_stat_statements`) — SQL, ORM N+1,
   serialisation, or FIFO being recomputed on the fly inside the report request.
2. `EXPLAIN (ANALYZE, BUFFERS)` on the heavy queries: seq scans on `sales`/`expenses`, missing
   indexes on `(date)`, `(product_id, date)`, `(sale_id)` in `cogs_allocations`, sorts spilling to disk.
3. Whether raw rows are pulled into Node and aggregated in JS instead of SQL.
4. Locks: the report waiting on a heavy import or recalculation.

**Fixes (in order of effort):**
* indexes for the report filters, aggregation only in SQL, paging for drill-downs;
* cost of goods is already precomputed (`cogs_allocations`) — reports do no FIFO, only SUMs;
* a daily mart `daily_pnl(date, product_id, marketplace, revenue, cogs, expenses)`, updated
  incrementally after imports (only the days/products touched); a yearly report then sums
  365 rows × products instead of millions of operations;
* materialised views / partitioning `sales` by month at large volumes;
* response cache (Redis) invalidated by a "data for the period changed" event;
* a read replica for analytics so reports do not compete with imports;
* at tens of millions of rows, ClickHouse as the analytical store.

## 3. Stability

**Testing changes:**
* unit tests of pure business logic (FIFO, margin, normalising API responses) — fast, no database;
* integration tests of services on a real database (in the prototype in-memory SQLite, in
  production Postgres in testcontainers): `analytics.spec.ts` checks the final figures on reference data;
* contract tests of adapters on recorded API responses (like `mocks/*.json`);
* an e2e test of the main UI flow (Playwright: add a sale → figures recalculated).

**CI/CD (Bitbucket Pipelines / GitHub Actions):** lint + typecheck → unit + integration tests →
check that migrations apply to a copy of the schema and revert (`migration:run` / `revert`), and that
there are no uncommitted schema changes (`migration:generate` produces nothing) → build the Docker
image → vulnerability scan (trivy, as in spesen) → deploy to stage → smoke tests → manual approval → prod.

**Updating and recovering:** rolling / blue-green deploys on ECS with a `/health` check; only
backward-compatible migrations (expand → migrate → contract), so the old version works with the new
schema and rolling back the image is safe. Backups: automatic RDS snapshots + point-in-time recovery,
with regular restore drills. Derived data (`cogs_allocations`, marts) can always be rebuilt from the
accounting tables — there is a recalculation endpoint.

**Preventing wrong financial figures after an update:**
* a "golden" data set (this assignment's data + real anonymised cases) with reference totals — the
  test fails if profit or cost of goods changes by even one kopeck;
* after a deploy, the key totals of past closed months are compared before and after (snapshot
  reconciliation): closed periods must not change;
* invariants in monitoring: Σ FIFO allocations = Σ sold − Σ returned; stock ≥ 0; revenue in the system
  = revenue in the marketplace report;
* changes to calculation logic go behind a feature flag: first computed in parallel and compared.

## 4. Working with AI

**Tools.** Claude Code (an agent in VS Code) for design, backend and frontend code, tests and
documentation. Playwright, so the agent could open the UI itself, take screenshots and walk through
"add a sale → check the recalculation → sync → reset".

**How the work was organised.**
1. First the agent studied my existing projects (`spesen-app-v2-backend` — NestJS + TypeORM,
   `spesen-app-v3-frontend` — React + Mantine + RTK Query) and drafted a plan that follows their
   structure and conventions; I approved the plan before any code was written.
2. Order: pure FIFO logic + tests → entities and migration → services and report SQL → tests on the
   reference figures → API → UI → browser check → documentation.
3. The reference figures (revenue 6,900, cost of goods 4,000, fees 1,290, profit 1,610, margin 23.3%,
   stock 2,800) were computed by hand before coding and fixed in the tests — the AI's output is checked
   against them, not by eye.

**Decisions made independently.**
* SQLite instead of Postgres for a one-command start, but portable SQL and money in kopecks.
* A sale only takes lots dated on or before it; if there is not enough stock, the cost is not silently
  set to 0 — the dashboard shows a warning.
* Full FIFO recalculation per product on any change — for correctness with back-dated data.
* One "fact lines" SQL query for every cut — so the totals of all widgets are guaranteed to agree.
* The assignment's fees have no dates, so they are tied to their sales (fee date = sale date).

**AI mistakes found and fixed.**
* The migration was named with a round timestamp (`1798000000000`), which breaks the rule in my
  project's CLAUDE.md (only a real `Date.now()`); it was regenerated with `migration:generate`.
* Importing the JSON mocks with `import * as` under `esModuleInterop` adds an extra `default` key
  (for the WB array it would have become a phantom operation) — replaced with reading the file.
* In the browser check, the WB badge in the drill-down was blue (Ozon's colour) — fixed.
* The SQL in `backend/sql/reports.sql` was run on the real database and the result matched the hand calculation.

## 5. What the assignment does not cover — risks and improvements

1. **Taxes and VAT, the tax regime (simplified 6% / 15%, general regime).** "Profit" is currently
   before tax; under a 6% turnover tax, Product A's real margin on WB (13.3%) nearly halves.
   Value: the owner sees real money, not overstated profit, and does not scale loss-making products.
2. **Full landed cost of a receipt:** shipping from the supplier, customs, packaging, "Chestny Znak"
   labelling and fulfilment spread over the units of a lot. Value: a cost of 800 RUB may really be
   950 RUB — pricing decisions without it are wrong.
3. **Warehouses and FBO/FBS models, goods in transit and at marketplace warehouses.** Stock is
   currently one figure, but money may sit in a WB warehouse in Kazan, on its way to Ozon, or with us.
   Plus storage, paid acceptance, disposal, shortages and marketplace compensations.
   Value: shows where money is frozen and what to pull back or restock.
4. **Reconciliation with marketplace payouts (cash flow).** Profit ≠ money in the bank: marketplaces
   pay with a delay and deduct fines. Needs an "accrued vs paid out" report and a forecast of incoming
   payments. Value: no cash gap in a "profitable" business.
5. **Returns and non-purchases as their own analytics** (WB buyout rates are often 30–70%), reverse
   logistics, defects. Value: a high-margin product with a low buyout rate can lose money.
6. **Unallocated costs** (brand advertising, marketplace subscriptions, overheads) and rules to spread
   them over products. Value: profit by product adds up to the company's real profit.
7. **Multi-currency purchases** (CNY, USD) — exchange rate at payment date vs receipt date.
8. **Access rights and audit:** who changed a receipt retroactively and why (spesen already has an
   audit module — reuse it). Financial data must not be edited silently.
9. **Period closing** — no changes to reported months; adjustments as separate lines.
