CREATE TABLE "planning_imports" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "clientName" TEXT NOT NULL,
  "projectType" "EstimateProjectType" NOT NULL,
  "country" TEXT NOT NULL,
  "city" TEXT NOT NULL,
  "sourceName" TEXT,
  "numberOfUnits" INTEGER NOT NULL,
  "numberOfFloors" INTEGER NOT NULL,
  "grossFloorAreaSqm" DOUBLE PRECISION NOT NULL,
  "wallAreaSqm" DOUBLE PRECISION NOT NULL,
  "floorAreaSqm" DOUBLE PRECISION NOT NULL,
  "roofAreaSqm" DOUBLE PRECISION NOT NULL,
  "bathroomCount" INTEGER NOT NULL,
  "kitchenCount" INTEGER NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'MODULE_PLAN_CREATED',
  "estimateId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "planning_imports_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "planning_import_lines" (
  "id" TEXT NOT NULL,
  "planningImportId" TEXT NOT NULL,
  "moduleId" TEXT NOT NULL,
  "moduleName" TEXT NOT NULL,
  "moduleSku" TEXT NOT NULL,
  "moduleType" TEXT NOT NULL,
  "sourceMetric" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL,
  "unitCostCents" INTEGER NOT NULL,
  "weightKg" INTEGER NOT NULL,
  "productionHours" DOUBLE PRECISION NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "planning_import_lines_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "planning_imports_estimateId_idx" ON "planning_imports"("estimateId");

CREATE INDEX "planning_imports_projectType_idx" ON "planning_imports"("projectType");

CREATE INDEX "planning_import_lines_moduleId_idx" ON "planning_import_lines"("moduleId");

CREATE UNIQUE INDEX "planning_import_lines_planningImportId_moduleId_key" ON "planning_import_lines"("planningImportId", "moduleId");

ALTER TABLE "planning_imports"
ADD CONSTRAINT "planning_imports_estimateId_fkey"
FOREIGN KEY ("estimateId") REFERENCES "estimates"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "planning_import_lines"
ADD CONSTRAINT "planning_import_lines_planningImportId_fkey"
FOREIGN KEY ("planningImportId") REFERENCES "planning_imports"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "planning_import_lines"
ADD CONSTRAINT "planning_import_lines_moduleId_fkey"
FOREIGN KEY ("moduleId") REFERENCES "modules"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
