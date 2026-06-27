export type ModuleMetrics = {
  productionHours: number;
  unitCostCents: number;
  weightKg: number;
};

export type QuantityLine<TModule extends ModuleMetrics = ModuleMetrics> = {
  module: TModule;
  quantity: number;
};

export type ProjectTotals = {
  totalCostCents: number;
  totalProductionHours: number;
  totalWeightKg: number;
};

export type CapacityInputs = {
  productionLines: number;
  utilizationTarget: number;
  workingDaysPerWeek: number;
  workingHoursPerDay: number;
};

export type CapacityWarning = {
  className: string;
  detail: string;
  label: string;
};

export function lineCostCents(module: ModuleMetrics, quantity: number) {
  return module.unitCostCents * quantity;
}

export function lineWeightKg(module: ModuleMetrics, quantity: number) {
  return module.weightKg * quantity;
}

export function lineProductionHours(module: Pick<ModuleMetrics, "productionHours">, quantity: number) {
  return module.productionHours * quantity;
}

export function projectTotals(lines: QuantityLine[]): ProjectTotals {
  return lines.reduce(
    (totals, line) => ({
      totalCostCents: totals.totalCostCents + lineCostCents(line.module, line.quantity),
      totalProductionHours: totals.totalProductionHours + lineProductionHours(line.module, line.quantity),
      totalWeightKg: totals.totalWeightKg + lineWeightKg(line.module, line.quantity),
    }),
    {
      totalCostCents: 0,
      totalProductionHours: 0,
      totalWeightKg: 0,
    },
  );
}

export function weeklyCapacity(settings: CapacityInputs) {
  return (
    settings.productionLines *
    settings.workingHoursPerDay *
    settings.workingDaysPerWeek *
    (settings.utilizationTarget / 100)
  );
}

export function capacityUtilization(requiredCapacity: number, availableCapacity: number) {
  return availableCapacity > 0 ? (requiredCapacity / availableCapacity) * 100 : 0;
}

export function capacityWarning(utilization: number): CapacityWarning {
  if (utilization > 100) {
    return {
      className: "capacity-warning capacity-warning-over",
      detail: "Planned factory work exceeds available target capacity.",
      label: "Over capacity",
    };
  }

  if (utilization >= 85) {
    return {
      className: "capacity-warning capacity-warning-near",
      detail: "Planned work is close to the factory capacity target.",
      label: "Near capacity",
    };
  }

  return {
    className: "capacity-warning capacity-warning-under",
    detail: "Factory has available room under the current capacity plan.",
    label: "Under capacity",
  };
}
