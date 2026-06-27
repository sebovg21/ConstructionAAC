import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/app/components/action-form";
import { assignModule, removeAssignment, updateAssignmentQuantity } from "./actions";
import { lineCostCents, lineProductionHours, lineWeightKg, projectTotals } from "@/lib/calculations";
import { ActionState } from "@/lib/action-state";
import { projectTypeLabels } from "@/lib/estimator";
import { formatCurrency, formatDate, formatHours, formatWeightKg } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type ProjectDetail = NonNullable<Awaited<ReturnType<typeof getProjectDetail>>["project"]>;
type Assignment = ProjectDetail["projectModules"][number];

async function getProjectDetail(id: string) {
  try {
    const [project, modules] = await Promise.all([
      prisma.project.findUnique({
        where: { id },
        include: {
          projectModules: {
            include: {
              module: true,
            },
            orderBy: [{ updatedAt: "desc" }],
          },
        },
      }),
      prisma.module.findMany({
        orderBy: [{ name: "asc" }],
      }),
    ]);

    return { connected: true, project, modules };
  } catch {
    return { connected: false, project: null, modules: [] };
  }
}

function quantityForm(projectId: string, assignment: Assignment) {
  return (
    <ActionForm
      action={updateAssignmentQuantity.bind(null, projectId, assignment.id)}
      className="assignment-quantity-form"
    >
      <input
        aria-label={`Quantity for ${assignment.module.name}`}
        name="quantity"
        required
        type="number"
        min="1"
        defaultValue={assignment.quantity}
      />
      <button className="button-primary" type="submit">
        Save
      </button>
    </ActionForm>
  );
}

