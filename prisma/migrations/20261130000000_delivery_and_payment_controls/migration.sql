-- Payment window and proof for transfer orders, and a record of delivery attempts.
ALTER TABLE "Order"
  ADD COLUMN IF NOT EXISTS "paymentDueAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "paymentProof" TEXT,
  ADD COLUMN IF NOT EXISTS "deliveryAttempts" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "failureReason" TEXT,
  -- NOT NULL with a zero default: an increment on a NULL column stays NULL in SQL.
  ADD COLUMN IF NOT EXISTS "courierCompensation" INTEGER NOT NULL DEFAULT 0;

-- The sweep that releases unpaid transfer orders scans by due time.
CREATE INDEX IF NOT EXISTS "Order_paymentDueAt_idx" ON "Order"("paymentDueAt");
