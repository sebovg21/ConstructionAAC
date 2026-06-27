"use server";

import { EstimateProjectType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { ActionState, errorState, successState } from "@/lib/action-state";
import { lineCostCents, lineProductionHours } from "@/lib/calculations";
import { buildEstimateLines, calculateEstimateTotals, projectTypeLabels } from "@/lib/estimator";
import { prisma } from "@/lib/prisma";
import { messageFromError, parseEnumValue, parseInteger, requiredText, ValidationError } from "@/lib/validation";

const projectTypes = Object.keys(projectTypeLabels) as EstimateProjectType[];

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
    where: { email: "sales.estimator@constructioniq.example" },
    update: {},
    create: {
      email: "sales.estimator@constructioniq.example",
      name: "ConstructionIQ Sales Estimator",
      role: "ADMIN",
    },
  });

  return owner.id;
}

function financialAssumptions(formData: FormData) {
  return {
    installationMarkupPercent: parseInteger(formData, "installationMarkupPercent", "Installation markup", 0, 100),
    logisticsMarkupPercent: parseInteger(formData, "logisticsMarkupPercent", "Logistics markup", 0, 100),
    overheadPercent: parseInteger(formData, "overheadPercent", "Overhead", 0, 100),
    profitMarginPercent: parseInteger(formData, "profitMarginPercent", "Profit margin", 0, 95),
  };
}

function estimateInput(formData: FormData) {
  return {
    city: requiredText(formData, "city", "City"),
    clientName: requiredText(formData, "clientName", "Client"),
    country: requiredText(formData, "country", "Country"),
    grossFloorAreaSqm: parseInteger(formData, "grossFloorAreaSqm", "Gross floor area", 1),
    name: requiredText(formData, "name", "Estimate name"),
    numberOfFloors: parseInteger(formData, "numberOfFloors", "Number of floors", 1),
    numberOfUnits: parseInteger(formData, "numberOfUnits", "Number of units", 1),
    projectType: parseEnumValue(formData, "projectType", projectTypes, "Project type"),
  };
}

async function generateEstimateLines(input: ReturnType<typeof estimateInput>) {
  const catalog = await prisma.module.findMany();
  const lines = buildEstimateLines(input, catalog);

  if (lines.length === 0) {
    throw new ValidationError("No matching catalog modules were found for this project type.");
  }

  return lines;
}

export async function createEstimate(_state: ActionState, formData: FormData) {
  try {
    const input = estimateInput(formData);
    const assumptions = financialAssumptions(formData);
    const lines = await generateEstimateLines(input);

    await prisma.estimate.create({
      data: {
        ...input,
        ...assumptions,
        status: "DRAFT",
        lines: {
          create: lines,
        },
      },
    });

    revalidatePath("/");
    revalidatePath("/estimators");
    return successState("Estimate created.");
  } catch (error) {
    return errorState(messageFromError(error));
  }
}

export async function updateEstimateAssumptions(id: string, _state: ActionState, formData: FormData) {
  try {
    await prisma.estimate.update({
      where: { id },
      data: financialAssumptions(formData),
    });

    revalidatePath("/");
    revalidatePath("/estimators");
    return successState("Financial assumptions updated.");
  } catch (error) {
    return errorState(messageFromError(error));
  }
}

export async function duplicateEstimate(id: string, _state: ActionState, _formData: FormData) {
  try {
    const estimate = await prisma.estimate.findUniqueOrThrow({
      where: { id },
      include: { lines: true },
    });

    await prisma.estimate.create({
      data: {
        city: estimate.city,
        clientName: estimate.clientName,
        country: estimate.country,
        grossFloorAreaSqm: estimate.grossFloorAreaSqm,
        installationMarkupPercent: estimate.installationMarkupPercent,
        logisticsMarkupPercent: estimate.logisticsMarkupPercent,
        name: `${estimate.name} Scenario`,
        numberOfFloors: estimate.numberOfFloors,
        numberOfUnits: estimate.numberOfUnits,
        overheadPercent: estimate.overheadPercent,
        profitMarginPercent: estimate.profitMarginPercent,
        projectType: estimate.projectType,
        status: "DRAFT",
        lines: {
          create: estimate.lines.map((line) => ({
            moduleId: line.moduleId,
            moduleName: line.moduleName,
            moduleType: line.moduleType,
            productionHours: line.productionHours,
            quantity: line.quantity,
            unitCostCents: line.unitCostCents,
            weightKg: line.weightKg,
          })),
        },
      },
    });

    revalidatePath("/");
    revalidatePath("/estimators");
    return successState("Estimate duplicated.");
  } catch {
    return errorState("Estimate could not be duplicated.");
  }
}

