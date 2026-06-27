-- AlterTable
ALTER TABLE "modules"
ADD COLUMN "unitCostCents" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "productionHours" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "status" "ModuleStatus" NOT NULL DEFAULT 'DESIGN';

-- DropForeignKey
ALTER TABLE "project_modules" DROP CONSTRAINT "project_modules_moduleId_fkey";

-- AddForeignKey
ALTER TABLE "project_modules"
ADD CONSTRAINT "project_modules_moduleId_fkey"
FOREIGN KEY ("moduleId") REFERENCES "modules"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
