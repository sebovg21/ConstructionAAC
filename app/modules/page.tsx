import Link from "next/link";
import { ModuleStatus } from "@prisma/client";
import { ActionForm } from "@/app/components/action-form";
import { createModule, deleteModule, updateModule } from "./actions";
import { ActionState } from "@/lib/action-state";
import { formatCurrency, formatHours, formatMoneyInputValue, formatWeightKg } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const statusLabels: Record<ModuleStatus, string> = {
  DESIGN: "Design",
  READY_FOR_PRODUCTION: "Ready for production",
  IN_PRODUCTION: "In production",
  QUALITY_CHECK: "Quality check",
  READY_TO_SHIP: "Ready to ship",
  SHIPPED: "Shipped",
  INSTALLED: "Installed",
};

async function getModules() {
  try {
    const modules = await prisma.module.findMany({
      orderBy: [{ updatedAt: "desc" }, { name: "asc" }],
    });

    return { connected: true, modules };
  } catch {
    return { connected: false, modules: [] };
  }
}

function dimensions(lengthMm: number, widthMm: number, heightMm: number) {
  return `${lengthMm} x ${widthMm} x ${heightMm} mm`;
}

function ModuleForm({
  action,
  module,
  submitLabel,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  module?: {
    name: string;
    sku: string;
    description: string | null;
    moduleType: string;
    lengthMm: number;
    widthMm: number;
    heightMm: number;
    weightKg: number;
    unitCostCents: number;
    productionHours: number;
    status: ModuleStatus;
  };
  submitLabel: string;
}) {
  return (
    <ActionForm action={action} className="module-form">
      <label>
        Name
        <input name="name" required defaultValue={module?.name} placeholder="Exam Room Module" />
      </label>
      <label>
        SKU
        <input name="sku" required defaultValue={module?.sku} placeholder="CLINIC-EXAM-12X32" />
      </label>
      <label>
        Type
        <input name="moduleType" required defaultValue={module?.moduleType} placeholder="Healthcare" />
      </label>
      <label>
        Status
        <select name="status" required defaultValue={module?.status ?? "DESIGN"}>
          {Object.entries(statusLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Length (mm)
        <input name="lengthMm" required type="number" min="0" defaultValue={module?.lengthMm} />
      </label>
      <label>
        Width (mm)
        <input name="widthMm" required type="number" min="0" defaultValue={module?.widthMm} />
      </label>
      <label>
        Height (mm)
        <input name="heightMm" required type="number" min="0" defaultValue={module?.heightMm} />
      </label>
      <label>
        Weight (kg)
        <input name="weightKg" required type="number" min="0" defaultValue={module?.weightKg} />
      </label>
      <label>
        Unit cost
        <input
          name="unitCost"
          required
          type="number"
          min="0"
          step="0.01"
          defaultValue={module ? formatMoneyInputValue(module.unitCostCents) : undefined}
          placeholder="125000.00"
        />
      </label>
      <label>
        Production time (hours)
        <input name="productionHours" required type="number" min="0" step="0.01" defaultValue={module?.productionHours} />
      </label>
      <label className="module-form-wide">
        Description
        <textarea name="description" defaultValue={module?.description ?? ""} placeholder="Factory-ready module notes" />
      </label>
      <button className="button-primary module-form-wide" type="submit">
        {submitLabel}
      </button>
    </ActionForm>
  );
}

export default async function ModulesPage() {
  const { connected, modules } = await getModules();

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <section className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-6 py-8">
        <nav className="flex items-center justify-between border-b border-white/10 pb-5">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-300">ConstructionIQ</p>
            <h1 className="mt-2 text-3xl font-semibold">Module Core</h1>
          </div>
          <div className="nav-actions">
            <Link className="nav-link" href="/">
              Dashboard
            </Link>
            <Link className="nav-link" href="/projects">
              Projects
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
            <p className="text-sm text-slate-400">Create module</p>
            <h2 className="mt-2 text-3xl font-semibold">Add a catalog assembly</h2>
            <p className="mt-3 text-sm text-slate-300">
              Define reusable modules with cost, production duration, logistics weight, and lifecycle status.
            </p>
            <div className="mt-8">
              <ModuleForm action={createModule} submitLabel="Create module" />
            </div>
          </aside>

          <section>
            <div className="flex items-center justify-between module-list-header">
              <div>
                <p className="text-sm text-slate-400">Module catalog</p>
                <h2 className="mt-2 text-3xl font-semibold">{modules.length} modules</h2>
              </div>
            </div>

            <div className="mt-8 grid gap-4">
              {modules.length === 0 ? (
                <article className="rounded-lg border border-white/10 bg-white/5 p-5">
                  <p className="font-semibold">No modules yet</p>
                  <p className="mt-2 text-sm text-slate-300">
                    {connected
                      ? "Create the first reusable construction module with the form."
                      : "Start PostgreSQL and run the Prisma migration to load module data."}
                  </p>
                </article>
              ) : (
                modules.map((module) => (
                  <article key={module.id} className="module-card">
                    <div className="module-card-main">
                      <div>
                        <p className="text-sm text-cyan-200">{module.sku}</p>
                        <h3>{module.name}</h3>
                        <p className="mt-2 text-sm text-slate-300">{module.description ?? "No description provided."}</p>
                      </div>
                      <span className="module-pill">{statusLabels[module.status]}</span>
                    </div>

                    <dl className="module-facts">
                      <div>
                        <dt>Type</dt>
                        <dd>{module.moduleType}</dd>
                      </div>
                      <div>
                        <dt>Dimensions</dt>
                        <dd>{dimensions(module.lengthMm, module.widthMm, module.heightMm)}</dd>
                      </div>
                      <div>
                        <dt>Weight</dt>
                        <dd>{formatWeightKg(module.weightKg)}</dd>
                      </div>
                      <div>
                        <dt>Unit cost</dt>
                        <dd>{formatCurrency(module.unitCostCents)}</dd>
                      </div>
                      <div>
                        <dt>Production time</dt>
                        <dd>{formatHours(module.productionHours)}</dd>
                      </div>
                    </dl>

                    <details className="module-edit">
                      <summary>Edit module</summary>
                      <ModuleForm
                        action={updateModule.bind(null, module.id)}
                        module={module}
                        submitLabel="Save changes"
                      />
                    </details>

                    <ActionForm action={deleteModule.bind(null, module.id)}>
                      <button className="button-danger" type="submit">
                        Delete module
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
