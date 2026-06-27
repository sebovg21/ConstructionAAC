-- AlterTable
ALTER TABLE "projects"
ADD COLUMN "budgetCents" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "description" TEXT;
