# Task 1. Architecture and data structure

## 1. Architecture

A modular monolith on NestJS: one process, one database, but every business module is its own
Nest module with a controller and a service, talking to the others only through the shared core
entities (`src/core/entities`) and exported services. The layout follows `spesen-app-v2-backend`
(`src/core/{entities,modules,config,dtos,helpers,filters,interceptors,migrations}`) and
`spesen-app-v3-frontend` (Vite + React + Mantine + RTK Query).

```mermaid
flowchart LR
  subgraph EXT[External sources]
    OZ[Ozon Seller API]
    WB[WB Statistics API]
    MAN[Manual entry / 1C / Excel]
  end

  subgraph BE[Backend · NestJS]
    direction TB
    subgraph ING[Integrations]
      ADO[OzonAdapter]
      ADW[WbAdapter]
      SYNC[SyncService<br/>idempotent upsert<br/>by external_id]
      LOG[(import_batches)]
    end
    subgraph CORE[Accounting core · shared data]
      PR[Products +<br/>marketplace_products]
      PU[Purchases<br/>= FIFO lots]
      SA[Sales + Returns]
      EX[Expenses]
    end
    subgraph CALC[Calculations]
      INV[InventoryService<br/>FIFO → cogs_allocations]
    end
    subgraph REP[Reporting]
      AN[AnalyticsService<br/>SQL: P&L, cuts,<br/>drill-down]
    end
    subgraph NEXT[Future modules]
      PROC[Procurement /<br/>supplier orders]
      WH[Warehouses FBO/FBS]
      AI[AI assistants:<br/>tool = REST API]
    end
  end

  UI[Frontend · React + Mantine<br/>Overview · Operations · Inventory · Integrations]

  OZ --> ADO --> SYNC
  WB --> ADW --> SYNC
  SYNC --> LOG
  SYNC --> SA & EX
  MAN --> PU & SA & EX
  PU & SA --> INV
  INV --> AN
  EX --> AN
  PR -.-> SA & PU & EX
  AN --> UI
  CORE --> UI
  PROC -.-> PU
  WH -.-> PU
  AI -.-> AN
```

**Data flow:** source → adapter (normalised into `NormalizedOperation`) → upsert into the
accounting tables → FIFO recalculated for the products touched → reports read the accounting
tables plus `cogs_allocations`.

## 2. Entities and relations (ER)

```mermaid
erDiagram
  products ||--o{ marketplace_products : "ids on marketplaces"
  products ||--o{ purchases : "lots"
  products ||--o{ sales : ""
  products ||--o{ expenses : ""
  sales ||--o{ sale_returns : "returns"
  sales ||--o{ expenses : "fees of the sale"
  sales ||--o{ cogs_allocations : "taken"
  purchases ||--o{ cogs_allocations : "from lot"

  products {
    uuid id PK
    text sku UK
    text name
  }
  marketplace_products {
    uuid id PK
    uuid product_id FK
    text marketplace
    text external_id "UK(marketplace, external_id)"
  }
  purchases {
    uuid id PK
    date date
    uuid product_id FK
    int quantity
    bigint unit_cost "kopecks"
  }
  sales {
    uuid id PK
    date date
    text marketplace
    uuid product_id FK
    int quantity
    bigint unit_price
    text external_id "UK(marketplace, external_id)"
  }
  sale_returns {
    uuid id PK
    uuid sale_id FK
    date date
    int quantity
  }
  expenses {
    uuid id PK
    date date
    text marketplace
    text type "commission|logistics|advertising|..."
    bigint amount
    uuid product_id FK "nullable"
    uuid sale_id FK "nullable"
  }
  cogs_allocations {
    uuid id PK
    uuid sale_id FK
    uuid purchase_id FK
    int quantity
    bigint unit_cost
  }
  import_batches {
    uuid id PK
    text marketplace
    date period_from
    date period_to
    text status
    int received_count
    text payload_hash
  }
```

Full DDL (PostgreSQL): [`schema.sql`](schema.sql). Prototype migration: `backend/src/core/migrations/`.

| Entity | Purpose |
|---|---|
| `products` | The single product card (our SKU). Everything is computed per product. |
| `marketplace_products` | One product → different ids on Ozon and WB. Imports find the product through it. |
| `purchases` | A receipt is a FIFO lot with its own purchase price. A product is bought many times at different prices. |
| `sales` | A sale on a marketplace. `external_id` (posting_number / srid) is the idempotency key. |
| `sale_returns` | Returns: they reduce revenue and cost of goods, and the goods go back to stock. |
| `expenses` | Commission, logistics, advertising… Tied to a sale when the marketplace reports it, otherwise to a product/marketplace. |
| `cogs_allocations` | **Derived data**: the FIFO result "sale ← lot × quantity × cost". Powers the cost breakdown and fast reports. |
| `import_batches` | Import log: period, how much was received/inserted/changed, response hash, error. The basis of completeness checks. |

