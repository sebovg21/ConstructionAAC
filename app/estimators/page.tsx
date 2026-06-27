import Link from "next/link";
import { Estimate, EstimateLine, Project } from "@prisma/client";
import { ActionForm } from "@/app/components/action-form";
import {
  approveEstimate,
  convertEstimateToProject,
  createEstimate,
  duplicateEstimate,
  updateEstimateAssumptions,
} from "./actions";
import { capacityWarning, lineCostCents, lineProductionHours, lineWeightKg } from "@/lib/calculations";
import {
  calculateEstimateTotals,
  manufacturingDurationWeeks,
  projectTypeLabels,
} from "@/lib/estimator";
import {
  formatCurrency,
  formatDecimalPercent,
  formatHours,
  formatPercent,
  formatWeightKg,
  formatWeeks,
} from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type EstimateWithLines = Estimate & {
  convertedProject: Pick<Project, "id" | "name"> | null;
  lines: EstimateLine[];
};

async function getEstimatorData() {
  try {
    const [estimates, factorySettings, productionHours] = await Promise.all([
      prisma.estimate.findMany({
        include: {
          convertedProject: {
            select: {
              id: true,
              name: true,
            },
          },
          lines: {
            orderBy: [{ moduleName: "asc" }],
          },
        },
        orderBy: [{ updatedAt: "desc" }],
      }),
      prisma.factorySettings.upsert({
        where: { name: "default" },
        update: {},
        create: { name: "default" },
      }),
      prisma.productionRun.aggregate({
        where: { status: { in: ["PLANNED", "IN_PROGRESS"] } },
        _sum: { productionHours: true },
      }),
    ]);

    return {
      connected: true,
      estimates,
      factorySettings,
      requiredCapacity: productionHours._sum.productionHours ?? 0,
    };
  } catch {
    return {
      connected: false,
      estimates: [],
      factorySettings: {
        productionLines: 2,
        utilizationTarget: 85,
        workingDaysPerWeek: 5,
        workingHoursPerDay: 8,
      },
      requiredCapacity: 0,
    };
  }
}

function estimateLines(estimate: EstimateWithLines) {
  return estimate.lines.map((line) => ({
    module: line,
    quantity: line.quantity,
  }));
}

function estimateTotals(
  estimate: EstimateWithLines,
  factorySettings: {
    productionLines: number;
    utilizationTarget: number;
    workingDaysPerWeek: number;
    workingHoursPerDay: number;
  },
  requiredCapacity: number,
) {
  return calculateEstimateTotals(
    estimateLines(estimate),
    {
      installationMarkupPercent: estimate.installationMarkupPercent,
      logisticsMarkupPercent: estimate.logisticsMarkupPercent,
      overheadPercent: estimate.overheadPercent,
      profitMarginPercent: estimate.profitMarginPercent,
    },
    factorySettings,
    requiredCapacity,
  );
}

function capacityClass(projectedUtilizationPercent: number) {
  return capacityWarning(projectedUtilizationPercent).className;
}

function draftEstimateCount(estimates: EstimateWithLines[]) {
  return estimates.filter((estimate) => estimate.status === "DRAFT" || estimate.status === "AWAITING_APPROVAL").length;
}

