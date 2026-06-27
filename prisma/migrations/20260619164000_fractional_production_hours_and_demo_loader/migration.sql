-- AlterTable
ALTER TABLE "modules"
ALTER COLUMN "productionHours" SET DATA TYPE DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "production_runs"
ALTER COLUMN "productionHours" SET DATA TYPE DOUBLE PRECISION;
