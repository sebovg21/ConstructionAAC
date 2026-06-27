"use server";

import { ProjectStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { ActionState, errorState, successState } from "@/lib/action-state";
import { prisma } from "@/lib/prisma";
import {
  messageFromError,
  optionalText,
  parseEnumValue,
  parseMoneyCents,
  parseOptionalDate,
  requiredText,
} from "@/lib/validation";

type ProjectInput = {
  name: string;
  clientName: string;
  siteAddress: string;
  status: ProjectStatus;
  startDate: Date | null;
  targetEndDate: Date | null;
  budgetCents: number;
  description: string | null;
};

function projectStatus(formData: FormData) {
  return parseEnumValue(formData, "status", Object.values(ProjectStatus), "Status");
}

function projectInput(formData: FormData): ProjectInput {
  return {
    name: requiredText(formData, "name", "Project name"),
    clientName: requiredText(formData, "clientName", "Client"),
    siteAddress: requiredText(formData, "siteAddress", "Location"),
    status: projectStatus(formData),
    startDate: parseOptionalDate(formData, "startDate", "Start date"),
    targetEndDate: parseOptionalDate(formData, "targetEndDate", "Target completion date"),
    budgetCents: parseMoneyCents(formData, "budget", "Budget"),
    description: optionalText(formData, "description"),
  };
}

function projectCode(name: string) {
  const prefix =
    name
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 16) || "PROJECT";

  return `${prefix}-${Date.now().toString(36).toUpperCase()}`;
}

async function defaultOwnerId() {
  const owner = await prisma.user.upsert({
    where: { email: "admin@constructioniq.example" },
    update: {},
    create: {
      name: "ConstructionIQ Admin",
      email: "admin@constructioniq.example",
      role: "ADMIN",
    },
  });

  return owner.id;
}

export async function createProject(_state: ActionState, formData: FormData) {
  try {
    const input = projectInput(formData);

    await prisma.project.create({
      data: {
        ...input,
        code: projectCode(input.name),
        ownerId: await defaultOwnerId(),
      },
    });

    revalidatePath("/projects");
    revalidatePath("/");
    return successState("Project created.");
  } catch (error) {
    return errorState(messageFromError(error));
  }
}

export async function updateProject(id: string, _state: ActionState, formData: FormData) {
  try {
    await prisma.project.update({
      where: { id },
      data: projectInput(formData),
    });

    revalidatePath("/projects");
    revalidatePath("/");
    return successState("Project updated.");
  } catch (error) {
    return errorState(messageFromError(error));
  }
}

export async function deleteProject(id: string, _state: ActionState, _formData: FormData) {
  try {
    await prisma.project.delete({
      where: { id },
    });

    revalidatePath("/projects");
    revalidatePath("/");
    return successState("Project deleted.");
  } catch {
    return errorState("Project could not be deleted. Remove related records first.");
  }
}
