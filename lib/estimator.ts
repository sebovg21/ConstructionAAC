import { EstimateProjectType } from "@prisma/client";
import {
  capacityUtilization,
  lineCostCents,
  lineProductionHours,
  lineWeightKg,
  weeklyCapacity,
  CapacityInputs,
  ModuleMetrics,
} from "@/lib/calculations";

export type EstimateInput = {
  grossFloorAreaSqm: number;
  numberOfFloors: number;
  numberOfUnits: number;
  projectType: EstimateProjectType;
};

export type EstimateFinancialAssumptions = {
  installationMarkupPercent: number;
  logisticsMarkupPercent: number;
  overheadPercent: number;
  profitMarginPercent: number;
};

export type EstimateLineInput<TModule extends ModuleMetrics = ModuleMetrics> = {
  module: TModule;
  quantity: number;
};

export type CatalogModule = ModuleMetrics & {
  heightMm: number;
  id: string;
  lengthMm: number;
  moduleType: string;
  name: string;
  sku: string;
  widthMm: number;
};

export type BuiltEstimateLine = {
  moduleId: string;
  moduleName: string;
  moduleType: string;
  productionHours: number;
  quantity: number;
  unitCostCents: number;
  weightKg: number;
};

export type EstimateTotals = {
  capacityImpactPercent: number;
  currentUtilizationPercent: number;
  estimatedModuleCostCents: number;
  estimatedProductionHours: number;
  estimatedProductionRuns: number;
  estimatedWeightKg: number;
  expectedMarginPercent: number;
  expectedProfitCents: number;
  installationCostCents: number;
  logisticsCostCents: number;
  manufacturingCostCents: number;
  overheadCostCents: number;
  projectedUtilizationPercent: number;
  recommendedSalesPriceCents: number;
  totalProjectCostCents: number;
};

type ModuleMixAssumption = {
  floorFactor?: number;
  label: string;
  maxQuantity?: number;
  minQuantity?: number;
  quantityPer100Sqm?: number;
  quantityPerFloor?: number;
  quantityPerUnit?: number;
  skuCandidates: string[];
};

export const projectTypeLabels: Record<EstimateProjectType, string> = {
  HEALTHCARE: "Healthcare",
  HOTEL: "Hotel",
  MIXED_USE: "Mixed Use",
  OFFICE: "Office",
  RESIDENTIAL: "Residential",
  STUDENT_HOUSING: "Student Housing",
  WORKFORCE_HOUSING: "Workforce Housing",
};

