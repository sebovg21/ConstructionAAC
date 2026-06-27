"use server";

import { EstimateProjectType, ModuleStatus, ProjectStatus, ShipmentStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { lineProductionHours } from "@/lib/calculations";
import { buildEstimateLines, EstimateFinancialAssumptions, EstimateInput } from "@/lib/estimator";
import { prisma } from "@/lib/prisma";

type DemoModule = {
  description: string;
  heightMm: number;
  lengthMm: number;
  moduleType: string;
  name: string;
  productionHours: number;
  sku: string;
  status: ModuleStatus;
  unitCostCents: number;
  weightKg: number;
  widthMm: number;
};

type DemoProject = {
  assignments: Record<string, number>;
  budgetCents: number;
  clientName: string;
  code: string;
  description: string;
  name: string;
  siteAddress: string;
  status: ProjectStatus;
};

type DemoShipment = {
  carrier: string;
  daysFromNow: number;
  etaOffsetDays: number;
  projectName: string;
  runNumber: string;
  shipmentNumber: string;
  status: ShipmentStatus;
  truckNumber: string;
  weightKg: number;
};

type DemoEstimate = EstimateInput &
  EstimateFinancialAssumptions & {
    city: string;
    clientName: string;
    country: string;
    name: string;
    projectType: EstimateProjectType;
  };

const demoModules: DemoModule[] = [
  {
    name: "Exterior Wall Panel A",
    sku: "AAC-WALL-A-3000",
    moduleType: "Structural Wall",
    status: "READY_FOR_PRODUCTION",
    lengthMm: 3000,
    widthMm: 200,
    heightMm: 2800,
    weightKg: 450,
    unitCostCents: 12000,
    productionHours: 0.5,
    description: "Standard AAC exterior wall panel for residential modular buildings.",
  },
  {
    name: "Exterior Wall Panel B",
    sku: "AAC-WALL-B-3600",
    moduleType: "Structural Wall",
    status: "READY_FOR_PRODUCTION",
    lengthMm: 3600,
    widthMm: 240,
    heightMm: 2800,
    weightKg: 520,
    unitCostCents: 14500,
    productionHours: 0.7,
    description: "Larger reinforced AAC exterior wall panel for multi-storey housing.",
  },
  {
    name: "Interior Partition Panel A",
    sku: "AAC-PART-A-2400",
    moduleType: "Interior Partition",
    status: "READY_FOR_PRODUCTION",
    lengthMm: 2400,
    widthMm: 120,
    heightMm: 2600,
    weightKg: 260,
    unitCostCents: 8500,
    productionHours: 0.35,
    description: "Lightweight AAC interior partition panel for room separation.",
  },
  {
    name: "Floor Slab Module A",
    sku: "AAC-FLOOR-A-3000",
    moduleType: "Floor System",
    status: "READY_FOR_PRODUCTION",
    lengthMm: 3000,
    widthMm: 1200,
    heightMm: 250,
    weightKg: 900,
    unitCostCents: 35000,
    productionHours: 1.5,
    description: "Standard AAC floor slab for modular residential construction.",
  },
  {
    name: "Roof Panel A",
    sku: "AAC-ROOF-A-3200",
    moduleType: "Roof System",
    status: "READY_FOR_PRODUCTION",
    lengthMm: 3200,
    widthMm: 1200,
    heightMm: 220,
    weightKg: 650,
    unitCostCents: 28000,
    productionHours: 1,
    description: "AAC roof panel for flat and low-slope roof structures.",
  },
  {
    name: "Bathroom Pod A",
    sku: "AAC-BATH-A",
    moduleType: "Volumetric Module",
    status: "DESIGN",
    lengthMm: 2400,
    widthMm: 1800,
    heightMm: 2600,
    weightKg: 2200,
    unitCostCents: 950000,
    productionHours: 12,
    description: "Prefabricated bathroom pod with plumbing, electrical rough-in, fixtures, and finishes.",
  },
  {
    name: "Kitchen Pod A",
    sku: "AAC-KITCHEN-A",
    moduleType: "Volumetric Module",
    status: "DESIGN",
    lengthMm: 3000,
    widthMm: 2200,
    heightMm: 2600,
    weightKg: 2500,
    unitCostCents: 1200000,
    productionHours: 15,
    description: "Prefabricated kitchen pod with cabinetry, plumbing, electrical, ventilation, and appliance preparation.",
  },
  {
    name: "Stair Core A",
    sku: "AAC-STAIR-A",
    moduleType: "Vertical Circulation",
    status: "DESIGN",
    lengthMm: 4200,
    widthMm: 2400,
    heightMm: 3200,
    weightKg: 3200,
    unitCostCents: 1400000,
    productionHours: 18,
    description: "Prefabricated stair and circulation core for multi-storey modular buildings.",
  },
];

const demoProjects: DemoProject[] = [
  {
    name: "Hamburg Residential Complex",
    code: "DEMO-HAMBURG-RES",
    clientName: "Hanse Wohnen GmbH",
    siteAddress: "Hamburg, Germany",
    status: "ACTIVE",
    budgetCents: 1200000000,
    description: "Multi-storey residential development using standardized AAC wall, floor, and roof elements.",
    assignments: {
      "AAC-WALL-A-3000": 40,
      "AAC-WALL-B-3600": 20,
      "AAC-PART-A-2400": 50,
      "AAC-FLOOR-A-3000": 25,
      "AAC-ROOF-A-3200": 15,
      "AAC-BATH-A": 8,
      "AAC-KITCHEN-A": 8,
      "AAC-STAIR-A": 2,
    },
  },
  {
    name: "Lüneburg Housing Block",
    code: "DEMO-LUENEBURG-HB",
    clientName: "NordLiving Development",
    siteAddress: "Lüneburg, Germany",
    status: "ACTIVE",
    budgetCents: 850000000,
    description: "Medium-size apartment block designed around repeatable AAC modules.",
    assignments: {
      "AAC-WALL-A-3000": 25,
      "AAC-WALL-B-3600": 12,
      "AAC-PART-A-2400": 30,
      "AAC-FLOOR-A-3000": 16,
      "AAC-ROOF-A-3200": 10,
      "AAC-BATH-A": 4,
      "AAC-KITCHEN-A": 4,
      "AAC-STAIR-A": 1,
    },
  },
  {
    name: "Hannover Student Housing",
    code: "DEMO-HANNOVER-STUDENT",
    clientName: "Campus Living AG",
    siteAddress: "Hannover, Germany",
    status: "ACTIVE",
    budgetCents: 600000000,
    description: "Student housing project with high repetition of bathroom pods and partition panels.",
    assignments: {
      "AAC-WALL-A-3000": 35,
      "AAC-WALL-B-3600": 18,
      "AAC-PART-A-2400": 70,
      "AAC-FLOOR-A-3000": 22,
      "AAC-ROOF-A-3200": 12,
      "AAC-BATH-A": 12,
      "AAC-STAIR-A": 1,
    },
  },
  {
    name: "Bremen Mixed Use Development",
    code: "DEMO-BREMEN-MIXED",
    clientName: "Urban Build GmbH",
    siteAddress: "Bremen, Germany",
    status: "PLANNING",
    budgetCents: 1500000000,
    description: "Mixed-use building combining residential units and ground-floor commercial areas.",
    assignments: {
      "AAC-WALL-A-3000": 60,
      "AAC-WALL-B-3600": 30,
      "AAC-PART-A-2400": 65,
      "AAC-FLOOR-A-3000": 40,
      "AAC-ROOF-A-3200": 25,
      "AAC-BATH-A": 10,
      "AAC-KITCHEN-A": 10,
      "AAC-STAIR-A": 2,
    },
  },
  {
    name: "Kiel Medical Center Expansion",
    code: "DEMO-KIEL-MED",
    clientName: "Baltic Healthcare",
    siteAddress: "Kiel, Germany",
    status: "PLANNING",
    budgetCents: 1800000000,
    description: "Healthcare extension using AAC structural elements and prefabricated service cores.",
    assignments: {
      "AAC-WALL-A-3000": 80,
      "AAC-WALL-B-3600": 45,
      "AAC-PART-A-2400": 90,
      "AAC-FLOOR-A-3000": 55,
      "AAC-ROOF-A-3200": 30,
      "AAC-BATH-A": 20,
      "AAC-STAIR-A": 4,
    },
  },
  {
    name: "Rostock Workforce Housing",
    code: "DEMO-ROSTOCK-WORKFORCE",
    clientName: "North Coast Development",
    siteAddress: "Rostock, Germany",
    status: "ACTIVE",
    budgetCents: 550000000,
    description: "Compact workforce housing project optimized for fast factory production and site assembly.",
    assignments: {
      "AAC-WALL-A-3000": 20,
      "AAC-WALL-B-3600": 10,
      "AAC-PART-A-2400": 28,
      "AAC-FLOOR-A-3000": 12,
      "AAC-ROOF-A-3200": 8,
      "AAC-BATH-A": 4,
      "AAC-KITCHEN-A": 4,
    },
  },
];

const demoShipments: DemoShipment[] = [
  {
    shipmentNumber: "SHIP-AAC-HAM-001",
    projectName: "Hamburg Residential Complex",
    runNumber: "RUN-AAC-WALL-A-3000",
    carrier: "Hanse Heavy Logistics",
    truckNumber: "HH-CIQ-204",
    daysFromNow: -2,
    etaOffsetDays: -1,
    weightKg: 18000,
    status: "IN_TRANSIT",
  },
  {
    shipmentNumber: "SHIP-AAC-HAM-002",
    projectName: "Hamburg Residential Complex",
    runNumber: "RUN-AAC-FLOOR-A-3000",
    carrier: "NordRoute Freight",
    truckNumber: "HH-CIQ-211",
    daysFromNow: 1,
    etaOffsetDays: 3,
    weightKg: 22500,
    status: "PLANNED",
  },
  {
    shipmentNumber: "SHIP-AAC-LUE-001",
    projectName: "Lüneburg Housing Block",
    runNumber: "RUN-AAC-BATH-A",
    carrier: "Elbe Modular Transport",
    truckNumber: "LG-CIQ-118",
    daysFromNow: 0,
    etaOffsetDays: 1,
    weightKg: 8800,
    status: "LOADING",
  },
  {
    shipmentNumber: "SHIP-AAC-HAN-001",
    projectName: "Hannover Student Housing",
    runNumber: "RUN-AAC-PART-A-2400",
    carrier: "Lower Saxony Logistics",
    truckNumber: "H-CIQ-332",
    daysFromNow: -4,
    etaOffsetDays: -2,
    weightKg: 18200,
    status: "DELIVERED",
  },
  {
    shipmentNumber: "SHIP-AAC-ROS-001",
    projectName: "Rostock Workforce Housing",
    runNumber: "RUN-AAC-KITCHEN-A",
    carrier: "Baltic Site Freight",
    truckNumber: "HRO-CIQ-041",
    daysFromNow: -1,
    etaOffsetDays: 1,
    weightKg: 10000,
    status: "IN_TRANSIT",
  },
  {
    shipmentNumber: "SHIP-AAC-LUE-002",
    projectName: "Lüneburg Housing Block",
    runNumber: "RUN-AAC-ROOF-A-3200",
    carrier: "NordRoute Freight",
    truckNumber: "LG-CIQ-125",
    daysFromNow: -7,
    etaOffsetDays: -5,
    weightKg: 6500,
    status: "INSTALLED",
  },
];

const demoEstimates: DemoEstimate[] = [
  {
    name: "Hamburg Residential Complex Estimate",
    clientName: "Hanse Wohnen GmbH",
    projectType: "RESIDENTIAL",
    country: "Germany",
    city: "Hamburg",
    numberOfUnits: 120,
    numberOfFloors: 8,
    grossFloorAreaSqm: 11800,
    overheadPercent: 12,
    logisticsMarkupPercent: 8,
    installationMarkupPercent: 10,
    profitMarginPercent: 18,
  },
  {
    name: "Kiel Medical Center Estimate",
    clientName: "Baltic Healthcare",
    projectType: "HEALTHCARE",
    country: "Germany",
    city: "Kiel",
    numberOfUnits: 42,
    numberOfFloors: 5,
    grossFloorAreaSqm: 14200,
    overheadPercent: 16,
    logisticsMarkupPercent: 9,
    installationMarkupPercent: 12,
    profitMarginPercent: 20,
  },
  {
    name: "Hannover Student Housing Estimate",
    clientName: "Campus Living AG",
    projectType: "STUDENT_HOUSING",
    country: "Germany",
    city: "Hannover",
    numberOfUnits: 180,
    numberOfFloors: 9,
    grossFloorAreaSqm: 13200,
    overheadPercent: 11,
    logisticsMarkupPercent: 7,
    installationMarkupPercent: 9,
    profitMarginPercent: 17,
  },
  {
    name: "Bremen Mixed Use Estimate",
    clientName: "Urban Build GmbH",
    projectType: "MIXED_USE",
    country: "Germany",
    city: "Bremen",
    numberOfUnits: 96,
    numberOfFloors: 7,
    grossFloorAreaSqm: 16800,
    overheadPercent: 14,
    logisticsMarkupPercent: 9,
    installationMarkupPercent: 11,
    profitMarginPercent: 19,
  },
  {
    name: "Rostock Workforce Housing Estimate",
    clientName: "North Coast Development",
    projectType: "WORKFORCE_HOUSING",
    country: "Germany",
    city: "Rostock",
    numberOfUnits: 72,
    numberOfFloors: 4,
    grossFloorAreaSqm: 5400,
    overheadPercent: 10,
    logisticsMarkupPercent: 7,
    installationMarkupPercent: 8,
    profitMarginPercent: 16,
  },
];

function queryString(counts: Record<string, number>, status: "exists" | "loaded") {
  const params = new URLSearchParams({ status });

  for (const [key, value] of Object.entries(counts)) {
    params.set(key, value.toString());
  }

  return params.toString();
}

async function defaultOwnerId() {
  const owner = await prisma.user.upsert({
    where: { email: "demo.admin@constructioniq.example" },
    update: {},
    create: {
      name: "ConstructionIQ Demo Admin",
      email: "demo.admin@constructioniq.example",
      role: "ADMIN",
    },
  });

  return owner.id;
}

export async function loadDemoData() {
  const counts = {
    assignments: 0,
    estimates: 0,
    factorySettings: 0,
    modules: 0,
    productionRuns: 0,
    projects: 0,
    shipments: 0,
  };
  let redirectPath = "/admin/demo-data?status=error";

  try {
    const ownerId = await defaultOwnerId();
    const modulesBySku = new Map<string, { id: string; productionHours: number; sku: string }>();
    const projectsByName = new Map<string, { id: string; siteAddress: string; status: ProjectStatus }>();

    for (const demoModule of demoModules) {
      const existing = await prisma.module.findUnique({
        where: { sku: demoModule.sku },
        select: { id: true, productionHours: true, sku: true },
      });

      if (existing) {
        modulesBySku.set(demoModule.sku, existing);
        continue;
      }

      const created = await prisma.module.create({
        data: demoModule,
        select: { id: true, productionHours: true, sku: true },
      });
      counts.modules += 1;
      modulesBySku.set(demoModule.sku, created);
    }

    for (const demoProject of demoProjects) {
      const existing = await prisma.project.findFirst({
        where: { name: demoProject.name },
        select: { id: true, siteAddress: true, status: true },
      });

      if (existing) {
        projectsByName.set(demoProject.name, existing);
        continue;
      }

      const created = await prisma.project.create({
        data: {
          budgetCents: demoProject.budgetCents,
          clientName: demoProject.clientName,
          code: demoProject.code,
          description: demoProject.description,
          name: demoProject.name,
          ownerId,
          siteAddress: demoProject.siteAddress,
          status: demoProject.status,
        },
        select: { id: true, siteAddress: true, status: true },
      });
      counts.projects += 1;
      projectsByName.set(demoProject.name, created);
    }

    const moduleCatalog = await prisma.module.findMany();

    for (const demoEstimate of demoEstimates) {
      const existing = await prisma.estimate.findFirst({
        where: { name: demoEstimate.name },
        select: { id: true },
      });

      if (existing) {
        continue;
      }

      const lines = buildEstimateLines(demoEstimate, moduleCatalog);

      if (lines.length === 0) {
        continue;
      }

      await prisma.estimate.create({
        data: {
          city: demoEstimate.city,
          clientName: demoEstimate.clientName,
          country: demoEstimate.country,
          grossFloorAreaSqm: demoEstimate.grossFloorAreaSqm,
          installationMarkupPercent: demoEstimate.installationMarkupPercent,
          logisticsMarkupPercent: demoEstimate.logisticsMarkupPercent,
          name: demoEstimate.name,
          numberOfFloors: demoEstimate.numberOfFloors,
          numberOfUnits: demoEstimate.numberOfUnits,
          overheadPercent: demoEstimate.overheadPercent,
          profitMarginPercent: demoEstimate.profitMarginPercent,
          projectType: demoEstimate.projectType,
          status: "AWAITING_APPROVAL",
          lines: {
            create: lines,
          },
        },
      });
      counts.estimates += 1;
    }

    for (const demoProject of demoProjects) {
      const project = projectsByName.get(demoProject.name);

      if (!project) {
        continue;
      }

      for (const [sku, quantity] of Object.entries(demoProject.assignments)) {
        const module = modulesBySku.get(sku);

        if (!module) {
          continue;
        }

        const existing = await prisma.projectModule.findUnique({
          where: {
            projectId_moduleId: {
              projectId: project.id,
              moduleId: module.id,
            },
          },
          select: { id: true },
        });

        if (existing) {
          continue;
        }

        await prisma.projectModule.create({
          data: {
            moduleId: module.id,
            projectId: project.id,
            quantity,
            status: "READY_FOR_PRODUCTION",
          },
        });
        counts.assignments += 1;
      }
    }

    const activeDemand = await prisma.projectModule.findMany({
      where: { project: { status: "ACTIVE" } },
      include: { module: true },
    });
    const demandByModule = new Map<string, { module: (typeof activeDemand)[number]["module"]; quantity: number }>();

    for (const demand of activeDemand) {
      const existing = demandByModule.get(demand.moduleId);

      if (existing) {
        existing.quantity += demand.quantity;
      } else {
        demandByModule.set(demand.moduleId, { module: demand.module, quantity: demand.quantity });
      }
    }

    const now = new Date();
    const plannedEndAt = new Date(now);
    plannedEndAt.setDate(plannedEndAt.getDate() + 14);

    for (const demand of demandByModule.values()) {
      const runNumber = `RUN-${demand.module.sku}`;
      const existing = await prisma.productionRun.findUnique({
        where: { runNumber },
        select: { id: true },
      });

      if (existing) {
        continue;
      }

      await prisma.productionRun.create({
        data: {
          factoryLine: "AAC Line 1",
          moduleId: demand.module.id,
          notes: "Generated from loaded ConstructionIQ AAC demo data.",
          plannedEndAt,
          plannedStartAt: now,
          productionHours: lineProductionHours(demand.module, demand.quantity),
          quantityPlanned: demand.quantity,
          runNumber,
          status: "PLANNED",
        },
      });
      counts.productionRuns += 1;
    }

    const factorySettings = await prisma.factorySettings.findUnique({
      where: { name: "default" },
      select: { id: true },
    });

    if (!factorySettings) {
      await prisma.factorySettings.create({
        data: {
          name: "default",
          productionLines: 4,
          utilizationTarget: 85,
          workingDaysPerWeek: 5,
          workingHoursPerDay: 8,
        },
      });
      counts.factorySettings += 1;
    }

    for (const demoShipment of demoShipments) {
      const existing = await prisma.shipment.findUnique({
        where: { shipmentNumber: demoShipment.shipmentNumber },
        select: { id: true },
      });

      if (existing) {
        continue;
      }

      const project = projectsByName.get(demoShipment.projectName);
      const productionRun = await prisma.productionRun.findUnique({
        where: { runNumber: demoShipment.runNumber },
        select: { id: true },
      });

      if (!project || !productionRun) {
        continue;
      }

      const departureDate = new Date();
      departureDate.setDate(departureDate.getDate() + demoShipment.daysFromNow);
      const eta = new Date();
      eta.setDate(eta.getDate() + demoShipment.etaOffsetDays);
      const deliveredAt =
        demoShipment.status === "DELIVERED" || demoShipment.status === "INSTALLED" ? eta : null;

      await prisma.shipment.create({
        data: {
          carrier: demoShipment.carrier,
          departureDate,
          deliveredAt,
          destination: project.siteAddress,
          eta,
          origin: "ConstructionIQ AAC Factory, Hamburg",
          productionRunId: productionRun.id,
          projectId: project.id,
          scheduledShipAt: departureDate,
          shipmentNumber: demoShipment.shipmentNumber,
          status: demoShipment.status,
          trackingNumber: demoShipment.truckNumber,
          truckNumber: demoShipment.truckNumber,
          weightKg: demoShipment.weightKg,
        },
      });
      counts.shipments += 1;
    }

    revalidatePath("/");
    revalidatePath("/admin/demo-data");
    revalidatePath("/factory-settings");
    revalidatePath("/estimators");
    revalidatePath("/modules");
    revalidatePath("/production-runs");
    revalidatePath("/projects");
    revalidatePath("/shipments");

    const createdTotal = Object.values(counts).reduce((total, value) => total + value, 0);
    redirectPath = `/admin/demo-data?${queryString(counts, createdTotal === 0 ? "exists" : "loaded")}`;
  } catch {
    redirectPath = "/admin/demo-data?status=error";
  }

  redirect(redirectPath);
}