export default async function ProjectDetailsPage({
  params,
}: {
  params: Promise<{
    id: string;
  }>;
}) {
  const { id } = await params;
  const { connected, project, modules } = await getProjectDetail(id);

  if (connected && !project) {
    notFound();
  }

  if (!project) {
    return (
      <main className="min-h-screen bg-slate-950 text-white">
        <section className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-6 py-8">
          <nav className="flex items-center justify-between border-b border-white/10 pb-5">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-300">ConstructionIQ</p>
              <h1 className="mt-2 text-3xl font-semibold">Project Details</h1>
            </div>
            <div className="nav-actions">
              <Link className="nav-link" href="/projects">
                Projects
              </Link>
              <div className="status status-offline">Database not connected</div>
            </div>
          </nav>

          <article className="mt-8 rounded-lg border border-white/10 bg-white/5 p-5">
            <p className="font-semibold">Project unavailable</p>
            <p className="mt-2 text-sm text-slate-300">
              Start PostgreSQL and run the Prisma migrations to view project assignments.
            </p>
          </article>
        </section>
      </main>
    );
  }

  const totals = projectTotals(project.projectModules);
  const assignedModuleIds = new Set(project.projectModules.map((assignment) => assignment.moduleId));
  const availableModules = modules.filter((module) => !assignedModuleIds.has(module.id));

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <section className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-6 py-8">
        <nav className="flex items-center justify-between border-b border-white/10 pb-5">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-300">ConstructionIQ</p>
            <h1 className="mt-2 text-3xl font-semibold">{project.name}</h1>
          </div>
          <div className="nav-actions">
            <Link className="nav-link" href="/projects">
              Projects
            </Link>
            <Link className="nav-link" href="/modules">
              Modules
            </Link>
            <Link className="nav-link" href="/production-runs">
              Production Runs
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
          <section className="project-detail-hero">
            <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
              <p className="text-sm text-cyan-200">{project.code}</p>
              <h2 className="mt-2 text-3xl font-semibold">Project information</h2>
              <p className="mt-3 text-sm text-slate-300">{project.description ?? "No description provided."}</p>
              <dl className="module-facts mt-8">
                <div>
                  <dt>Client</dt>
                  <dd>{project.clientName}</dd>
                </div>
                <div>
                  <dt>Location</dt>
                  <dd>{project.siteAddress}</dd>
                </div>
                <div>
                  <dt>Status</dt>
                  <dd>{project.status.replaceAll("_", " ")}</dd>
                </div>
                <div>
                  <dt>Start Date</dt>
                  <dd>{formatDate(project.startDate)}</dd>
                </div>
                <div>
                  <dt>Target Completion</dt>
                  <dd>{formatDate(project.targetEndDate)}</dd>
                </div>
                <div>
                  <dt>Project Type</dt>
                  <dd>{project.projectType ? projectTypeLabels[project.projectType] : "Not set"}</dd>
                </div>
                <div>
                  <dt>Budget</dt>
                  <dd>{formatCurrency(project.budgetCents)}</dd>
                </div>
                <div>
                  <dt>Estimated Cost</dt>
                  <dd>{project.estimatedProjectCostCents > 0 ? formatCurrency(project.estimatedProjectCostCents) : "Not set"}</dd>
                </div>
                <div>
                  <dt>Estimated Production</dt>
                  <dd>{project.estimatedProductionHours > 0 ? formatHours(project.estimatedProductionHours) : "Not set"}</dd>
                </div>
              </dl>
            </article>

            <div className="kpi-grid">
              <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
                <p className="text-sm text-slate-400">Total Cost</p>
                <p className="mt-3 text-4xl font-semibold">{formatCurrency(totals.totalCostCents)}</p>
                <p className="mt-2 text-sm text-cyan-200">assigned modules</p>
              </article>
              <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
                <p className="text-sm text-slate-400">Total Weight</p>
                <p className="mt-3 text-4xl font-semibold">{formatWeightKg(totals.totalWeightKg)}</p>
                <p className="mt-2 text-sm text-cyan-200">logistics load</p>
              </article>
              <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
                <p className="text-sm text-slate-400">Production Hours</p>
                <p className="mt-3 text-4xl font-semibold">
                  {totals.totalProductionHours.toLocaleString("en-US")}
                </p>
                <p className="mt-2 text-sm text-cyan-200">factory capacity</p>
              </article>
            </div>
          </section>

          <div className="modules-layout mt-8">
            <aside className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
              <p className="text-sm text-slate-400">Assign module</p>
              <h2 className="mt-2 text-3xl font-semibold">Add module package</h2>
              <p className="mt-3 text-sm text-slate-300">
                Select an available catalog module and set the required project quantity.
              </p>
              <ActionForm action={assignModule.bind(null, project.id)} className="module-form mt-8">
                <label className="module-form-wide">
                  Module
                  <select name="moduleId" required defaultValue="">
                    <option value="" disabled>
                      Select module
                    </option>
                    {availableModules.map((module) => (
                      <option key={module.id} value={module.id}>
                        {module.name} ({module.moduleType})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="module-form-wide">
                  Quantity
                  <input name="quantity" required type="number" min="1" defaultValue={1} />
                </label>
                <button className="button-primary module-form-wide" disabled={availableModules.length === 0} type="submit">
                  Add to project
                </button>
              </ActionForm>
              {availableModules.length === 0 ? (
                <p className="mt-3 text-sm text-slate-400">All catalog modules are already assigned to this project.</p>
              ) : null}
            </aside>

            <section>
              <div className="flex items-center justify-between module-list-header">
                <div>
                  <p className="text-sm text-slate-400">Assigned modules</p>
                  <h2 className="mt-2 text-3xl font-semibold">{project.projectModules.length} assignments</h2>
                </div>
              </div>

              <div className="mt-8 grid gap-4">
                {project.projectModules.length === 0 ? (
                  <article className="rounded-lg border border-white/10 bg-white/5 p-5">
                    <p className="font-semibold">No modules assigned</p>
                    <p className="mt-2 text-sm text-slate-300">
                      Add a module package to calculate project cost, weight, and production capacity.
                    </p>
                  </article>
                ) : (
                  project.projectModules.map((assignment) => (
                    <article key={assignment.id} className="module-card">
                      <div className="module-card-main">
                        <div>
                          <p className="text-sm text-cyan-200">{assignment.module.sku}</p>
                          <h3>{assignment.module.name}</h3>
                          <p className="mt-2 text-sm text-slate-300">
                            {assignment.module.description ?? "No description provided."}
                          </p>
                        </div>
                        <span className="module-pill">Qty {assignment.quantity.toLocaleString("en-US")}</span>
                      </div>

                      <dl className="module-facts">
                        <div>
                          <dt>Unit Cost</dt>
                          <dd>{formatCurrency(assignment.module.unitCostCents)}</dd>
                        </div>
                        <div>
                          <dt>Line Cost</dt>
                          <dd>{formatCurrency(lineCostCents(assignment.module, assignment.quantity))}</dd>
                        </div>
                        <div>
                          <dt>Line Weight</dt>
                          <dd>{formatWeightKg(lineWeightKg(assignment.module, assignment.quantity))}</dd>
                        </div>
                        <div>
                          <dt>Production Hours</dt>
                          <dd>{formatHours(lineProductionHours(assignment.module, assignment.quantity))}</dd>
                        </div>
                        <div>
                          <dt>Module Type</dt>
                          <dd>{assignment.module.moduleType}</dd>
                        </div>
                      </dl>

                      <div className="assignment-actions">
                        {quantityForm(project.id, assignment)}
                        <ActionForm action={removeAssignment.bind(null, project.id, assignment.id)}>
                          <button className="button-danger" type="submit">
                            Remove module
                          </button>
                        </ActionForm>
                      </div>
                    </article>
                  ))
                )}
              </div>
            </section>
          </div>
        </div>
      </section>
    </main>
  );
}
