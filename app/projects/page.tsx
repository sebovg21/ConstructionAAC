import Link from "next/link";
import { ProjectStatus } from "@prisma/client";
import { ActionForm } from "@/app/components/action-form";
import { createProject, deleteProject, updateProject } from "./actions";
import { ActionState } from "@/lib/action-state";
import { projectTypeLabels } from "@/lib/estimator";
import { formatCurrency, formatDate, formatDateInputValue, formatHours, formatMoneyInputValue } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const statusLabels: Record<ProjectStatus, string> = {
  PLANNING: "Planning",
  ACTIVE: "Active",
  ON_HOLD: "On hold",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

async function getProjects() {
  try {
    const projects = await prisma.project.findMany({
      orderBy: [{ updatedAt: "desc" }, { name: "asc" }],
    });

    return { connected: true, projects };
  } catch {
    return { connected: false, projects: [] };
  }
}

function ProjectForm({
  action,
  project,
  submitLabel,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  project?: {
    name: string;
    clientName: string;
    siteAddress: string;
    status: ProjectStatus;
    startDate: Date | null;
    targetEndDate: Date | null;
    budgetCents: number;
    description: string | null;
  };
  submitLabel: string;
}) {
  return (
    <ActionForm action={action} className="module-form">
      <label>
        Project Name
        <input name="name" required defaultValue={project?.name} placeholder="Riverside Health Clinic" />
      </label>
      <label>
        Client
        <input name="clientName" required defaultValue={project?.clientName} placeholder="Riverside Health Group" />
      </label>
      <label>
        Location
        <input name="siteAddress" required defaultValue={project?.siteAddress} placeholder="Austin, TX" />
      </label>
      <label>
        Status
        <select name="status" required defaultValue={project?.status ?? "PLANNING"}>
          {Object.entries(statusLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Start Date
        <input name="startDate" type="date" defaultValue={formatDateInputValue(project?.startDate ?? null)} />
      </label>
      <label>
        Target Completion Date
        <input name="targetEndDate" type="date" defaultValue={formatDateInputValue(project?.targetEndDate ?? null)} />
      </label>
      <label className="module-form-wide">
        Budget
        <input
          name="budget"
          required
          type="number"
          min="0"
          step="0.01"
          defaultValue={project ? formatMoneyInputValue(project.budgetCents) : undefined}
          placeholder="2500000.00"
        />
      </label>
      <label className="module-form-wide">
        Description
        <textarea
          name="description"
          defaultValue={project?.description ?? ""}
          placeholder="Scope, delivery notes, and high-level project context"
        />
      </label>
      <button className="button-primary module-form-wide" type="submit">
        {submitLabel}
      </button>
    </ActionForm>
  );
}

export default async function ProjectsPage() {
  const { connected, projects } = await getProjects();

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <section className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-6 py-8">
        <nav className="flex items-center justify-between border-b border-white/10 pb-5">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-300">ConstructionIQ</p>
            <h1 className="mt-2 text-3xl font-semibold">Projects Core</h1>
          </div>
          <div className="nav-actions">
            <Link className="nav-link" href="/">
              Dashboard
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

        <div className="modules-layout py-10">
          <aside className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
            <p className="text-sm text-slate-400">Create project</p>
            <h2 className="mt-2 text-3xl font-semibold">Start a project workspace</h2>
            <p className="mt-3 text-sm text-slate-300">
              Track client, location, budget, schedule, and lifecycle state before assigning modules.
            </p>
            <div className="mt-8">
              <ProjectForm action={createProject} submitLabel="Create project" />
            </div>
          </aside>

          <section>
            <div className="flex items-center justify-between module-list-header">
              <div>
                <p className="text-sm text-slate-400">Project portfolio</p>
                <h2 className="mt-2 text-3xl font-semibold">{projects.length} projects</h2>
              </div>
            </div>

            <div className="mt-8 grid gap-4">
              {projects.length === 0 ? (
                <article className="rounded-lg border border-white/10 bg-white/5 p-5">
                  <p className="font-semibold">No projects yet</p>
                  <p className="mt-2 text-sm text-slate-300">
                    {connected
                      ? "Create the first construction project with the form."
                      : "Start PostgreSQL and run the Prisma migration to load project data."}
                  </p>
                </article>
              ) : (
                projects.map((project) => (
                  <article key={project.id} className="module-card">
                    <div className="module-card-main">
                      <div>
                        <p className="text-sm text-cyan-200">{project.code}</p>
                        <h3>{project.name}</h3>
                        <p className="mt-2 text-sm text-slate-300">
                          {project.description ?? "No description provided."}
                        </p>
                      </div>
                      <span className="module-pill">{statusLabels[project.status]}</span>
                    </div>

                    <dl className="module-facts">
                      <div>
                        <dt>Client</dt>
                        <dd>{project.clientName}</dd>
                      </div>
                      <div>
                        <dt>Location</dt>
                        <dd>{project.siteAddress}</dd>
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
                        <dt>Budget</dt>
                        <dd>{formatCurrency(project.budgetCents)}</dd>
                      </div>
                      <div>
                        <dt>Project Type</dt>
                        <dd>{project.projectType ? projectTypeLabels[project.projectType] : "Not set"}</dd>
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

                    <div className="assignment-actions">
                      <Link className="button-primary" href={`/projects/${project.id}`}>
                        View details
                      </Link>
                    </div>

                    <details className="module-edit">
                      <summary>Edit project</summary>
                      <ProjectForm
                        action={updateProject.bind(null, project.id)}
                        project={project}
                        submitLabel="Save changes"
                      />
                    </details>

                    <ActionForm action={deleteProject.bind(null, project.id)}>
                      <button className="button-danger" type="submit">
                        Delete project
                      </button>
                    </ActionForm>
                  </article>
                ))
              )}
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}