export const moduleMixAssumptions: Record<EstimateProjectType, ModuleMixAssumption[]> = {
  RESIDENTIAL: [
    { label: "Wall Panels", quantityPerUnit: 2.4, quantityPerFloor: 4, skuCandidates: ["AAC-WALL-A-3000"] },
    { label: "Floor Modules", quantityPerUnit: 1.35, skuCandidates: ["AAC-FLOOR-A-3000"] },
    { label: "Roof Panels", floorFactor: 0.55, quantityPerFloor: 6, skuCandidates: ["AAC-ROOF-A-3200"] },
    { label: "Bathroom Pods", quantityPerUnit: 0.8, skuCandidates: ["AAC-BATH-A"] },
    { label: "Kitchen Pods", quantityPerUnit: 0.75, skuCandidates: ["AAC-KITCHEN-A"] },
  ],
  STUDENT_HOUSING: [
    { label: "Wall Panels", quantityPerUnit: 1.8, quantityPerFloor: 4, skuCandidates: ["AAC-WALL-A-3000"] },
    { label: "Interior Partitions", quantityPerUnit: 1.6, skuCandidates: ["AAC-PART-A-2400"] },
    { label: "Floor Modules", quantityPerUnit: 1.1, skuCandidates: ["AAC-FLOOR-A-3000"] },
    { label: "Bathroom Pods", quantityPerUnit: 0.95, skuCandidates: ["AAC-BATH-A"] },
    { label: "Stair Cores", minQuantity: 1, quantityPerFloor: 0.25, skuCandidates: ["AAC-STAIR-A"] },
  ],
  HOTEL: [
    { label: "Wall Panels", quantityPerUnit: 2, quantityPerFloor: 6, skuCandidates: ["AAC-WALL-B-3600", "AAC-WALL-A-3000"] },
    { label: "Interior Partitions", quantityPerUnit: 1.35, skuCandidates: ["AAC-PART-A-2400"] },
    { label: "Floor Modules", quantityPerUnit: 1.15, skuCandidates: ["AAC-FLOOR-A-3000"] },
    { label: "Bathroom Pods", quantityPerUnit: 1, skuCandidates: ["AAC-BATH-A"] },
    { label: "Stair Cores", minQuantity: 1, quantityPerFloor: 0.25, skuCandidates: ["AAC-STAIR-A"] },
  ],
  HEALTHCARE: [
    { label: "Exam Room Modules", quantityPer100Sqm: 1.3, skuCandidates: ["CLINIC-EXAM-12X32", "AAC-PART-A-2400"] },
    { label: "Bathroom Pods", quantityPerUnit: 0.45, quantityPerFloor: 2, skuCandidates: ["AAC-BATH-A"] },
    { label: "Wall Panels", quantityPer100Sqm: 2.1, skuCandidates: ["AAC-WALL-B-3600", "AAC-WALL-A-3000"] },
    { label: "Floor Panels", quantityPer100Sqm: 1.5, skuCandidates: ["AAC-FLOOR-A-3000"] },
    { label: "Stair Cores", minQuantity: 1, quantityPerFloor: 0.3, skuCandidates: ["AAC-STAIR-A"] },
  ],
  WORKFORCE_HOUSING: [
    { label: "Wall Panels", quantityPerUnit: 2, quantityPerFloor: 3, skuCandidates: ["AAC-WALL-A-3000"] },
    { label: "Interior Partitions", quantityPerUnit: 1.4, skuCandidates: ["AAC-PART-A-2400"] },
    { label: "Floor Modules", quantityPerUnit: 1.05, skuCandidates: ["AAC-FLOOR-A-3000"] },
    { label: "Bathroom Pods", quantityPerUnit: 0.75, skuCandidates: ["AAC-BATH-A"] },
    { label: "Kitchen Pods", quantityPerUnit: 0.7, skuCandidates: ["AAC-KITCHEN-A"] },
  ],
  MIXED_USE: [
    { label: "Wall Panels", quantityPer100Sqm: 2.3, skuCandidates: ["AAC-WALL-B-3600", "AAC-WALL-A-3000"] },
    { label: "Interior Partitions", quantityPer100Sqm: 1.2, skuCandidates: ["AAC-PART-A-2400"] },
    { label: "Floor Modules", quantityPer100Sqm: 1.35, skuCandidates: ["AAC-FLOOR-A-3000"] },
    { label: "Roof Panels", quantityPerFloor: 5, floorFactor: 0.45, skuCandidates: ["AAC-ROOF-A-3200"] },
    { label: "Bathroom Pods", quantityPerUnit: 0.45, quantityPerFloor: 1, skuCandidates: ["AAC-BATH-A"] },
    { label: "Kitchen Pods", quantityPerUnit: 0.4, skuCandidates: ["AAC-KITCHEN-A"] },
  ],
  OFFICE: [
    { label: "Wall Panels", quantityPer100Sqm: 1.8, skuCandidates: ["AAC-WALL-B-3600", "AAC-WALL-A-3000"] },
    { label: "Interior Partitions", quantityPer100Sqm: 1.9, skuCandidates: ["AAC-PART-A-2400"] },
    { label: "Floor Modules", quantityPer100Sqm: 1.25, skuCandidates: ["AAC-FLOOR-A-3000"] },
    { label: "Roof Panels", quantityPerFloor: 4, floorFactor: 0.4, skuCandidates: ["AAC-ROOF-A-3200"] },
    { label: "Stair Cores", minQuantity: 1, quantityPerFloor: 0.2, skuCandidates: ["AAC-STAIR-A"] },
  ],
};

