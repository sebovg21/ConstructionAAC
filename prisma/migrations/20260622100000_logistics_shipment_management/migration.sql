-- Normalize old shipment statuses before replacing the enum with logistics statuses.
ALTER TYPE "ShipmentStatus" RENAME TO "ShipmentStatus_old";

CREATE TYPE "ShipmentStatus" AS ENUM (
  'PLANNED',
  'LOADING',
  'IN_TRANSIT',
  'DELIVERED',
  'INSTALLED'
);

ALTER TABLE "shipments"
ALTER COLUMN "status" DROP DEFAULT;

ALTER TABLE "shipments"
ALTER COLUMN "status" TYPE "ShipmentStatus"
USING (
  CASE "status"::text
    WHEN 'SCHEDULED' THEN 'PLANNED'
    WHEN 'DELAYED' THEN 'IN_TRANSIT'
    WHEN 'CANCELLED' THEN 'PLANNED'
    ELSE "status"::text
  END
)::"ShipmentStatus";

ALTER TABLE "shipments"
ALTER COLUMN "status" SET DEFAULT 'PLANNED';

DROP TYPE "ShipmentStatus_old";

ALTER TABLE "shipments"
ADD COLUMN "productionRunId" TEXT,
ADD COLUMN "truckNumber" TEXT NOT NULL DEFAULT '',
ADD COLUMN "departureDate" TIMESTAMP(3),
ADD COLUMN "eta" TIMESTAMP(3),
ADD COLUMN "weightKg" INTEGER NOT NULL DEFAULT 0;

UPDATE "shipments"
SET
  "departureDate" = COALESCE("departureDate", "scheduledShipAt"),
  "eta" = COALESCE("eta", "deliveredAt", "scheduledShipAt" + INTERVAL '1 day');

CREATE INDEX "shipments_productionRunId_idx" ON "shipments"("productionRunId");

ALTER TABLE "shipments"
ADD CONSTRAINT "shipments_productionRunId_fkey"
FOREIGN KEY ("productionRunId") REFERENCES "production_runs"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
