-- Used parts sold honestly next to new ones: every product and order line records its condition.
DO $$ BEGIN
  CREATE TYPE "ProductCondition" AS ENUM ('NEW', 'USED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "Product"
  ADD COLUMN IF NOT EXISTS "condition" "ProductCondition" NOT NULL DEFAULT 'NEW',
  ADD COLUMN IF NOT EXISTS "conditionNote" TEXT;
CREATE INDEX IF NOT EXISTS "Product_condition_idx" ON "Product"("condition");

ALTER TABLE "OrderItem"
  ADD COLUMN IF NOT EXISTS "condition" "ProductCondition" NOT NULL DEFAULT 'NEW';
