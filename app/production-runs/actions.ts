"use server";

import { ProductionRunStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { ActionState, errorState, successState } from "@/lib/action-state";
import { lineProductionHours } from "@/lib/calculations";
import { prisma } from "@/lib/prisma";
import { messageFromError, parseEnumValue } from "@/lib/validation";

function productionRunStatus(formData: FormData) {
  const allowedStatuses: ProductionRunStatus[] = ["PLANNED", "IN_PROGRESS", "COMPLETED", "CANCELLED"];
  return parseEnumValue(formData, "status", allowedStatuses, "Status");
}

export async function generateProductionRuns(_state: ActionState, _formData: FormData) {
  try {
    const demand = await prisma.projectModule.findMany({
      where: {
        project: {
          status: "ACTIVE",
        },
      },
      include: {
        module: true,
      },
    });

    const demandByModule = new Map<
      string,
      {
        module: (typeof demand)[number]["module"];
        quantity: number;
      }
    >();

    for (const item of demand) {
      const existing = demandByModule.get(item.moduleId);

      if (existing) {
        existing.quantity += item.quantity;
      } else {
        demandByModule.set(item.moduleId, {
          module: item.module,
          quantity: item.quantity,
        });
      }
    }

    const now = new Date();
    const plannedEndAt = new Date(now);
    plannedEndAt.setDate(plannedEndAt.getDate() + 14);

    for (const item of demandByModule.values()) {
      const runNumber = `RUN-${item.module.sku}`;
      const existingRun = await prisma.productionRun.findUnique({
        where: { runNumber },
        select: { id: true, status: true },
      });

      if (existingRun) {
        if (existingRun.status === "COMPLETED" || existingRun.status === "CANCELLED") {
          continue;
        }

        await prisma.productionRun.update({
          where: { id: existingRun.id },
          data: {
            moduleId: item.module.id,
            quantityPlanned: item.quantity,
            productionHours: lineProductionHours(item.module, item.quantity),
          },
        });
        continue;
      }

      await prisma.productionRun.create({
        data: {
          moduleId: item.module.id,
          runNumber,
          status: "PLANNED",
          factoryLine: "AAC Line 1",
          plannedStartAt: now,
          plannedEndAt,
          quantityPlanned: item.quantity,
          productionHours: lineProductionHours(item.module, item.quantity),
          notes: "Generated from active project module demand.",
        },
      });
    }

    revalidatePath("/production-runs");
    revalidatePath("/");
    return successState("Production runs generated.");
  } catch {
    return errorState("Production runs could not be generated. Please try again.");
  }
}

export async function updateProductionRunStatus(id: string, _state: ActionState, formData: FormData) {
  try {
    const status = productionRunStatus(formData);

    await prisma.productionRun.update({
      where: { id },
      data: {
        status,
        completedAt: status === "COMPLETED" ? new Date() : null,
      },
    });

    revalidatePath("/production-runs");
    revalidatePath("/");
    return successState("Run status updated.");
  } catch (error) {
    return errorState(messageFromError(error));
  }
}
