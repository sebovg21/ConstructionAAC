-- AlterEnum
ALTER TYPE "ProductionRunStatus" ADD VALUE IF NOT EXISTS 'PLANNED';
ALTER TYPE "ProductionRunStatus" ADD VALUE IF NOT EXISTS 'COMPLETED';
ALTER TYPE "ProductionRunStatus" ADD VALUE IF NOT EXISTS 'CANCELLED';

-- AlterTable
ALTER TABLE "production_runs"
ADD COLUMN "moduleId" TEXT,
ADD COLUMN "productionHours" INTEGER NOT NULL DEFAULT 0,
ALTER COLUMN "projectModuleId" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "production_runs_moduleId_idx" ON "production_runs"("moduleId");

-- AddForeignKey
ALTER TABLE "production_runs"
ADD CONSTRAINT "production_runs_moduleId_fkey"
FOREIGN KEY ("moduleId") REFERENCES "modules"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
