"use server";

import {
  ApartmentKitchenStyle,
  ApartmentLivingPreference,
  ApartmentStartMode,
  Prisma,
} from "@prisma/client";
import { revalidatePath } from "next/cache";
import { ActionState, errorState, successState } from "@/lib/action-state";
import {
  ApartmentPreferenceInput,
  kitchenStyleLabels,
  livingPreferenceLabels,
  matchApartmentTemplate,
  standardApartmentTemplates,
  startModeLabels,
} from "@/lib/apartment-configurator";
import { prisma } from "@/lib/prisma";
import {
  messageFromError,
  optionalText,
  parseEnumValue,
  parseInteger,
  requiredText,
  ValidationError,
} from "@/lib/validation";

const startModes = Object.keys(startModeLabels) as ApartmentStartMode[];
const kitchenStyles = Object.keys(kitchenStyleLabels) as ApartmentKitchenStyle[];
const livingPreferences = Object.keys(livingPreferenceLabels) as ApartmentLivingPreference[];

function checkboxValue(formData: FormData, key: string) {
  return formData.get(key) === "on";
}

function preferenceInput(formData: FormData): ApartmentPreferenceInput {
  return {
    accessibility: checkboxValue(formData, "accessibility"),
    balcony: checkboxValue(formData, "balcony"),
    bathroomCount: parseInteger(formData, "bathroomCount", "Bathrooms", 1, 3),
    bedroomCount: parseInteger(formData, "bedroomCount", "Bedrooms", 0, 4),
    customerEmail: optionalText(formData, "customerEmail"),
    customerName: requiredText(formData, "customerName", "Customer name"),
    desiredAreaSqm: parseInteger(formData, "desiredAreaSqm", "Desired apartment size", 25, 130),
    kitchenStyle: parseEnumValue(formData, "kitchenStyle", kitchenStyles, "Kitchen style"),
    livingPreference: parseEnumValue(formData, "livingPreference", livingPreferences, "Living room preference"),
    notes: optionalText(formData, "notes"),
    projectName: requiredText(formData, "projectName", "Project name"),
    startMode: parseEnumValue(formData, "startMode", startModes, "Start mode"),
  };
}

export async function ensureApartmentTemplates(_state: ActionState, _formData: FormData) {
  try {
    const modules = await prisma.module.findMany();
    const modulesBySku = new Map(modules.map((module) => [module.sku, module]));

    for (const template of standardApartmentTemplates) {
      const missingSku = Object.keys(template.modules).find((sku) => !modulesBySku.has(sku));

      if (missingSku) {
        throw new ValidationError(`Catalog module ${missingSku} is required before apartment templates can be created.`);
      }

      const savedTemplate = await prisma.apartmentTemplate.upsert({
        where: { code: template.code },
        update: {
          accessibility: template.accessibility,
          balcony: template.balcony,
          bathroomCount: template.bathroomCount,
          bedroomCount: template.bedroomCount,
          description: template.description,
          kitchenStyle: template.kitchenStyle,
          layoutNotes: template.layoutNotes,
          livingPreference: template.livingPreference,
          maxAreaSqm: template.maxAreaSqm,
          minAreaSqm: template.minAreaSqm,
          name: template.name,
          targetAreaSqm: template.targetAreaSqm,
        },
        create: {
          accessibility: template.accessibility,
          balcony: template.balcony,
          bathroomCount: template.bathroomCount,
          bedroomCount: template.bedroomCount,
          code: template.code,
          description: template.description,
          kitchenStyle: template.kitchenStyle,
          layoutNotes: template.layoutNotes,
          livingPreference: template.livingPreference,
          maxAreaSqm: template.maxAreaSqm,
          minAreaSqm: template.minAreaSqm,
          name: template.name,
          targetAreaSqm: template.targetAreaSqm,
        },
        select: { id: true },
      });

      for (const [sku, quantity] of Object.entries(template.modules)) {
        const module = modulesBySku.get(sku);

        if (!module) {
          continue;
        }

        await prisma.apartmentTemplateModule.upsert({
          where: {
            apartmentTemplateId_moduleId: {
              apartmentTemplateId: savedTemplate.id,
              moduleId: module.id,
            },
          },
          update: { quantity },
          create: {
            apartmentTemplateId: savedTemplate.id,
            moduleId: module.id,
            quantity,
          },
        });
      }
    }

    revalidatePath("/");
    revalidatePath("/client-configurator");
    return successState("Standard apartment templates are ready.");
  } catch (error) {
    return errorState(messageFromError(error));
  }
}

export async function createClientApartmentDesign(_state: ActionState, formData: FormData) {
  try {
    const input = preferenceInput(formData);
    const templates = await prisma.apartmentTemplate.findMany({
      include: {
        modules: {
          include: { module: true },
        },
      },
    });

    if (templates.length === 0) {
      throw new ValidationError("Standard apartment templates are not ready yet.");
    }

    const match = matchApartmentTemplate(input, templates);

    if (!match) {
      throw new ValidationError("No matching apartment template was found.");
    }

    const estimateLines = match.template.modules.map((templateModule) => ({
      moduleId: templateModule.moduleId,
      moduleName: templateModule.module.name,
      moduleType: templateModule.module.moduleType,
      productionHours: templateModule.module.productionHours,
      quantity: templateModule.quantity,
      unitCostCents: templateModule.module.unitCostCents,
      weightKg: templateModule.module.weightKg,
    }));

    const result = await prisma.$transaction(async (tx) => {
      const estimate = await tx.estimate.create({
        data: {
          city: "Customer selection",
          clientName: input.customerName,
          country: "Germany",
          grossFloorAreaSqm: input.desiredAreaSqm,
          installationMarkupPercent: 10,
          lines: {
            create: estimateLines,
          },
          logisticsMarkupPercent: 8,
          name: `${input.projectName} - ${match.template.name}`,
          numberOfFloors: 1,
          numberOfUnits: 1,
          overheadPercent: 12,
          profitMarginPercent: 18,
          projectType: "RESIDENTIAL",
          status: "DRAFT",
        },
        select: { id: true },
      });

      const design = await tx.clientApartmentDesign.create({
        data: {
          accessibility: input.accessibility,
          balcony: input.balcony,
          bathroomCount: input.bathroomCount,
          bedroomCount: input.bedroomCount,
          customerEmail: input.customerEmail,
          customerName: input.customerName,
          desiredAreaSqm: input.desiredAreaSqm,
          estimateId: estimate.id,
          kitchenStyle: input.kitchenStyle,
          livingPreference: input.livingPreference,
          matchScore: match.score,
          matchedTemplateId: match.template.id,
          notes: input.notes,
          projectName: input.projectName,
          startMode: input.startMode,
        },
        select: {
          id: true,
          matchScore: true,
          matchedTemplate: {
            select: { name: true },
          },
        },
      });

      return design;
    });

    revalidatePath("/");
    revalidatePath("/client-configurator");
    revalidatePath("/estimators");
    return successState(`Matched to ${result.matchedTemplate.name} with ${result.matchScore}% confidence. Draft estimate created.`);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      return errorState("The client apartment design could not be saved.");
    }

    return errorState(messageFromError(error));
  }
}
