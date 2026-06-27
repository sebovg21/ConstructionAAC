"use server";

import { revalidatePath } from "next/cache";
import { ActionState, errorState, successState } from "@/lib/action-state";
import { prisma } from "@/lib/prisma";
import { messageFromError, parseInteger, requiredText } from "@/lib/validation";

export async function assignModule(projectId: string, _state: ActionState, formData: FormData) {
  try {
    const moduleId = requiredText(formData, "moduleId", "Module");
    const quantity = parseInteger(formData, "quantity", "Quantity", 1);

    await prisma.projectModule.upsert({
      where: {
        projectId_moduleId: {
          projectId,
          moduleId,
        },
      },
      update: {
        quantity: {
          increment: quantity,
        },
      },
      create: {
        projectId,
        moduleId,
        quantity,
      },
    });

    revalidatePath(`/projects/${projectId}`);
    revalidatePath("/projects");
    revalidatePath("/");
    return successState("Module assigned.");
  } catch (error) {
    return errorState(messageFromError(error));
  }
}

export async function updateAssignmentQuantity(
  projectId: string,
  assignmentId: string,
  _state: ActionState,
  formData: FormData,
) {
  try {
    await prisma.projectModule.update({
      where: {
        id: assignmentId,
        projectId,
      },
      data: {
        quantity: parseInteger(formData, "quantity", "Quantity", 1),
      },
    });

    revalidatePath(`/projects/${projectId}`);
    revalidatePath("/projects");
    return successState("Quantity updated.");
  } catch (error) {
    return errorState(messageFromError(error));
  }
}

export async function removeAssignment(projectId: string, assignmentId: string, _state: ActionState, _formData: FormData) {
  try {
    await prisma.projectModule.delete({
      where: {
        id: assignmentId,
        projectId,
      },
    });

    revalidatePath(`/projects/${projectId}`);
    revalidatePath("/projects");
    revalidatePath("/");
    return successState("Module removed.");
  } catch {
    return errorState("Module assignment could not be removed.");
  }
}
