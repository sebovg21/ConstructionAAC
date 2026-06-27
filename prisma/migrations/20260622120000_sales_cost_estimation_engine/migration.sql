-- CreateEnum
CREATE TYPE "EstimateProjectType" AS ENUM (
  'RESIDENTIAL',
  'STUDENT_HOUSING',
  'HOTEL',
  'HEALTHCARE',
  'WORKFORCE_HOUSING',
  'MIXED_USE',
  'OFFICE'
);

-- CreateEnum
CREATE TYPE "EstimateStatus" AS ENUM (
  'DRAFT',
  'AWAITING_APPROVAL',
  'APPROVED',
  'CONVERTED',
  'ARCHIVED'
);

-- CreateTable
CREATE TABLE "estimates" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "clientName" TEXT NOT NULL,
  "projectType" "EstimateProjectType" NOT NULL,
  "country" TEXT NOT NULL,
  "city" TEXT NOT NULL,
  "numberOfUnits" INTEGER NOT NULL,
  "numberOfFloors" INTEGER NOT NULL,
  "grossFloorAreaSqm" INTEGER NOT NULL,
  "overheadPercent" INTEGER NOT NULL DEFAULT 12,
  "logisticsMarkupPercent" INTEGER NOT NULL DEFAULT 8,
  "installationMarkupPercent" INTEGER NOT NULL DEFAULT 10,
  "profitMarginPercent" INTEGER NOT NULL DEFAULT 18,
  "status" "EstimateStatus" NOT NULL DEFAULT 'AWAITING_APPROVAL',
  "convertedProjectId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "estimates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "estimate_lines" (
  "id" TEXT NOT NULL,
  "estimateId" TEXT NOT NULL,
  "moduleId" TEXT NOT NULL,
  "moduleName" TEXT NOT NULL,
  "moduleType" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL,
  "unitCostCents" INTEGER NOT NULL,
  "weightKg" INTEGER NOT NULL,
  "productionHours" DOUBLE PRECISION NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "estimate_lines_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "estimates_projectType_idx" ON "estimates"("projectType");

-- CreateIndex
CREATE INDEX "estimates_status_idx" ON "estimates"("status");

-- CreateIndex
CREATE INDEX "estimates_convertedProjectId_idx" ON "estimates"("convertedProjectId");

-- CreateIndex
CREATE INDEX "estimate_lines_estimateId_idx" ON "estimate_lines"("estimateId");

-- CreateIndex
CREATE INDEX "estimate_lines_moduleId_idx" ON "estimate_lines"("moduleId");

-- CreateIndex
CREATE UNIQUE INDEX "estimate_lines_estimateId_moduleId_key" ON "estimate_lines"("estimateId", "moduleId");

-- AddForeignKey
ALTER TABLE "estimates"
ADD CONSTRAINT "estimates_convertedProjectId_fkey"
FOREIGN KEY ("convertedProjectId") REFERENCES "projects"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "estimate_lines"
ADD CONSTRAINT "estimate_lines_estimateId_fkey"
FOREIGN KEY ("estimateId") REFERENCES "estimates"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "estimate_lines"
ADD CONSTRAINT "estimate_lines_moduleId_fkey"
FOREIGN KEY ("moduleId") REFERENCES "modules"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
