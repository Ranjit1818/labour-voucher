-- ══════════════════════════════════════════════════════════════════
-- Supabase SQL Setup for Vidwat Associates Payment Voucher
-- Run this in Supabase SQL Editor
-- ══════════════════════════════════════════════════════════════════

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ── Vouchers table ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS vouchers (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  voucher_no TEXT NOT NULL,
  date DATE,
  project_site TEXT,
  cost_ledger_head TEXT,
  payee_name TEXT,
  payee_contact_pan_gst TEXT,
  bill_invoice_ref TEXT,
  payment_mode TEXT CHECK (payment_mode IN ('cash', 'cheque_dd', 'bank_transfer', 'upi_digital')),
  bank_upi_app TEXT,
  cheque_utr_ref_no TEXT,
  instrument_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── Voucher line items table ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS voucher_items (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  voucher_id UUID REFERENCES vouchers(id) ON DELETE CASCADE,
  sl INTEGER NOT NULL,
  particulars TEXT,
  ref_qty TEXT,
  amount DECIMAL(12, 2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── Enable Row Level Security ────────────────────────────────────
ALTER TABLE vouchers ENABLE ROW LEVEL SECURITY;
ALTER TABLE voucher_items ENABLE ROW LEVEL SECURITY;

-- ── Policies (allow all for anon key — adjust for production) ────
CREATE POLICY "Allow all on vouchers" ON vouchers
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all on voucher_items" ON voucher_items
  FOR ALL USING (true) WITH CHECK (true);

-- ── Index for faster lookups ─────────────────────────────────────
CREATE INDEX idx_voucher_items_voucher_id ON voucher_items(voucher_id);
CREATE INDEX idx_vouchers_created_at ON vouchers(created_at DESC);
