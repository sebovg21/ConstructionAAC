import Link from "next/link";
import { ActionForm } from "@/app/components/action-form";
import { createPlanningImport } from "./actions";
import { lineCostCents, lineProductionHours, lineWeightKg, projectTotals } from "@/lib/calculations";
import { projectTypeLabels } from "@/lib/estimator";
import { formatCurrency, formatHours, formatWeightKg } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

async function getPlanningImports() {
  try {
    const imports = await prisma.planningImport.findMany({
      include: {
        estimate: {
          select: { id: true, status: true },
        },
        lines: {
          include: { module: true },
          orderBy: [{ moduleName: "asc" }],
        },
      },
      orderBy: [{ updatedAt: "desc" }],
    });

    return { connected: true, imports };
  } catch {
    return { connected: false, imports: [] };
  }
}

export default async function PlanningImportsPage() {
  const { connected, imports } = await getPlanningImports();
  const totalModuleDemand = imports.reduce(
    (total, planningImport) => total + planningImport.lines.reduce((sum, line) => sum + line.quantity, 0),
    0,
  );
  const totalProductionHours = imports.reduce(
    (total, planningImport) =>
      total + projectTotals(planningImport.lines.map((line) => ({ module: line, quantity: line.quantity }))).totalProductionHours,
    0,
  );

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <section className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-6 py-8">
        <nav className="flex items-center justify-between border-b border-white/10 pb-5">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-300">ConstructionIQ</p>
            <h1 className="mt-2 text-3xl font-semibold">Planning Import Engine</h1>
          </div>
          <div className="nav-actions">
            <Link className="nav-link" href="/">
              Dashboard
            </Link>
            <Link className="nav-link" href="/estimators">
              Estimators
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
              <p className="text-sm text-slate-400">Planning Imports</p>
              <p className="mt-3 text-4xl font-semibold">{imports.length.toLocaleString("en-US")}</p>
              <p className="mt-2 text-sm text-cyan-200">BIM/planning datasets</p>
            </article>
            <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
              <p className="text-sm text-slate-400">Module Demand</p>
              <p className="mt-3 text-4xl font-semibold">{totalModuleDemand.toLocaleString("en-US")}</p>
              <p className="mt-2 text-sm text-cyan-200">derived AAC pieces</p>
            </article>
            <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
              <p className="text-sm text-slate-400">Production Hours</p>
              <p className="mt-3 text-4xl font-semibold">{formatHours(totalProductionHours)}</p>
              <p className="mt-2 text-sm text-cyan-200">from imported plans</p>
            </article>
          </section>

          <div className="modules-layout mt-8">
            <aside className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
              <p className="text-sm text-slate-400">Planungssoftware Import</p>
              <h2 className="mt-2 text-3xl font-semibold">Turn a building plan into AAC modules</h2>
              <ActionForm action={createPlanningImport} className="module-form mt-8">
                <label>
                  Import Name
                  <input name="name" required placeholder="Hamburg Block BIM Import" />
                </label>
                <label>
                  Source
                  <input name="sourceName" placeholder="Revit, Archicad, IFC, CSV export" />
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
                  Units
                  <input name="numberOfUnits" required type="number" min="0" defaultValue={80} />
                </label>
                <label>
                  Floors
                  <input name="numberOfFloors" required type="number" min="1" defaultValue={6} />
                </label>
                <label>
                  Gross Floor Area sqm
                  <input name="grossFloorAreaSqm" required type="number" min="1" step="0.01" defaultValue={7200} />
                </label>
                <label>
                  Exterior Wall Area sqm
                  <input name="wallAreaSqm" required type="number" min="0" step="0.01" defaultValue={3600} />
                </label>
                <label>
                  Floor/Slab Area sqm
                  <input name="floorAreaSqm" required type="number" min="0" step="0.01" defaultValue={7200} />
                </label>
                <label>
                  Roof Area sqm
                  <input name="roofAreaSqm" required type="number" min="0" step="0.01" defaultValue={1200} />
                </label>
                <label>
                  Bathrooms
                  <input name="bathroomCount" required type="number" min="0" defaultValue={80} />
                </label>
                <label>
                  Kitchens
                  <input name="kitchenCount" required type="number" min="0" defaultValue={80} />
                </label>
                <button className="button-primary module-form-wide" disabled={!connected} type="submit">
                  Generate Module Plan
                </button>
              </ActionForm>
            </aside>

            <section>
              <div className="flex items-center justify-between module-list-header">
                <div>
                  <p className="text-sm text-slate-400">Generated module plans</p>
                  <h2 className="mt-2 text-3xl font-semibold">{imports.length} imports</h2>
                </div>
              </div>

              <div className="mt-8 grid gap-4">
                {imports.length === 0 ? (
                  <article className="rounded-lg border border-white/10 bg-white/5 p-5">
                    <p className="font-semibold">No planning imports yet</p>
                    <p className="mt-2 text-sm text-slate-300">
                      Enter exported planning metrics to derive AAC modules and create a connected draft estimate.
                    </p>
                  </article>
                ) : (
                  imports.map((planningImport) => {
                    const totals = projectTotals(
                      planningImport.lines.map((line) => ({
                        module: line,
                        quantity: line.quantity,
                      })),
                    );

                    return (
                      <article key={planningImport.id} className="module-card">
                        <div className="module-card-main">
                          <div>
                            <p className="text-sm text-cyan-200">
                              {planningImport.sourceName ?? "Manual planning import"} · {projectTypeLabels[planningImport.projectType]}
                            </p>
                            <h3>{planningImport.name}</h3>
                            <p className="mt-2 text-sm text-slate-300">
                              {planningImport.numberOfUnits.toLocaleString("en-US")} units ·{" "}
                              {planningImport.numberOfFloors.toLocaleString("en-US")} floors ·{" "}
                              {planningImport.grossFloorAreaSqm.toLocaleString("en-US")} sqm GFA
                            </p>
                          </div>
                          <span className="module-pill">{planningImport.status.replaceAll("_", " ")}</span>
                        </div>

                        <dl className="module-facts">
                          <div>
                            <dt>Module Cost</dt>
                            <dd>{formatCurrency(totals.totalCostCents)}</dd>
                          </div>
                          <div>
                            <dt>Weight</dt>
                            <dd>{formatWeightKg(totals.totalWeightKg)}</dd>
                          </div>
                          <div>
                            <dt>Production Hours</dt>
                            <dd>{formatHours(totals.totalProductionHours)}</dd>
                          </div>
                          <div>
                            <dt>Bathrooms</dt>
                            <dd>{planningImport.bathroomCount.toLocaleString("en-US")}</dd>
                          </div>
                          <div>
                            <dt>Kitchens</dt>
                            <dd>{planningImport.kitchenCount.toLocaleString("en-US")}</dd>
                          </div>
                        </dl>

                        <div className="production-table-wrap">
                          <table className="production-table">
                            <thead>
                              <tr>
                                <th>Module</th>
                                <th>Source Metric</th>
                                <th>Quantity</th>
                                <th>Cost</th>
                                <th>Weight</th>
                                <th>Hours</th>
                              </tr>
                            </thead>
                            <tbody>
                              {planningImport.lines.map((line) => (
                                <tr key={line.id}>
                                  <td>
                                    <strong>{line.moduleName}</strong>
                                    <span>{line.moduleSku}</span>
                                  </td>
                                  <td>{line.sourceMetric}</td>
                                  <td>{line.quantity.toLocaleString("en-US")}</td>
                                  <td>{formatCurrency(lineCostCents(line, line.quantity))}</td>
                                  <td>{formatWeightKg(lineWeightKg(line, line.quantity))}</td>
                                  <td>{formatHours(lineProductionHours(line, line.quantity))}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        <div className="assignment-actions">
                          {planningImport.estimate ? (
                            <Link className="button-primary" href="/estimators">
                              Open Draft Estimate
                            </Link>
                          ) : null}
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </section>
          </div>
        </div>
      </section>
    </main>
  );
}
