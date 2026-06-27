"use server";

import { revalidatePath } from "next/cache";
import { ActionState, errorState, successState } from "@/lib/action-state";
import { prisma } from "@/lib/prisma";
import { messageFromError, parseInteger } from "@/lib/validation";

export async function updateFactorySettings(_state: ActionState, formData: FormData) {
  try {
    const productionLines = parseInteger(formData, "productionLines", "Production lines", 1);
    const workingHoursPerDay = parseInteger(formData, "workingHoursPerDay", "Working hours per day", 1, 24);
    const workingDaysPerWeek = parseInteger(formData, "workingDaysPerWeek", "Working days per week", 1, 7);
    const utilizationTarget = parseInteger(formData, "utilizationTarget", "Utilization target", 1, 100);

    await prisma.factorySettings.upsert({
      where: { name: "default" },
      update: {
        productionLines,
        workingHoursPerDay,
        workingDaysPerWeek,
        utilizationTarget,
      },
      create: {
        name: "default",
        productionLines,
        workingHoursPerDay,
        workingDaysPerWeek,
        utilizationTarget,
      },
    });

    revalidatePath("/factory-settings");
    revalidatePath("/production-runs");
    revalidatePath("/");
    return successState("Factory settings saved.");
  } catch (error) {
    return errorState(messageFromError(error));
  }
}
