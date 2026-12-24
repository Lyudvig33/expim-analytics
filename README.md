# EXPIM · Management analytics prototype

Inventory accounting, FIFO cost of goods and P&L by product and marketplace (Ozon, Wildberries).
The structure follows my production projects: backend — NestJS 11 + TypeORM (like `spesen-app-v2-backend`),
frontend — React 19 + Mantine 9 + RTK Query (like `spesen-app-v3-frontend`).

| | |
|---|---|
| Architecture, diagrams, integrations (task 1) | [docs/architecture.md](docs/architecture.md) |
| Database structure (PostgreSQL DDL) | [docs/schema.sql](docs/schema.sql) |
| Reporting SQL queries | [backend/sql/reports.sql](backend/sql/reports.sql) |
| Answers to task 3 | [docs/answers.md](docs/answers.md) |

## Running it (Node.js ≥ 20.19)

```bash
# 1. API — http://localhost:3000/v1, Swagger — http://localhost:3000/api/docs
cd backend
cp .env.example .env
npm install
npm run seed          # creates SQLite (data/expim.sqlite), runs the migration, loads the assignment data
npm run start:dev

# 2. UI — http://localhost:5173 (in a second terminal)
cd frontend
npm install
npm run dev

# Business logic tests
cd backend && npm test
```

No Docker or external database needed: the SQLite file is created automatically.

## What it does

* **Overview** — what the owner checks in the morning: profit and margin, revenue, FIFO cost of goods,
  marketplace fees (and their share of revenue), money in stock; profit by product; where fees are
  highest (by type and marketplace); Ozon vs WB; a product × marketplace table.
* **Drill-down on any figure** — click a card or a table row: the formula
  "revenue − cost of goods − fees = profit" and every sale with its FIFO lots
  ("lot of Dec 1, 1 × 800 ₽") and fees.
* **Period and marketplace filter** — shared by every page.
* **Operations** — sales, receipts, fees; add a sale (with commission, logistics, advertising) or a
  receipt, register a return — everything is recalculated immediately.
* **Inventory** — stock by lot at the end of the period, valued by FIFO.
* **Integrations** — mocked Ozon/WB APIs: idempotent import, back-dated corrections, import log;
  a "Reset to assignment data" button.
* **Warnings** — if more is sold than was received by the sale date, the cost is not silently set to 0:
  the dashboard shows the shortage.

## Checking against the test data

| Figure | Value | How |
|---|---|---|
| Revenue | 6,900 ₽ | 2×1,500 + 1×1,500 + 2×1,200 |
| FIFO cost of goods | 4,000 ₽ | A/Ozon: 800 + 1,000; A/WB: 1,000; B: 2×600 |
| Fees | 1,290 ₽ | 550 + 300 + 440 |
| Profit | 1,610 ₽ | margin 23.3% |
| Stock | 2,800 ₽ | A: 1×1,000; B: 3×600 |

Checking on changed data: for example, a sale of 4 units of Product B at 1,300 ₽ with a 260 ₽ commission →
profit 4,750 ₽ and a warning about 1 unit with no lot; add a receipt and the warning goes away.
"Sync WB" loads a correction of the Dec 6 logistics fee (50 → 70 ₽) and a return → profit 1,090 ₽.

## Tests (`backend`, 13 tests)

* `inventory/fifo.spec.ts` — FIFO: lot order, splitting a sale across lots, never taking a lot received
  after the sale, returns, back-dated receipts.
* `analytics/analytics.spec.ts` — the assignment's totals on real SQL, cuts by product/marketplace,
  period filter, drill-down = totals, recalculation after new operations, shortages.
* `integrations/sync.service.spec.ts` — idempotent re-import, back-dated corrections.

## Structure

```
backend/src
├── main.ts, app.module.ts          ValidationPipe, {results,status} envelope, Swagger, /v1
├── core/
│   ├── entities/                   products, marketplace_products, purchases, sales, sale_returns,
│   │                               expenses, cogs_allocations, import_batches
│   ├── migrations/                 TypeORM (timestamp = Date.now())
│   ├── config/ dtos/ enums/ helpers/ filters/ interceptors/ testing/
│   └── modules/
│       ├── inventory/              fifo.ts (pure function) + recalculation and stock
│       ├── analytics/              analytics.sql.ts — report SQL; summary/pnl/cuts/drilldown
│       ├── integrations/           Ozon/WB adapters, API mocks, SyncService
│       ├── products/ purchases/ sales/ expenses/ demo/
└── seeds/                          assignment data
frontend/src
├── app/                            store, hooks
├── services/                       RTK Query (one api slice → recalculation through tags)
├── pages/                          dashboard, operations, inventory, integrations
└── components/                     layout, period filter, KPI, drill-down drawer
```

## Prototype limits and next steps

Every functional requirement is done. Deliberately simplified:

* no authentication or roles (spesen has Firebase Auth + guards, which carry over as is);
* marketplace APIs are mocked with JSON files; no scheduler or queue;
* a return puts goods back in stock "as of the sale date" (a stock report dated between the sale and
  the return already counts the return);
* no editing or deleting operations from the UI (the backend recalculates correctly; endpoints are needed);
* the assignment's undated fees are tied to their sales.

Order of further work: 1) authentication and change audit; 2) real Ozon/WB API clients + scheduler +
raw layer; 3) editing/deleting operations and period closing; 4) taxes and full landed cost of receipts;
5) a daily P&L mart for large volumes; 6) Postgres + Docker + CI.

Note: the WB mock keeps the real API's Russian document types (`Продажа` / `Возврат`), as the live API returns them.
