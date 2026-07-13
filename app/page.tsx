import Link from "next/link";
import { capacityUtilization, weeklyCapacity } from "@/lib/calculations";
import { calculateEstimateTotals } from "@/lib/estimator";
import { formatCurrency, formatDecimalPercent, formatPercent, formatWeightKg } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

async function getDashboardMetrics() {
  try {
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    weekStart.setHours(0, 0, 0, 0);

    const [
      projectCount,
      activeProjects,
      moduleCount,
      productionRuns,
      activeShipments,
      deliveredThisWeek,
      delayedShipments,
      weightInTransit,
      estimates,
      planningImports,
      clientApartmentDesigns,
      factorySettings,
      productionHours,
    ] =
      await Promise.all([
      prisma.project.count(),
      prisma.project.count({ where: { status: "ACTIVE" } }),
      prisma.module.count(),
      prisma.productionRun.count({
        where: { status: { in: ["PLANNED", "IN_PROGRESS"] } },
      }),
      prisma.shipment.count({
        where: { status: { in: ["PLANNED", "LOADING", "IN_TRANSIT"] } },
      }),
      prisma.shipment.count({
        where: {
          deliveredAt: { gte: weekStart },
          status: { in: ["DELIVERED", "INSTALLED"] },
        },
      }),
      prisma.shipment.count({
        where: {
          eta: { lt: now },
          status: { in: ["PLANNED", "LOADING", "IN_TRANSIT"] },
        },
      }),
      prisma.shipment.aggregate({
        where: { status: "IN_TRANSIT" },
        _sum: { weightKg: true },
      }),
      prisma.estimate.findMany({
        include: {
          lines: true,
        },
      }),
      prisma.planningImport.count(),
      prisma.clientApartmentDesign.count(),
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

    const availableCapacity = weeklyCapacity(factorySettings);
    const requiredCapacity = productionHours._sum.productionHours ?? 0;
    const utilization = capacityUtilization(requiredCapacity, availableCapacity);
    const estimateTotals = estimates.map((estimate) =>
      calculateEstimateTotals(
        estimate.lines.map((line) => ({ module: line, quantity: line.quantity })),
        {
          installationMarkupPercent: estimate.installationMarkupPercent,
          logisticsMarkupPercent: estimate.logisticsMarkupPercent,
          overheadPercent: estimate.overheadPercent,
          profitMarginPercent: estimate.profitMarginPercent,
        },
        factorySettings,
        requiredCapacity,
      ),
    );
    const pipelineValue = estimateTotals.reduce((total, estimate) => total + estimate.recommendedSalesPriceCents, 0);
    const averageMargin =
      estimateTotals.length > 0
        ? estimateTotals.reduce((total, estimate) => total + estimate.expectedMarginPercent, 0) / estimateTotals.length
        : 0;

    return {
      connected: true,
      metrics: [
        { label: "Total Estimates", value: estimates.length.toString(), detail: "sales scenarios" },
        { label: "Client Designs", value: clientApartmentDesigns.toString(), detail: "personalized layouts matched" },
        { label: "Planning Imports", value: planningImports.toString(), detail: "plan-to-module datasets" },
        { label: "Pipeline Value", value: formatCurrency(pipelineValue), detail: "recommended price" },
        { label: "Average Margin", value: formatDecimalPercent(averageMargin), detail: "estimate portfolio" },
        {
          label: "Awaiting Approval",
          value: estimates.filter((estimate) => estimate.status === "AWAITING_APPROVAL").length.toString(),
          detail: "not yet converted",
        },
        { label: "Projects", value: projectCount.toString(), detail: `${activeProjects} active` },
        { label: "Module Catalog", value: moduleCount.toString(), detail: "standardized assemblies" },
        { label: "Production Runs", value: productionRuns.toString(), detail: "open factory work" },
        { label: "Active Shipments", value: activeShipments.toString(), detail: "planned, loading, or in transit" },
        { label: "Delivered This Week", value: deliveredThisWeek.toString(), detail: "arrived or installed" },
        { label: "Delayed Shipments", value: delayedShipments.toString(), detail: "ETA has passed" },
        { label: "Weight In Transit", value: formatWeightKg(weightInTransit._sum.weightKg ?? 0), detail: "currently moving" },
        { label: "Available Capacity", value: `${Math.round(availableCapacity).toLocaleString("en-US")}h`, detail: "target weekly capacity" },
        { label: "Required Capacity", value: `${requiredCapacity.toLocaleString("en-US")}h`, detail: "planned production hours" },
        { label: "Utilization", value: formatPercent(utilization), detail: "required / available" },
      ],
    };
  } catch {
    return {
      connected: false,
      metrics: [
        { label: "Projects", value: "0", detail: "waiting for database" },
        { label: "Client Designs", value: "0", detail: "waiting for database" },
        { label: "Planning Imports", value: "0", detail: "waiting for database" },
        { label: "Total Estimates", value: "0", detail: "waiting for database" },
        { label: "Pipeline Value", value: "$0", detail: "waiting for database" },
        { label: "Average Margin", value: "0%", detail: "waiting for database" },
        { label: "Awaiting Approval", value: "0", detail: "waiting for database" },
        { label: "Module Catalog", value: "0", detail: "waiting for database" },
        { label: "Production Runs", value: "0", detail: "waiting for database" },
        { label: "Active Shipments", value: "0", detail: "waiting for database" },
        { label: "Delivered This Week", value: "0", detail: "waiting for database" },
        { label: "Delayed Shipments", value: "0", detail: "waiting for database" },
        { label: "Weight In Transit", value: "0 kg", detail: "waiting for database" },
        { label: "Available Capacity", value: "0h", detail: "waiting for database" },
        { label: "Required Capacity", value: "0h", detail: "waiting for database" },
        { label: "Utilization", value: "0%", detail: "waiting for database" },
      ],
    };
  }
}

const workflows = [
  "Plan projects and assign module packages",
  "Track factory production runs by line and status",
  "Coordinate shipments from plant to job site",
];

export default async function Home() {
  const { connected, metrics } = await getDashboardMetrics();

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <section className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-6 py-8">
        <nav className="flex items-center justify-between border-b border-white/10 pb-5">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-300">ConstructionIQ</p>
            <h1 className="mt-2 text-3xl font-semibold">Project intelligence for modular construction</h1>
          </div>
          <div className="nav-actions">
            <Link className="nav-link" href="/projects">
              Projects
            </Link>
            <Link className="nav-link" href="/estimators">
              Estimators
            </Link>
            <Link className="nav-link" href="/client-configurator">
              Client Configurator
            </Link>
            <Link className="nav-link" href="/planning-imports">
              Planning Imports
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
            <Link className="nav-link" href="/factory-settings">
              Factory Settings
            </Link>
            <Link className="nav-link" href="/admin/demo-data">
              Demo Data
            </Link>
            <div className={connected ? "status status-live" : "status status-offline"}>
              {connected ? "Database connected" : "Database not connected"}
            </div>
          </div>
        </nav>

        <div className="grid flex-1 gap-8 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div>
            <p className="max-w-2xl text-lg leading-8 text-slate-300">
              ConstructionIQ gives project teams one operating layer for projects, module definitions, production
              runs, and job-site shipments.
            </p>
            <div className="mt-8 grid gap-3">
              {workflows.map((workflow) => (
                <div key={workflow} className="flex items-center gap-3 rounded-lg border border-white/10 bg-white/5 p-4">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-cyan-300 text-sm font-bold text-slate-950">
                    ✓
                  </span>
                  <span className="text-slate-100">{workflow}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {metrics.map((metric) => (
              <article key={metric.label} className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
                <p className="text-sm text-slate-400">{metric.label}</p>
                <p className="mt-3 text-4xl font-semibold">{metric.value}</p>
                <p className="mt-2 text-sm text-cyan-200">{metric.detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
