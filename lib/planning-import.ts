import { EstimateProjectType } from "@prisma/client";
import { CatalogModule } from "@/lib/estimator";

export type PlanningImportInput = {
  bathroomCount: number;
  city: string;
  clientName: string;
  country: string;
  floorAreaSqm: number;
  grossFloorAreaSqm: number;
  kitchenCount: number;
  name: string;
  numberOfFloors: number;
  numberOfUnits: number;
  projectType: EstimateProjectType;
  roofAreaSqm: number;
  sourceName: string | null;
  wallAreaSqm: number;
};

export type PlanningImportLine = {
  moduleId: string;
  moduleName: string;
  moduleSku: string;
  moduleType: string;
  productionHours: number;
  quantity: number;
  sourceMetric: string;
  unitCostCents: number;
  weightKg: number;
};

type GeometryRule = {
  metric: "bathroomCount" | "floorAreaSqm" | "kitchenCount" | "roofAreaSqm" | "wallAreaSqm";
  sourceMetric: string;
  sku: string;
  wasteFactor?: number;
};

const geometryRules: GeometryRule[] = [
  {
    metric: "wallAreaSqm",
    sku: "AAC-WALL-A-3000",
    sourceMetric: "Exterior wall area / panel face area",
    wasteFactor: 1.08,
  },
  {
    metric: "floorAreaSqm",
    sku: "AAC-FLOOR-A-3000",
    sourceMetric: "Floor area / slab plan area",
    wasteFactor: 1.05,
  },
  {
    metric: "roofAreaSqm",
    sku: "AAC-ROOF-A-3200",
    sourceMetric: "Roof area / roof panel plan area",
    wasteFactor: 1.05,
  },
  {
    metric: "bathroomCount",
    sku: "AAC-BATH-A",
    sourceMetric: "Bathroom count",
  },
  {
    metric: "kitchenCount",
    sku: "AAC-KITCHEN-A",
    sourceMetric: "Kitchen count",
  },
];

function moduleAreaSqm(module: CatalogModule, metric: GeometryRule["metric"]) {
  if (metric === "wallAreaSqm") {
    return (module.lengthMm / 1000) * (module.heightMm / 1000);
  }

  return (module.lengthMm / 1000) * (module.widthMm / 1000);
}

function quantityForRule(input: PlanningImportInput, module: CatalogModule, rule: GeometryRule) {
  const rawValue = input[rule.metric];

  if (rawValue <= 0) {
    return 0;
  }

  if (rule.metric === "bathroomCount" || rule.metric === "kitchenCount") {
    return Math.ceil(rawValue);
  }

  const area = moduleAreaSqm(module, rule.metric);

  if (area <= 0) {
    return 0;
  }

  return Math.ceil((rawValue / area) * (rule.wasteFactor ?? 1));
}

export function buildPlanningImportLines(input: PlanningImportInput, catalog: CatalogModule[]) {
  const catalogBySku = new Map(catalog.map((module) => [module.sku, module]));

  return geometryRules.flatMap((rule): PlanningImportLine[] => {
    const module = catalogBySku.get(rule.sku);

    if (!module) {
      return [];
    }

    const quantity = quantityForRule(input, module, rule);

    if (quantity <= 0) {
      return [];
    }

    return [
      {
        moduleId: module.id,
        moduleName: module.name,
        moduleSku: module.sku,
        moduleType: module.moduleType,
        productionHours: module.productionHours,
        quantity,
        sourceMetric: rule.sourceMetric,
        unitCostCents: module.unitCostCents,
        weightKg: module.weightKg,
      },
    ];
  });
}