export async function approveEstimate(id: string, _state: ActionState, _formData: FormData) {
  try {
    const estimate = await prisma.estimate.findUniqueOrThrow({
      where: { id },
      select: {
        convertedProjectId: true,
        status: true,
      },
    });

    if (estimate.convertedProjectId || estimate.status === "CONVERTED") {
      return errorState("Converted estimates cannot be approved again.");
    }

    await prisma.estimate.update({
      where: { id },
      data: { status: "APPROVED" },
    });

    revalidatePath("/");
    revalidatePath("/estimators");
    return successState("Estimate approved.");
  } catch {
    return errorState("Estimate could not be approved.");
  }
}

export async function convertEstimateToProject(id: string, _state: ActionState, _formData: FormData) {
  try {
    const estimate = await prisma.estimate.findUniqueOrThrow({
      where: { id },
      include: {
        convertedProject: {
          select: { id: true },
        },
        lines: true,
      },
    });

    if (estimate.convertedProjectId || estimate.convertedProject) {
      return errorState("This estimate has already been converted.");
    }

    if (estimate.status !== "APPROVED") {
      return errorState("Approve this estimate before converting it to a project.");
    }

    if (estimate.lines.length === 0) {
      return errorState("This estimate has no module quantities to convert.");
    }

    const factorySettings = await prisma.factorySettings.upsert({
      where: { name: "default" },
      update: {},
      create: { name: "default" },
    });
    const totals = calculateEstimateTotals(
      estimate.lines.map((line) => ({ module: line, quantity: line.quantity })),
      {
        installationMarkupPercent: estimate.installationMarkupPercent,
        logisticsMarkupPercent: estimate.logisticsMarkupPercent,
        overheadPercent: estimate.overheadPercent,
        profitMarginPercent: estimate.profitMarginPercent,
      },
      factorySettings,
      0,
    );
    const ownerId = await defaultOwnerId();

    const project = await prisma.$transaction(async (tx) => {
      const createdProject = await tx.project.create({
        data: {
          budgetCents: totals.recommendedSalesPriceCents,
          clientName: estimate.clientName,
          code: projectCode(estimate.name),
          description: `Converted from estimate. Project type: ${projectTypeLabels[estimate.projectType]}. Estimated production hours: ${totals.estimatedProductionHours.toLocaleString("en-US")}. Estimated project cost: ${(totals.totalProjectCostCents / 100).toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })}. Assumptions: overhead ${estimate.overheadPercent}%, logistics ${estimate.logisticsMarkupPercent}%, installation ${estimate.installationMarkupPercent}%, profit margin ${estimate.profitMarginPercent}%.`,
          estimatedProductionHours: totals.estimatedProductionHours,
          estimatedProjectCostCents: totals.totalProjectCostCents,
          name: estimate.name,
          ownerId,
          projectType: estimate.projectType,
          siteAddress: `${estimate.city}, ${estimate.country}`,
          status: "PLANNING",
          projectModules: {
            create: estimate.lines.map((line) => ({
              moduleId: line.moduleId,
              quantity: line.quantity,
              status: "READY_FOR_PRODUCTION",
            })),
          },
        },
        include: {
          projectModules: {
            include: {
              module: true,
            },
          },
        },
      });

      const convertedTotals = createdProject.projectModules.reduce(
        (summary, projectModule) => ({
          moduleCostCents: summary.moduleCostCents + lineCostCents(projectModule.module, projectModule.quantity),
          productionHours: summary.productionHours + lineProductionHours(projectModule.module, projectModule.quantity),
        }),
        { moduleCostCents: 0, productionHours: 0 },
      );

      if (convertedTotals.moduleCostCents !== totals.estimatedModuleCostCents) {
        throw new Error("Converted project module cost does not match the estimate.");
      }

      if (Math.abs(convertedTotals.productionHours - totals.estimatedProductionHours) > 0.0001) {
        throw new Error("Converted project production hours do not match the estimate.");
      }

      await tx.estimate.update({
        where: { id },
        data: {
          convertedProjectId: createdProject.id,
          status: "CONVERTED",
        },
      });

      return createdProject;
    });

    revalidatePath("/");
    revalidatePath("/estimators");
    revalidatePath("/projects");
    revalidatePath(`/projects/${project.id}`);
    return successState("Estimate converted to project.");
  } catch {
    return errorState("Estimate could not be converted to a project.");
  }
}
