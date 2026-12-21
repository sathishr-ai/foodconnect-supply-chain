-- ============================================================
-- FoodConnect – PostgreSQL Schema (Supabase)
-- Run this in the Supabase SQL Editor (or via CLI)
-- ============================================================

-- 1. Roles lookup (optional – we store role as TEXT on profiles)
CREATE TABLE IF NOT EXISTS roles (
    id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE   -- ADMIN, SUPPLIER, DISTRIBUTOR, RETAILER
);
INSERT INTO roles (name) VALUES ('ADMIN'),('SUPPLIER'),('DISTRIBUTOR'),('RETAILER')
ON CONFLICT (name) DO NOTHING;

-- 2. User profiles (core identity table)
CREATE TABLE IF NOT EXISTS profiles (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           TEXT NOT NULL UNIQUE,
    password_hash   TEXT NOT NULL,
    name            TEXT,
    role            TEXT NOT NULL DEFAULT 'SUPPLIER'
                    CHECK (role IN ('ADMIN','SUPPLIER','DISTRIBUTOR','RETAILER')),
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Suppliers (extra data)
CREATE TABLE IF NOT EXISTS suppliers (
    id          UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
    farm_name   TEXT NOT NULL DEFAULT '',
    address     TEXT,
    phone       TEXT
);

-- 4. Distributors (extra data)
CREATE TABLE IF NOT EXISTS distributors (
    id           UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
    company_name TEXT NOT NULL DEFAULT '',
    address      TEXT,
    phone        TEXT
);

-- 5. Retailers (extra data)
CREATE TABLE IF NOT EXISTS retailers (
    id          UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
    store_name  TEXT NOT NULL DEFAULT '',
    address     TEXT,
    phone       TEXT
);

-- 6. Products (catalog)
CREATE TABLE IF NOT EXISTS products (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        TEXT NOT NULL,
    category    TEXT,
    description TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Food Batches
CREATE TABLE IF NOT EXISTS food_batches (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id        TEXT NOT NULL UNIQUE,
    product_id      UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    supplier_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
    quantity        NUMERIC NOT NULL,
    unit            TEXT NOT NULL,
    harvest_date    DATE,
    expiry_date     DATE,
    source_farm     TEXT,
    source_location TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. QR Codes (references food_batches – no circular dependency now)
CREATE TABLE IF NOT EXISTS qr_codes (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id        UUID NOT NULL UNIQUE REFERENCES food_batches(id) ON DELETE CASCADE,
    url             TEXT NOT NULL,
    image_data_url  TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Shipments
CREATE TABLE IF NOT EXISTS shipments (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id          UUID NOT NULL REFERENCES food_batches(id) ON DELETE RESTRICT,
    distributor_id    UUID REFERENCES profiles(id),
    retailer_id       UUID REFERENCES profiles(id),
    status            TEXT NOT NULL DEFAULT 'PENDING'
                      CHECK (status IN ('PENDING','ASSIGNED','PICKED_UP','IN_TRANSIT','DELAYED','DELIVERED','REJECTED')),
    expected_delivery TIMESTAMPTZ,
    actual_delivery   TIMESTAMPTZ,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. Shipment Checkpoints
CREATE TABLE IF NOT EXISTS shipment_checkpoints (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shipment_id   UUID NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
    location      TEXT NOT NULL,
    status_update TEXT NOT NULL,
    recorded_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    notes         TEXT
);

-- 11. Temperature Records
CREATE TABLE IF NOT EXISTS temperature_records (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shipment_id   UUID NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
    checkpoint_id UUID REFERENCES shipment_checkpoints(id) ON DELETE SET NULL,
    temperature   NUMERIC NOT NULL,
    recorded_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 12. Quality Reports
CREATE TABLE IF NOT EXISTS quality_reports (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id     UUID NOT NULL REFERENCES food_batches(id) ON DELETE RESTRICT,
    inspector_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
    status       TEXT NOT NULL DEFAULT 'PENDING_INSPECTION'
                 CHECK (status IN ('PENDING_INSPECTION','APPROVED','WARNING','REJECTED')),
    temperature  NUMERIC,
    notes        TEXT,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 13. Notifications
CREATE TABLE IF NOT EXISTS notifications (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    type       TEXT NOT NULL,
    payload    JSONB NOT NULL DEFAULT '{}',
    is_read    BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 14. Delivery Confirmations
CREATE TABLE IF NOT EXISTS delivery_confirmations (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shipment_id  UUID NOT NULL REFERENCES shipments(id) ON DELETE RESTRICT,
    retailer_id  UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
    confirmed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    remarks      TEXT
);

-- 15. Activity Logs
CREATE TABLE IF NOT EXISTS activity_logs (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID REFERENCES profiles(id) ON DELETE SET NULL,
    action      TEXT NOT NULL,
    details     JSONB,
    ip_address  TEXT,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- Indexes
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_profiles_email       ON profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_role        ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_food_batches_batch   ON food_batches(batch_id);
CREATE INDEX IF NOT EXISTS idx_food_batches_supplier ON food_batches(supplier_id);
CREATE INDEX IF NOT EXISTS idx_shipments_status     ON shipments(status);
CREATE INDEX IF NOT EXISTS idx_shipments_distributor ON shipments(distributor_id);
CREATE INDEX IF NOT EXISTS idx_shipments_retailer   ON shipments(retailer_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user   ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_user   ON activity_logs(user_id);

-- ============================================================
-- Row Level Security (enable per table)
-- ============================================================
ALTER TABLE profiles              ENABLE ROW LEVEL SECURITY;
ALTER TABLE food_batches          ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipments             ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipment_checkpoints  ENABLE ROW LEVEL SECURITY;
ALTER TABLE temperature_records   ENABLE ROW LEVEL SECURITY;
ALTER TABLE quality_reports       ENABLE ROW LEVEL SECURITY;
ALTER TABLE qr_codes              ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications         ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_confirmations ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs         ENABLE ROW LEVEL SECURITY;
ALTER TABLE products              ENABLE ROW LEVEL SECURITY;

-- Because our backend uses the SERVICE_ROLE key (which bypasses RLS),
-- RLS policies mainly protect against direct Supabase client access.
-- The service_role key ignores RLS by design, so server-side logic
-- handles authorization in the Express routes.

-- Allow service_role full access (default behavior with service key)
-- For client-side Supabase usage, add per-role policies here as needed.
