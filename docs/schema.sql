-- Target schema for PostgreSQL (the prototype has the same structure in SQLite,
-- created by the migration backend/src/core/migrations/*-InitSchema.ts).
-- Money is BIGINT kopecks: exact sums, no floating-point rounding errors.

-- ---------- Reference data ----------
CREATE TABLE products (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku         TEXT NOT NULL UNIQUE,          -- our SKU: the single key of a product
  name        TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One product, different ids per marketplace (Ozon offer_id/sku, WB nmID)
CREATE TABLE marketplace_products (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id   UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  marketplace  TEXT NOT NULL CHECK (marketplace IN ('ozon','wb')),
  external_id  TEXT NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (marketplace, external_id)
);

-- ---------- Accounting operations ----------
-- A receipt is a FIFO lot
CREATE TABLE purchases (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date        DATE NOT NULL,
  product_id  UUID NOT NULL REFERENCES products(id),
  quantity    INT  NOT NULL CHECK (quantity > 0),
  unit_cost   BIGINT NOT NULL CHECK (unit_cost >= 0),
  source      TEXT NOT NULL DEFAULT 'manual',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON purchases (product_id, date);

CREATE TABLE sales (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date         DATE NOT NULL,
  marketplace  TEXT NOT NULL,
  product_id   UUID NOT NULL REFERENCES products(id),
  quantity     INT  NOT NULL CHECK (quantity > 0),
  unit_price   BIGINT NOT NULL,
  external_id  TEXT,                          -- posting_number / srid: the idempotency key
  source       TEXT NOT NULL DEFAULT 'manual',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (marketplace, external_id)
);
CREATE INDEX ON sales (date);
CREATE INDEX ON sales (product_id, date);

CREATE TABLE sale_returns (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id      UUID NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  date         DATE NOT NULL,
  quantity     INT  NOT NULL CHECK (quantity > 0),
  external_id  TEXT UNIQUE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON sale_returns (sale_id);

CREATE TABLE expenses (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date         DATE NOT NULL,
  marketplace  TEXT NOT NULL,
  type         TEXT NOT NULL CHECK (type IN ('commission','logistics','advertising','storage','other')),
  amount       BIGINT NOT NULL,
  product_id   UUID REFERENCES products(id),     -- NULL: a fee for the marketplace as a whole
  sale_id      UUID REFERENCES sales(id) ON DELETE SET NULL,  -- NULL: not tied to a sale
  external_id  TEXT,
  source       TEXT NOT NULL DEFAULT 'manual',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (marketplace, external_id)
);
CREATE INDEX ON expenses (date);
CREATE INDEX ON expenses (sale_id);

-- ---------- Derived data ----------
-- FIFO result: how many units of a sale were taken from which lot, at what cost.
-- Rebuilt per product whenever its receipts, sales or returns change.
CREATE TABLE cogs_allocations (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id   UUID NOT NULL,
  sale_id      UUID NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  purchase_id  UUID NOT NULL REFERENCES purchases(id) ON DELETE CASCADE,
  quantity     INT  NOT NULL,
  unit_cost    BIGINT NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON cogs_allocations (sale_id);
CREATE INDEX ON cogs_allocations (purchase_id);
CREATE INDEX ON cogs_allocations (product_id);

-- ---------- Integrations ----------
CREATE TABLE import_batches (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  marketplace     TEXT NOT NULL,
  period_from     DATE NOT NULL,
  period_to       DATE NOT NULL,
  status          TEXT NOT NULL,             -- running | success | failed
  received_count  INT NOT NULL DEFAULT 0,
  inserted_count  INT NOT NULL DEFAULT 0,
  updated_count   INT NOT NULL DEFAULT 0,
  payload_hash    TEXT,                      -- sha256 of the raw response: "did anything change"
  error           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