export function estimateQuantity(input: EstimateInput, assumption: ModuleMixAssumption) {
  const rawQuantity =
    (assumption.quantityPerUnit ?? 0) * input.numberOfUnits +
    (assumption.quantityPerFloor ?? 0) * input.numberOfFloors * (assumption.floorFactor ?? 1) +
    (assumption.quantityPer100Sqm ?? 0) * (input.grossFloorAreaSqm / 100);
  const minimum = assumption.minQuantity ?? 0;
  const maximum = assumption.maxQuantity ?? Number.POSITIVE_INFINITY;

  return Math.min(Math.max(Math.ceil(rawQuantity), minimum), maximum);
}

export function buildEstimateLines(input: EstimateInput, catalog: CatalogModule[]): BuiltEstimateLine[] {
  const catalogBySku = new Map(catalog.map((module) => [module.sku, module]));

  return moduleMixAssumptions[input.projectType].flatMap((assumption) => {
    const module = assumption.skuCandidates.map((sku) => catalogBySku.get(sku)).find(Boolean);
    const quantity = estimateQuantity(input, assumption);

    if (!module || quantity <= 0) {
      return [];
    }

    return [
      {
        moduleId: module.id,
        moduleName: module.name,
        moduleType: module.moduleType,
        productionHours: module.productionHours,
        quantity,
        unitCostCents: module.unitCostCents,
        weightKg: module.weightKg,
      },
    ];
  });
}

export function estimateProductionRuns(lines: EstimateLineInput[]) {
  return lines.filter((line) => line.quantity > 0).length;
}

export function manufacturingDurationWeeks(productionHours: number, settings: CapacityInputs) {
  const availableCapacity = weeklyCapacity(settings);
  return availableCapacity > 0 ? productionHours / availableCapacity : 0;
}

export function calculateEstimateTotals(
  lines: EstimateLineInput[],
  assumptions: EstimateFinancialAssumptions,
  settings: CapacityInputs,
  currentRequiredCapacity: number,
): EstimateTotals {
  const estimatedModuleCostCents = lines.reduce(
    (total, line) => total + lineCostCents(line.module, line.quantity),
    0,
  );
  const estimatedWeightKg = lines.reduce((total, line) => total + lineWeightKg(line.module, line.quantity), 0);
  const estimatedProductionHours = lines.reduce(
    (total, line) => total + lineProductionHours(line.module, line.quantity),
    0,
  );
  const estimatedProductionRuns = estimateProductionRuns(lines);
  const overheadCostCents = Math.round(estimatedModuleCostCents * (assumptions.overheadPercent / 100));
  const manufacturingCostCents = estimatedModuleCostCents + overheadCostCents;
  const logisticsCostCents = Math.round(manufacturingCostCents * (assumptions.logisticsMarkupPercent / 100));
  const installationCostCents = Math.round(manufacturingCostCents * (assumptions.installationMarkupPercent / 100));
  const totalProjectCostCents = manufacturingCostCents + logisticsCostCents + installationCostCents;
  const recommendedSalesPriceCents =
    assumptions.profitMarginPercent >= 100
      ? totalProjectCostCents
      : Math.round(totalProjectCostCents / (1 - assumptions.profitMarginPercent / 100));
  const expectedProfitCents = recommendedSalesPriceCents - totalProjectCostCents;
  const expectedMarginPercent =
    recommendedSalesPriceCents > 0 ? (expectedProfitCents / recommendedSalesPriceCents) * 100 : 0;
  const currentCapacity = weeklyCapacity(settings);
  const currentUtilizationPercent = capacityUtilization(currentRequiredCapacity, currentCapacity);
  const projectedUtilizationPercent = capacityUtilization(
    currentRequiredCapacity + estimatedProductionHours,
    currentCapacity,
  );

  return {
    capacityImpactPercent: projectedUtilizationPercent - currentUtilizationPercent,
    currentUtilizationPercent,
    estimatedModuleCostCents,
    estimatedProductionHours,
    estimatedProductionRuns,
    estimatedWeightKg,
    expectedMarginPercent,
    expectedProfitCents,
    installationCostCents,
    logisticsCostCents,
    manufacturingCostCents,
    overheadCostCents,
    projectedUtilizationPercent,
    recommendedSalesPriceCents,
    totalProjectCostCents,
  };
}
