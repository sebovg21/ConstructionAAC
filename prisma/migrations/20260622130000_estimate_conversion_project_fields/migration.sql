ALTER TABLE "projects"
ADD COLUMN "projectType" "EstimateProjectType",
ADD COLUMN "estimatedProjectCostCents" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "estimatedProductionHours" DOUBLE PRECISION NOT NULL DEFAULT 0;

CREATE INDEX "projects_projectType_idx" ON "projects"("projectType");
