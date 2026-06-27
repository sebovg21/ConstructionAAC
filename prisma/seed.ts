import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const owner = await prisma.user.upsert({
    where: { email: "maya.chen@constructioniq.example" },
    update: {},
    create: {
      name: "Maya Chen",
      email: "maya.chen@constructioniq.example",
      role: "ADMIN",
    },
  });

  const project = await prisma.project.upsert({
    where: { code: "CIQ-001" },
    update: {},
    create: {
      name: "Riverside Health Clinic",
      code: "CIQ-001",
      clientName: "Riverside Health Group",
      siteAddress: "100 Innovation Way, Austin, TX",
      status: "ACTIVE",
      startDate: new Date("2026-07-01T00:00:00.000Z"),
      targetEndDate: new Date("2027-02-15T00:00:00.000Z"),
      budgetCents: 840000000,
      description: "A modular outpatient clinic delivered from factory production through site installation.",
      ownerId: owner.id,
    },
  });

  const module = await prisma.module.upsert({
    where: { sku: "CLINIC-EXAM-12X32" },
    update: {},
    create: {
      name: "Exam Room Module",
      sku: "CLINIC-EXAM-12X32",
      description: "Fully finished clinical exam room with MEP rough-in.",
      moduleType: "Healthcare",
      lengthMm: 9754,
      widthMm: 3658,
      heightMm: 3353,
      weightKg: 12700,
      unitCostCents: 18650000,
      productionHours: 96,
      status: "IN_PRODUCTION",
    },
  });

  const projectModule = await prisma.projectModule.upsert({
    where: {
      projectId_moduleId: {
        projectId: project.id,
        moduleId: module.id,
      },
    },
    update: {},
    create: {
      projectId: project.id,
      moduleId: module.id,
      status: "IN_PRODUCTION",
      quantity: 8,
      plannedInstallAt: new Date("2026-11-05T00:00:00.000Z"),
    },
  });

  await prisma.productionRun.upsert({
    where: { runNumber: "RUN-2026-0001" },
    update: {},
    create: {
      projectModuleId: projectModule.id,
      moduleId: module.id,
      runNumber: "RUN-2026-0001",
      status: "IN_PROGRESS",
      factoryLine: "Line A",
      plannedStartAt: new Date("2026-08-03T08:00:00.000Z"),
      plannedEndAt: new Date("2026-08-14T17:00:00.000Z"),
      quantityPlanned: 8,
      productionHours: 768,
      quantityPassed: 3,
      quantityFailed: 0,
      notes: "First batch for mock inspection.",
    },
  });

  const shipment = await prisma.shipment.upsert({
    where: { shipmentNumber: "SHIP-2026-0001" },
    update: {},
    create: {
      projectId: project.id,
      shipmentNumber: "SHIP-2026-0001",
      carrier: "Northstar Heavy Logistics",
      productionRunId: undefined,
      trackingNumber: "NSHL-8842001",
      truckNumber: "AZ-CIQ-884",
      status: "PLANNED",
      origin: "ConstructionIQ Factory, Phoenix, AZ",
      destination: project.siteAddress,
      departureDate: new Date("2026-10-20T13:00:00.000Z"),
      eta: new Date("2026-10-22T13:00:00.000Z"),
      weightKg: 50800,
      scheduledShipAt: new Date("2026-10-20T13:00:00.000Z"),
    },
  });

  await prisma.shipmentModule.upsert({
    where: {
      shipmentId_projectModuleId: {
        shipmentId: shipment.id,
        projectModuleId: projectModule.id,
      },
    },
    update: {},
    create: {
      shipmentId: shipment.id,
      projectModuleId: projectModule.id,
      quantity: 4,
    },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
