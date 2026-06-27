-- CreateTable
CREATE TABLE "factory_settings" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT 'default',
    "productionLines" INTEGER NOT NULL DEFAULT 2,
    "workingHoursPerDay" INTEGER NOT NULL DEFAULT 8,
    "workingDaysPerWeek" INTEGER NOT NULL DEFAULT 5,
    "utilizationTarget" INTEGER NOT NULL DEFAULT 85,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "factory_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "factory_settings_name_key" ON "factory_settings"("name");
