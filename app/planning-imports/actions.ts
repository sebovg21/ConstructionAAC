"use server";

import { EstimateProjectType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { ActionState, errorState, successState } from "@/lib/action-state";
import { projectTypeLabels } from "@/lib/estimator";
import { buildPlanningImportLines, PlanningImportInput } from "@/lib/planning-import";
import { prisma } from "@/lib/prisma";
import {
  messageFromError,
  optionalText,
  parseEnumValue,
  parseInteger,
  parseNumber,
  requiredText,
  ValidationError,
} from "@/lib/validation";

const projectTypes = Object.keys(projectTypeLabels) as EstimateProjectType[];

function planningInput(formData: FormData): PlanningImportInput {
  return {
    bathroomCount: parseInteger(formData, "bathroomCount", "Bathroom count", 0),
    city: requiredText(formData, "city", "City"),
    clientName: requiredText(formData, "clientName", "Client"),
    country: requiredText(formData, "country", "Country"),
    floorAreaSqm: parseNumber(formData, "floorAreaSqm", "Floor area", 0),
    grossFloorAreaSqm: parseNumber(formData, "grossFloorAreaSqm", "Gross floor area", 1),
    kitchenCount: parseInteger(formData, "kitchenCount", "Kitchen count", 0),
    name: requiredText(formData, "name", "Planning import name"),
    numberOfFloors: parseInteger(formData, "numberOfFloors", "Number of floors", 1),
    numberOfUnits: parseInteger(formData, "numberOfUnits", "Number of units", 0),
    projectType: parseEnumValue(formData, "projectType", projectTypes, "Project type"),
    roofAreaSqm: parseNumber(formData, "roofAreaSqm", "Roof area", 0),
    sourceName: optionalText(formData, "sourceName"),
    wallAreaSqm: parseNumber(formData, "wallAreaSqm", "Wall area", 0),
  };
}

export async function createPlanningImport(_state: ActionState, formData: FormData) {
  try {
    const input = planningInput(formData);
    const catalog = await prisma.module.findMany();
    const lines = buildPlanningImportLines(input, catalog);

    if (lines.length === 0) {
      throw new ValidationError("No matching AAC catalog modules were found for the imported planning data.");
    }

    const created = await prisma.$transaction(async (tx) => {
      const estimate = await tx.estimate.create({
        data: {
          city: input.city,
          clientName: input.clientName,
          country: input.country,
          grossFloorAreaSqm: Math.round(input.grossFloorAreaSqm),
          installationMarkupPercent: 10,
          lines: {
            create: lines.map((line) => ({
              moduleId: line.moduleId,
              moduleName: line.moduleName,
              moduleType: line.moduleType,
              productionHours: line.productionHours,
              quantity: line.quantity,
              unitCostCents: line.unitCostCents,
              weightKg: line.weightKg,
            })),
          },
          logisticsMarkupPercent: 8,
          name: `${input.name} Estimate`,
          numberOfFloors: input.numberOfFloors,
          numberOfUnits: input.numberOfUnits,
          overheadPercent: 12,
          profitMarginPercent: 18,
          projectType: input.projectType,
          status: "DRAFT",
        },
        select: { id: true },
      });

      return tx.planningImport.create({
        data: {
          bathroomCount: input.bathroomCount,
          city: input.city,
          clientName: input.clientName,
          country: input.country,
          estimateId: estimate.id,
          floorAreaSqm: input.floorAreaSqm,
          grossFloorAreaSqm: input.grossFloorAreaSqm,
          kitchenCount: input.kitchenCount,
          lines: {
            create: lines,
          },
          name: input.name,
          numberOfFloors: input.numberOfFloors,
          numberOfUnits: input.numberOfUnits,
          projectType: input.projectType,
          roofAreaSqm: input.roofAreaSqm,
          sourceName: input.sourceName,
          status: "MODULE_PLAN_CREATED",
          wallAreaSqm: input.wallAreaSqm,
        },
        select: { id: true },
      });
    });

    revalidatePath("/");
    revalidatePath("/estimators");
    revalidatePath("/planning-imports");
    return successState(`Planning import created. Module plan ${created.id.slice(0, 8)} is ready.`);
  } catch (error) {
    return errorState(messageFromError(error));
  }
}
