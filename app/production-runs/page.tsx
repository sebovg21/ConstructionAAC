import Link from "next/link";
import { ProductionRunStatus } from "@prisma/client";
import { ActionForm } from "@/app/components/action-form";
import { generateProductionRuns, updateProductionRunStatus } from "./actions";
import { capacityUtilization, lineProductionHours, weeklyCapacity as calculateWeeklyCapacity } from "@/lib/calculations";
import { formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type DemandRow = {
  moduleId: string;
  moduleName: string;
  moduleType: string;
  totalQuantity: number;
  totalProductionHours: number;
  linkedProjects: string[];
};

const statusLabels: Record<string, string> = {
  PLANNED: "Planned",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

const editableStatuses: ProductionRunStatus[] = ["PLANNED", "IN_PROGRESS", "COMPLETED", "CANCELLED"];

async function getProductionData() {
  try {
    const [activeProjects, demand, productionRuns] = await Promise.all([
      prisma.project.count({ where: { status: "ACTIVE" } }),
      prisma.projectModule.findMany({
        where: {
          project: {
            status: "ACTIVE",
          },
        },
        include: {
          module: true,
          project: true,
        },
        orderBy: [{ module: { name: "asc" } }],
      }),
      prisma.productionRun.findMany({
        include: {
          module: true,
          projectModule: {
            include: {
              module: true,
            },
          },
        },
        orderBy: [{ createdAt: "desc" }],
      }),
    ]);
    const factorySettings = await prisma.factorySettings.upsert({
      where: { name: "default" },
      update: {},
      create: { name: "default" },
    });

    const demandByModule = new Map<string, DemandRow>();

    for (const item of demand) {
      const existing = demandByModule.get(item.moduleId);

      if (existing) {
        existing.totalQuantity += item.quantity;
        existing.totalProductionHours += lineProductionHours(item.module, item.quantity);
        if (!existing.linkedProjects.includes(item.project.name)) {
          existing.linkedProjects.push(item.project.name);
        }
      } else {
        demandByModule.set(item.moduleId, {
          moduleId: item.moduleId,
          moduleName: item.module.name,
          moduleType: item.module.moduleType,
          totalQuantity: item.quantity,
          totalProductionHours: lineProductionHours(item.module, item.quantity),
          linkedProjects: [item.project.name],
        });
      }
    }

    const demandRows = Array.from(demandByModule.values()).sort((a, b) => a.moduleName.localeCompare(b.moduleName));
    const plannedProductionHours = demandRows.reduce((total, item) => total + item.totalProductionHours, 0);
    const totalModuleDemand = demandRows.reduce((total, item) => total + item.totalQuantity, 0);
    const requiredCapacity = productionRuns
      .filter((run) => run.status === "PLANNED" || run.status === "IN_PROGRESS")
      .reduce((total, run) => total + run.productionHours, 0);
    const weeklyCapacity = calculateWeeklyCapacity(factorySettings);
    const utilization = capacityUtilization(requiredCapacity, weeklyCapacity);

    return {
      connected: true,
      activeProjects,
      demandRows,
      plannedProductionHours,
      requiredCapacity,
      totalModuleDemand,
      utilization,
      weeklyCapacity,
      productionRuns,
    };
  } catch {
    return {
      connected: false,
      activeProjects: 0,
      demandRows: [],
      plannedProductionHours: 0,
      requiredCapacity: 0,
      totalModuleDemand: 0,
      utilization: 0,
      weeklyCapacity: 0,
      productionRuns: [],
    };
  }
}

export default async function ProductionRunsPage() {
  const {
    connected,
    activeProjects,
    demandRows,
    plannedProductionHours,
    productionRuns,
    requiredCapacity,
    totalModuleDemand,
    utilization,
    weeklyCapacity,
  } = await getProductionData();

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <section className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-6 py-8">
        <nav className="flex items-center justify-between border-b border-white/10 pb-5">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-300">ConstructionIQ</p>
            <h1 className="mt-2 text-3xl font-semibold">Production Run Generator</h1>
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
            <Link className="nav-link" href="/factory-settings">
              Factory Settings
            </Link>
            <Link className="nav-link" href="/shipments">
              Shipments
            </Link>
            <div className={connected ? "status status-live" : "status status-offline"}>
              {connected ? "Database connected" : "Database not connected"}
            </div>
          </div>
        </nav>

        <div className="py-10">
          <section className="kpi-grid production-kpi-grid">
            <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
              <p className="text-sm text-slate-400">Total Active Projects</p>
              <p className="mt-3 text-4xl font-semibold">{activeProjects.toLocaleString("en-US")}</p>
              <p className="mt-2 text-sm text-cyan-200">in demand planning</p>
            </article>
            <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
              <p className="text-sm text-slate-400">Total Module Demand</p>
              <p className="mt-3 text-4xl font-semibold">{totalModuleDemand.toLocaleString("en-US")}</p>
              <p className="mt-2 text-sm text-cyan-200">units required</p>
            </article>
            <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
              <p className="text-sm text-slate-400">Planned Production Hours</p>
              <p className="mt-3 text-4xl font-semibold">{plannedProductionHours.toLocaleString("en-US")}</p>
              <p className="mt-2 text-sm text-cyan-200">factory load</p>
            </article>
            <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
              <p className="text-sm text-slate-400">Production Runs</p>
              <p className="mt-3 text-4xl font-semibold">{productionRuns.length.toLocaleString("en-US")}</p>
              <p className="mt-2 text-sm text-cyan-200">generated batches</p>
            </article>
            <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
              <p className="text-sm text-slate-400">Weekly Capacity</p>
              <p className="mt-3 text-4xl font-semibold">{Math.round(weeklyCapacity).toLocaleString("en-US")}h</p>
              <p className="mt-2 text-sm text-cyan-200">factory settings</p>
            </article>
            <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
              <p className="text-sm text-slate-400">Required Capacity</p>
              <p className="mt-3 text-4xl font-semibold">{requiredCapacity.toLocaleString("en-US")}h</p>
              <p className="mt-2 text-sm text-cyan-200">open production runs</p>
            </article>
            <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
              <p className="text-sm text-slate-400">Utilization</p>
              <p className="mt-3 text-4xl font-semibold">{Math.round(utilization).toLocaleString("en-US")}%</p>
              <p className="mt-2 text-sm text-cyan-200">required / available</p>
            </article>
          </section>

          <div className="production-actions mt-8">
            <div>
              <p className="text-sm text-slate-400">Module demand across active projects</p>
              <h2 className="mt-2 text-3xl font-semibold">{demandRows.length} module groups</h2>
            </div>
            <ActionForm action={generateProductionRuns}>
              <button className="button-primary" disabled={!connected || demandRows.length === 0} type="submit">
                Generate Production Runs
              </button>
            </ActionForm>
          </div>

          <section className="mt-8 rounded-lg border border-white/10 bg-white/[0.06] p-5">
            <div className="production-table-wrap">
              <table className="production-table">
                <thead>
                  <tr>
                    <th>Module name</th>
                    <th>Total quantity needed</th>
                    <th>Total production hours</th>
                    <th>Linked projects</th>
                  </tr>
                </thead>
                <tbody>
                  {demandRows.length === 0 ? (
                    <tr>
                      <td colSpan={4}>
                        {connected
                          ? "No active project module demand yet."
                          : "Start PostgreSQL and run the Prisma migrations to load production demand."}
                      </td>
                    </tr>
                  ) : (
                    demandRows.map((row) => (
                      <tr key={row.moduleId}>
                        <td>
                          <strong>{row.moduleName}</strong>
                          <span>{row.moduleType}</span>
                        </td>
                        <td>{row.totalQuantity.toLocaleString("en-US")}</td>
                        <td>{row.totalProductionHours.toLocaleString("en-US")}</td>
                        <td>{row.linkedProjects.join(", ")}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="mt-8">
            <div className="flex items-center justify-between module-list-header">
              <div>
                <p className="text-sm text-slate-400">Generated factory batches</p>
                <h2 className="mt-2 text-3xl font-semibold">Production runs table</h2>
              </div>
            </div>

            <div className="mt-8 rounded-lg border border-white/10 bg-white/[0.06] p-5">
              <div className="production-table-wrap">
                <table className="production-table">
                  <thead>
                    <tr>
                      <th>Run ID</th>
                      <th>Module</th>
                      <th>Quantity</th>
                      <th>Status</th>
                      <th>Production Hours</th>
                      <th>Created Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {productionRuns.length === 0 ? (
                      <tr>
                        <td colSpan={6}>No production runs generated yet.</td>
                      </tr>
                    ) : (
                      productionRuns.map((run) => {
                        const module = run.module ?? run.projectModule?.module;

                        return (
                          <tr key={run.id}>
                            <td>
                              <strong>{run.runNumber}</strong>
                            </td>
                            <td>{module?.name ?? "Unknown module"}</td>
                            <td>{run.quantityPlanned.toLocaleString("en-US")}</td>
                            <td>
                              <ActionForm action={updateProductionRunStatus.bind(null, run.id)} className="status-form">
                                <select name="status" defaultValue={run.status}>
                                  {editableStatuses.map((status) => (
                                    <option key={status} value={status}>
                                      {statusLabels[status]}
                                    </option>
                                  ))}
                                </select>
                                <button className="button-primary" type="submit">
                                  Update
                                </button>
                              </ActionForm>
                            </td>
                            <td>{run.productionHours.toLocaleString("en-US")}</td>
                            <td>{formatDate(run.createdAt)}</td>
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
      </section>
    </main>
  );
}
