CREATE TYPE "ApartmentStartMode" AS ENUM ('CLEAN', 'BASIC_LAYOUT');

CREATE TYPE "ApartmentKitchenStyle" AS ENUM ('OPEN', 'CLOSED', 'COMPACT');

CREATE TYPE "ApartmentLivingPreference" AS ENUM ('COMPACT', 'BALANCED', 'LARGE');

CREATE TABLE "apartment_templates" (
  "id" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "targetAreaSqm" INTEGER NOT NULL,
  "minAreaSqm" INTEGER NOT NULL,
  "maxAreaSqm" INTEGER NOT NULL,
  "bedroomCount" INTEGER NOT NULL,
  "bathroomCount" INTEGER NOT NULL,
  "kitchenStyle" "ApartmentKitchenStyle" NOT NULL,
  "livingPreference" "ApartmentLivingPreference" NOT NULL,
  "balcony" BOOLEAN NOT NULL DEFAULT false,
  "accessibility" BOOLEAN NOT NULL DEFAULT false,
  "layoutNotes" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "apartment_templates_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "apartment_template_modules" (
  "id" TEXT NOT NULL,
  "apartmentTemplateId" TEXT NOT NULL,
  "moduleId" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "apartment_template_modules_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "client_apartment_designs" (
  "id" TEXT NOT NULL,
  "customerName" TEXT NOT NULL,
  "customerEmail" TEXT,
  "projectName" TEXT NOT NULL,
  "startMode" "ApartmentStartMode" NOT NULL,
  "desiredAreaSqm" INTEGER NOT NULL,
  "bedroomCount" INTEGER NOT NULL,
  "bathroomCount" INTEGER NOT NULL,
  "kitchenStyle" "ApartmentKitchenStyle" NOT NULL,
  "livingPreference" "ApartmentLivingPreference" NOT NULL,
  "balcony" BOOLEAN NOT NULL DEFAULT false,
  "accessibility" BOOLEAN NOT NULL DEFAULT false,
  "notes" TEXT,
  "matchedTemplateId" TEXT NOT NULL,
  "matchScore" INTEGER NOT NULL,
  "estimateId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "client_apartment_designs_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "apartment_templates_code_key" ON "apartment_templates"("code");

CREATE INDEX "apartment_templates_bedroomCount_idx" ON "apartment_templates"("bedroomCount");

CREATE INDEX "apartment_templates_targetAreaSqm_idx" ON "apartment_templates"("targetAreaSqm");

CREATE INDEX "apartment_template_modules_moduleId_idx" ON "apartment_template_modules"("moduleId");

CREATE UNIQUE INDEX "apartment_template_modules_apartmentTemplateId_moduleId_key" ON "apartment_template_modules"("apartmentTemplateId", "moduleId");

CREATE INDEX "client_apartment_designs_matchedTemplateId_idx" ON "client_apartment_designs"("matchedTemplateId");

CREATE INDEX "client_apartment_designs_estimateId_idx" ON "client_apartment_designs"("estimateId");

ALTER TABLE "apartment_template_modules"
ADD CONSTRAINT "apartment_template_modules_apartmentTemplateId_fkey"
FOREIGN KEY ("apartmentTemplateId") REFERENCES "apartment_templates"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "apartment_template_modules"
ADD CONSTRAINT "apartment_template_modules_moduleId_fkey"
FOREIGN KEY ("moduleId") REFERENCES "modules"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "client_apartment_designs"
ADD CONSTRAINT "client_apartment_designs_matchedTemplateId_fkey"
FOREIGN KEY ("matchedTemplateId") REFERENCES "apartment_templates"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "client_apartment_designs"
ADD CONSTRAINT "client_apartment_designs_estimateId_fkey"
FOREIGN KEY ("estimateId") REFERENCES "estimates"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
