-- Normalize legacy status values before recreating the enum without COMPLETE.
UPDATE "production_runs"
SET "status" = 'COMPLETED'
WHERE "status" = 'COMPLETE';

ALTER TYPE "ProductionRunStatus" RENAME TO "ProductionRunStatus_old";

CREATE TYPE "ProductionRunStatus" AS ENUM (
  'PLANNED',
  'SCHEDULED',
  'IN_PROGRESS',
  'COMPLETED',
  'BLOCKED',
  'CANCELLED'
);

ALTER TABLE "production_runs"
ALTER COLUMN "status" DROP DEFAULT;

ALTER TABLE "production_runs"
ALTER COLUMN "status" TYPE "ProductionRunStatus"
USING "status"::text::"ProductionRunStatus";

ALTER TABLE "production_runs"
ALTER COLUMN "status" SET DEFAULT 'PLANNED';

DROP TYPE "ProductionRunStatus_old";
