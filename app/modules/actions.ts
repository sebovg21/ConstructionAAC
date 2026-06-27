"use server";

import { ModuleStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { ActionState, errorState, successState } from "@/lib/action-state";
import { prisma } from "@/lib/prisma";
import {
  messageFromError,
  optionalText,
  parseEnumValue,
  parseInteger,
  parseMoneyCents,
  parseNumber,
  requiredText,
} from "@/lib/validation";

type ModuleInput = {
  name: string;
  sku: string;
  description: string | null;
  moduleType: string;
  lengthMm: number;
  widthMm: number;
  heightMm: number;
  weightKg: number;
  unitCostCents: number;
  productionHours: number;
  status: ModuleStatus;
};

function moduleStatus(formData: FormData) {
  return parseEnumValue(formData, "status", Object.values(ModuleStatus), "Status");
}

function moduleInput(formData: FormData): ModuleInput {
  return {
    name: requiredText(formData, "name", "Name"),
    sku: requiredText(formData, "sku", "SKU").toUpperCase(),
    description: optionalText(formData, "description"),
    moduleType: requiredText(formData, "moduleType", "Type"),
    lengthMm: parseInteger(formData, "lengthMm", "Length", 0),
    widthMm: parseInteger(formData, "widthMm", "Width", 0),
    heightMm: parseInteger(formData, "heightMm", "Height", 0),
    weightKg: parseInteger(formData, "weightKg", "Weight", 0),
    unitCostCents: parseMoneyCents(formData, "unitCost", "Unit cost"),
    productionHours: parseNumber(formData, "productionHours", "Production time", 0),
    status: moduleStatus(formData),
  };
}

export async function createModule(_state: ActionState, formData: FormData) {
  try {
    await prisma.module.create({
      data: moduleInput(formData),
    });

    revalidatePath("/modules");
    revalidatePath("/");
    return successState("Module created.");
  } catch (error) {
    return errorState(messageFromError(error));
  }
}

export async function updateModule(id: string, _state: ActionState, formData: FormData) {
  try {
    await prisma.module.update({
      where: { id },
      data: moduleInput(formData),
    });

    revalidatePath("/modules");
    revalidatePath("/");
    return successState("Module updated.");
  } catch (error) {
    return errorState(messageFromError(error));
  }
}

export async function deleteModule(id: string, _state: ActionState, _formData: FormData) {
  try {
    await prisma.module.delete({
      where: { id },
    });

    revalidatePath("/modules");
    revalidatePath("/");
    return successState("Module deleted.");
  } catch {
    return errorState("Module could not be deleted. Remove related project assignments or production runs first.");
  }
}
