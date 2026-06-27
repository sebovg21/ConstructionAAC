import Link from "next/link";
import { ActionForm } from "@/app/components/action-form";
import { updateFactorySettings } from "./actions";
import {
  capacityUtilization,
  capacityWarning,
  weeklyCapacity as calculateWeeklyCapacity,
} from "@/lib/calculations";
import { formatPercent, formatRoundedHours } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

async function getFactoryCapacityData() {
  try {
    const [settings, productionHours] = await Promise.all([
      prisma.factorySettings.upsert({
        where: { name: "default" },
        update: {},
        create: { name: "default" },
      }),
      prisma.productionRun.aggregate({
        where: {
          status: {
            in: ["PLANNED", "IN_PROGRESS"],
          },
        },
        _sum: {
          productionHours: true,
        },
      }),
    ]);

    const weeklyCapacity = calculateWeeklyCapacity(settings);
    const requiredCapacity = productionHours._sum.productionHours ?? 0;
    const utilization = capacityUtilization(requiredCapacity, weeklyCapacity);

    return {
      connected: true,
      requiredCapacity,
      settings,
      utilization,
      weeklyCapacity,
      warning: capacityWarning(utilization),
    };
  } catch {
    return {
      connected: false,
      requiredCapacity: 0,
      settings: {
        productionLines: 2,
        workingHoursPerDay: 8,
        workingDaysPerWeek: 5,
        utilizationTarget: 85,
      },
      utilization: 0,
      weeklyCapacity: 68,
      warning: capacityWarning(0),
    };
  }
}

export default async function FactorySettingsPage() {
  const { connected, requiredCapacity, settings, utilization, weeklyCapacity, warning } = await getFactoryCapacityData();

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <section className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-6 py-8">
        <nav className="flex items-center justify-between border-b border-white/10 pb-5">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-300">ConstructionIQ</p>
            <h1 className="mt-2 text-3xl font-semibold">Factory Settings</h1>
          </div>
          <div className="nav-actions">
            <Link className="nav-link" href="/">
              Dashboard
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
            <p className="text-sm text-slate-400">Factory capacity model</p>
            <h2 className="mt-2 text-3xl font-semibold">Set weekly production capacity</h2>
            <p className="mt-3 text-sm text-slate-300">
              Capacity is calculated from production lines, available working time, and utilization target.
            </p>
            <ActionForm action={updateFactorySettings} className="module-form mt-8">
              <label>
                Production lines
                <input name="productionLines" required type="number" min="1" defaultValue={settings.productionLines} />
              </label>
              <label>
                Working hours per day
                <input
                  name="workingHoursPerDay"
                  required
                  type="number"
                  min="1"
                  max="24"
                  defaultValue={settings.workingHoursPerDay}
                />
              </label>
              <label>
                Working days per week
                <input
                  name="workingDaysPerWeek"
                  required
                  type="number"
                  min="1"
                  max="7"
                  defaultValue={settings.workingDaysPerWeek}
                />
              </label>
              <label>
                Utilization target %
                <input
                  name="utilizationTarget"
                  required
                  type="number"
                  min="1"
                  max="100"
                  defaultValue={settings.utilizationTarget}
                />
              </label>
              <button className="button-primary module-form-wide" disabled={!connected} type="submit">
                Save factory settings
              </button>
            </ActionForm>
          </aside>

          <section>
            <div className="kpi-grid production-kpi-grid">
              <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
                <p className="text-sm text-slate-400">Total Planned Production Hours</p>
                <p className="mt-3 text-4xl font-semibold">{formatRoundedHours(requiredCapacity)}</p>
                <p className="mt-2 text-sm text-cyan-200">open production runs</p>
              </article>
              <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
                <p className="text-sm text-slate-400">Weekly Capacity</p>
                <p className="mt-3 text-4xl font-semibold">{formatRoundedHours(weeklyCapacity)}</p>
                <p className="mt-2 text-sm text-cyan-200">target-adjusted</p>
              </article>
              <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
                <p className="text-sm text-slate-400">Capacity Utilization</p>
                <p className="mt-3 text-4xl font-semibold">{formatPercent(utilization)}</p>
                <p className="mt-2 text-sm text-cyan-200">required / available</p>
              </article>
              <article className={warning.className}>
                <p className="text-sm text-slate-400">Capacity Warning</p>
                <p className="mt-3 text-3xl font-semibold">{warning.label}</p>
                <p className="mt-2 text-sm">{warning.detail}</p>
              </article>
            </div>

            <article className="mt-8 rounded-lg border border-white/10 bg-white/5 p-5">
              <p className="font-semibold">Capacity formula</p>
              <p className="mt-2 text-sm text-slate-300">
                Weekly capacity = production lines x working hours per day x working days per week x utilization target.
              </p>
            </article>
          </section>
        </div>
      </section>
    </main>
  );
}