## 3. How receipts, products, sales and money connect

```mermaid
sequenceDiagram
  participant U as Receipt / Sale / Import
  participant DB as Accounting tables
  participant F as FIFO (fifo.ts)
  participant A as cogs_allocations
  participant R as Reports
  U->>DB: INSERT/UPDATE (in a transaction)
  DB->>F: all lots and sales of the product (by date)
  F->>A: DELETE for the product + INSERT new allocations
  Note over F: a sale takes only from lots dated on or before it<br/>not enough stock → "shortage" (shown on the dashboard)
  R->>DB: revenue = Σ (qty − returned) × price
  R->>A: cost of goods = Σ qty × unit_cost
  R->>DB: fees = Σ expenses.amount
  Note over R: profit = revenue − cost of goods − fees
```

* **FIFO is a pure function** (`backend/src/core/modules/inventory/fifo.ts`) with no database: easy to test.
* **Full recalculation per product**, rather than "append an allocation for the new sale". This keeps any
  back-dated change correct: a receipt from last week, an edited sale, a late return — the result is
  always the same as if everything had been processed in date order.
* **Money in kopecks (integer)**: exact sums, no floating-point errors.
* **Every cut comes from one SQL query** (`backend/sql/reports.sql`): fact lines → GROUP BY. The totals of
  cards, charts, tables and drill-downs always agree.

## 4. Ozon and Wildberries API integration

```mermaid
flowchart LR
  CRON[Scheduler<br/>hourly + nightly<br/>reload of 30–60 days] --> Q[Job queue<br/>marketplace × period]
  Q --> A1[OzonAdapter<br/>v3 posting fbs list<br/>v3 finance transaction list]
  Q --> A2[WbAdapter<br/>v5 reportDetailByPeriod]
  A1 & A2 --> RAW[(raw layer: response as is<br/>+ sha256)]
  RAW --> N[normalize → NormalizedOperation]
  N --> UP[upsert by marketplace + external_id]
  UP --> RC[FIFO recalculation of touched products]
  UP --> B[(import_batches)]
```

* **One adapter per marketplace** implements `MarketplaceAdapter { fetchRaw, normalize }` and maps the
  marketplace's fields to the common format. The core never knows Ozon/WB field names; a new
  marketplace (Yandex Market) is a new adapter.
* **Idempotency**: unique keys `(marketplace, external_id)` on sales and fees, `external_id` on returns.
  Loading again → "unchanged". Duplicates inside one response collapse too (in the Ozon mock
  `OZ-0004` arrives twice and is stored once).
* **Back-dated changes**: every sync reloads a sliding window (30–60 days); records that differ are
  updated and the products touched are recalculated. In the WB mock the logistics fee of the Dec 6 sale
  changes from 50 to 70 RUB and a return arrives — profit for past days is recalculated.
* **Completeness**: `import_batches` per period; reconciling counts and sums with the marketplace's
  sales report; products with no mapping (`unmapped`) are returned in the sync result.
* In the prototype the APIs are mocked with JSON files (`integrations/mocks`); field names are close to the real ones.

## 5. Adding modules without reworking the core

* **A new module is a new folder in `src/core/modules`** (supplier procurement, warehouses, taxes, an AI
  assistant), registered in `FEATURE_MODULES` in `app.module.ts`. It uses the shared entities and exported
  services (`InventoryService`, `AnalyticsService`) instead of copying data.
* **The accounting core is stable**: new sources of operations (1C, Excel, Yandex Market) write to the same
  `purchases / sales / expenses` with a `source` field; FIFO and reports pick them up automatically.
* **New kinds of fees** are a new `ExpenseType` value, no schema change.
* **Next step**: domain events (`SaleRecorded`, `PurchaseReceived`) via `@nestjs/event-emitter`, then a
  queue (SQS, as in spesen): modules subscribe to events instead of calling each other directly.
* **AI agents** use the same REST API (Swagger at `/api/docs` is a ready-made tool description):
  "why did Product A's margin drop?" → the agent calls `/analytics/drilldown`.
* **TypeORM migrations** named with a real `Date.now()` timestamp (as in spesen): the schema changes only
  through migrations, `synchronize: false`.