export default async function EstimatorsPage() {
  const { connected, estimates, factorySettings, requiredCapacity } = await getEstimatorData();
  const pipelineValue = estimates.reduce(
    (total, estimate) => total + estimateTotals(estimate, factorySettings, requiredCapacity).recommendedSalesPriceCents,
    0,
  );
  const averageMargin =
    estimates.length > 0
      ? estimates.reduce(
          (total, estimate) => total + estimateTotals(estimate, factorySettings, requiredCapacity).expectedMarginPercent,
          0,
        ) / estimates.length
      : 0;

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <section className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-6 py-8">
        <nav className="flex items-center justify-between border-b border-white/10 pb-5">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-300">ConstructionIQ</p>
            <h1 className="mt-2 text-3xl font-semibold">Sales & Cost Estimation Engine</h1>
          </div>
          <div className="nav-actions">
            <Link className="nav-link" href="/">
              Dashboard
            </Link>
            <Link className="nav-link" href="/projects">
              Projects
            </Link>
            <Link className="nav-link" href="/modules">
              Modules
            </Link>
            <div className={connected ? "status status-live" : "status status-offline"}>
              {connected ? "Database connected" : "Database not connected"}
            </div>
          </div>
        </nav>

        <div className="py-10">
          <section className="kpi-grid production-kpi-grid">
            <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
              <p className="text-sm text-slate-400">Total Estimates</p>
              <p className="mt-3 text-4xl font-semibold">{estimates.length.toLocaleString("en-US")}</p>
              <p className="mt-2 text-sm text-cyan-200">sales scenarios</p>
            </article>
            <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
              <p className="text-sm text-slate-400">Draft Estimate</p>
              <p className="mt-3 text-4xl font-semibold">{draftEstimateCount(estimates).toLocaleString("en-US")}</p>
              <p className="mt-2 text-sm text-cyan-200">needs approval</p>
            </article>
            <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
              <p className="text-sm text-slate-400">Approved Estimate</p>
              <p className="mt-3 text-4xl font-semibold">
                {estimates.filter((estimate) => estimate.status === "APPROVED").length.toLocaleString("en-US")}
              </p>
              <p className="mt-2 text-sm text-cyan-200">ready to convert</p>
            </article>
            <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
              <p className="text-sm text-slate-400">Converted To Project</p>
              <p className="mt-3 text-4xl font-semibold">
                {estimates.filter((estimate) => estimate.status === "CONVERTED").length.toLocaleString("en-US")}
              </p>
              <p className="mt-2 text-sm text-cyan-200">project created</p>
            </article>
            <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
              <p className="text-sm text-slate-400">Pipeline Value</p>
              <p className="mt-3 text-4xl font-semibold">{formatCurrency(pipelineValue)}</p>
              <p className="mt-2 text-sm text-cyan-200">recommended sales price</p>
            </article>
            <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
              <p className="text-sm text-slate-400">Average Margin</p>
              <p className="mt-3 text-4xl font-semibold">{formatDecimalPercent(averageMargin)}</p>
              <p className="mt-2 text-sm text-cyan-200">weighted by scenario count</p>
            </article>
          </section>

          <div className="modules-layout mt-8">
            <aside className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
              <p className="text-sm text-slate-400">Create estimate</p>
              <h2 className="mt-2 text-3xl font-semibold">Evaluate a project before contract</h2>
              <ActionForm action={createEstimate} className="module-form mt-8">
                <label>
                  Estimate Name
                  <input name="name" required placeholder="Hamburg Residential Complex Scenario A" />
                </label>
                <label>
                  Client
                  <input name="clientName" required placeholder="Hanse Wohnen GmbH" />
                </label>
                <label>
                  Project Type
                  <select name="projectType" required defaultValue="RESIDENTIAL">
                    {Object.entries(projectTypeLabels).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Country
                  <input name="country" required defaultValue="Germany" />
                </label>
                <label>
                  City
                  <input name="city" required placeholder="Hamburg" />
                </label>
                <label>
                  Number of Units
                  <input name="numberOfUnits" required type="number" min="1" defaultValue={80} />
                </label>
                <label>
                  Number of Floors
                  <input name="numberOfFloors" required type="number" min="1" defaultValue={6} />
                </label>
                <label>
                  Gross Floor Area (sqm)
                  <input name="grossFloorAreaSqm" required type="number" min="1" defaultValue={7200} />
                </label>
                <label>
                  Overhead %
                  <input name="overheadPercent" required type="number" min="0" max="100" defaultValue={12} />
                </label>
                <label>
                  Logistics Markup %
                  <input name="logisticsMarkupPercent" required type="number" min="0" max="100" defaultValue={8} />
                </label>
                <label>
                  Installation Markup %
                  <input name="installationMarkupPercent" required type="number" min="0" max="100" defaultValue={10} />
                </label>
                <label>
                  Profit Margin %
                  <input name="profitMarginPercent" required type="number" min="0" max="95" defaultValue={18} />
                </label>
                <button className="button-primary module-form-wide" disabled={!connected} type="submit">
                  Create estimate
                </button>
              </ActionForm>
            </aside>

            <section>
              <div className="flex items-center justify-between module-list-header">
                <div>
                  <p className="text-sm text-slate-400">Scenario comparison</p>
                  <h2 className="mt-2 text-3xl font-semibold">{estimates.length} estimates</h2>
                </div>
              </div>

              <div className="mt-8 rounded-lg border border-white/10 bg-white/[0.06] p-5">
                <div className="production-table-wrap">
                  <table className="production-table">
                    <thead>
                      <tr>
                        <th>Estimate</th>
                        <th>Cost</th>
                        <th>Margin</th>
                        <th>Production Hours</th>
                        <th>Capacity Impact</th>
                        <th>Duration</th>
                      </tr>
                    </thead>
                    <tbody>
                      {estimates.length === 0 ? (
                        <tr>
                          <td colSpan={6}>No estimates yet.</td>
                        </tr>
                      ) : (
                        estimates.map((estimate) => {
                          const totals = estimateTotals(estimate, factorySettings, requiredCapacity);

                          return (
                            <tr key={estimate.id}>
                              <td>
                                <strong>{estimate.name}</strong>
                                <span>{projectTypeLabels[estimate.projectType]}</span>
                              </td>
                              <td>{formatCurrency(totals.totalProjectCostCents)}</td>
                              <td>{formatDecimalPercent(totals.expectedMarginPercent)}</td>
                              <td>{totals.estimatedProductionHours.toLocaleString("en-US")}</td>
                              <td>{formatDecimalPercent(totals.capacityImpactPercent)}</td>
                              <td>{formatWeeks(manufacturingDurationWeeks(totals.estimatedProductionHours, factorySettings))}</td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </div>

          <section className="mt-8 grid gap-4">
            {estimates.map((estimate) => {
              const totals = estimateTotals(estimate, factorySettings, requiredCapacity);
              const warning = capacityWarning(totals.projectedUtilizationPercent);
              const isConverted = estimate.status === "CONVERTED" || Boolean(estimate.convertedProject);
              const canApprove = !isConverted && estimate.status !== "APPROVED";
              const canConvert = estimate.status === "APPROVED" && !isConverted;

              return (
                <article key={estimate.id} className="module-card">
                  <div className="module-card-main">
                    <div>
                      <p className="text-sm text-cyan-200">
                        {projectTypeLabels[estimate.projectType]} · {estimate.city}, {estimate.country}
                      </p>
                      <h3>{estimate.name}</h3>
                      <p className="mt-2 text-sm text-slate-300">
                        {estimate.numberOfUnits.toLocaleString("en-US")} units ·{" "}
                        {estimate.numberOfFloors.toLocaleString("en-US")} floors ·{" "}
                        {estimate.grossFloorAreaSqm.toLocaleString("en-US")} sqm
                      </p>
                    </div>
                    <span className="module-pill">{estimate.status.replaceAll("_", " ")}</span>
                  </div>

                  <dl className="module-facts">
                    <div>
                      <dt>Recommended Sales Price</dt>
                      <dd>{formatCurrency(totals.recommendedSalesPriceCents)}</dd>
                    </div>
                    <div>
                      <dt>Total Project Cost</dt>
                      <dd>{formatCurrency(totals.totalProjectCostCents)}</dd>
                    </div>
                    <div>
                      <dt>Expected Profit</dt>
                      <dd>{formatCurrency(totals.expectedProfitCents)}</dd>
                    </div>
                    <div>
                      <dt>Production Hours</dt>
                      <dd>{formatHours(totals.estimatedProductionHours)}</dd>
                    </div>
                    <div>
                      <dt>Logistics Weight</dt>
                      <dd>{formatWeightKg(totals.estimatedWeightKg)}</dd>
                    </div>
                  </dl>

                  <section className="kpi-grid production-kpi-grid">
                    <article className={capacityClass(totals.projectedUtilizationPercent)}>
                      <p className="text-sm text-slate-400">Capacity Impact</p>
                      <p className="mt-3 text-3xl font-semibold">{warning.label}</p>
                      <p className="mt-2 text-sm">
                        {formatPercent(totals.currentUtilizationPercent)} current +{" "}
                        {formatDecimalPercent(totals.capacityImpactPercent)} estimate ={" "}
                        {formatPercent(totals.projectedUtilizationPercent)} projected
                      </p>
                    </article>
                    <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
                      <p className="text-sm text-slate-400">Manufacturing Duration</p>
                      <p className="mt-3 text-3xl font-semibold">
                        {formatWeeks(manufacturingDurationWeeks(totals.estimatedProductionHours, factorySettings))}
                      </p>
                      <p className="mt-2 text-sm text-cyan-200">based on current factory settings</p>
                    </article>
                    <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
                      <p className="text-sm text-slate-400">Production Runs</p>
                      <p className="mt-3 text-3xl font-semibold">{totals.estimatedProductionRuns}</p>
                      <p className="mt-2 text-sm text-cyan-200">module groups</p>
                    </article>
                    <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
                      <p className="text-sm text-slate-400">Manufacturing Cost</p>
                      <p className="mt-3 text-3xl font-semibold">{formatCurrency(totals.manufacturingCostCents)}</p>
                      <p className="mt-2 text-sm text-cyan-200">module cost + overhead</p>
                    </article>
                  </section>

                  <div className="production-table-wrap">
                    <table className="production-table">
                      <thead>
                        <tr>
                          <th>Module</th>
                          <th>Quantity</th>
                          <th>Cost</th>
                          <th>Weight</th>
                          <th>Hours</th>
                        </tr>
                      </thead>
                      <tbody>
                        {estimate.lines.map((line) => (
                          <tr key={line.id}>
                            <td>
                              <strong>{line.moduleName}</strong>
                              <span>{line.moduleType}</span>
                            </td>
                            <td>{line.quantity.toLocaleString("en-US")}</td>
                            <td>{formatCurrency(lineCostCents(line, line.quantity))}</td>
                            <td>{formatWeightKg(lineWeightKg(line, line.quantity))}</td>
                            <td>{formatHours(lineProductionHours(line, line.quantity))}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <details className="module-edit">
                    <summary>Financial assumptions</summary>
                    <ActionForm action={updateEstimateAssumptions.bind(null, estimate.id)} className="module-form">
                      <label>
                        Overhead %
                        <input name="overheadPercent" required type="number" min="0" max="100" defaultValue={estimate.overheadPercent} />
                      </label>
                      <label>
                        Logistics Markup %
                        <input
                          name="logisticsMarkupPercent"
                          required
                          type="number"
                          min="0"
                          max="100"
                          defaultValue={estimate.logisticsMarkupPercent}
                        />
                      </label>
                      <label>
                        Installation Markup %
                        <input
                          name="installationMarkupPercent"
                          required
                          type="number"
                          min="0"
                          max="100"
                          defaultValue={estimate.installationMarkupPercent}
                        />
                      </label>
                      <label>
                        Profit Margin %
                        <input
                          name="profitMarginPercent"
                          required
                          type="number"
                          min="0"
                          max="95"
                          defaultValue={estimate.profitMarginPercent}
                        />
                      </label>
                      <button className="button-primary module-form-wide" type="submit">
                        Save assumptions
                      </button>
                    </ActionForm>
                  </details>

                  <div className="assignment-actions">
                    {canApprove ? (
                      <ActionForm action={approveEstimate.bind(null, estimate.id)}>
                        <button className="button-primary" type="submit">
                          Approve Estimate
                        </button>
                      </ActionForm>
                    ) : null}
                    <ActionForm action={duplicateEstimate.bind(null, estimate.id)}>
                      <button className="button-primary" type="submit">
                        Duplicate Estimate
                      </button>
                    </ActionForm>
                    <ActionForm action={convertEstimateToProject.bind(null, estimate.id)}>
                      <button className="button-primary" disabled={!canConvert} type="submit">
                        Convert to Project
                      </button>
                    </ActionForm>
                    {isConverted ? (
                      <>
                        <span className="status status-live">Project already created.</span>
                        {estimate.convertedProject ? (
                          <Link className="button-primary" href={`/projects/${estimate.convertedProject.id}`}>
                            Open Project
                          </Link>
                        ) : null}
                      </>
                    ) : null}
                    {!isConverted && estimate.status !== "APPROVED" ? (
                      <span className="status status-offline">Approve before converting.</span>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </section>
        </div>
      </section>
    </main>
  );
}
