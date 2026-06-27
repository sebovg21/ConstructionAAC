import Link from "next/link";
import { ShipmentStatus } from "@prisma/client";
import { ActionForm } from "@/app/components/action-form";
import { createShipment, updateShipmentStatus } from "./actions";
import { formatDate, formatDateInputValue, formatWeightKg } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const statusLabels: Record<ShipmentStatus, string> = {
  PLANNED: "Planned",
  LOADING: "Loading",
  IN_TRANSIT: "In transit",
  DELIVERED: "Delivered",
  INSTALLED: "Installed",
};

const editableStatuses = Object.keys(statusLabels) as ShipmentStatus[];

async function getShipmentData() {
  try {
    const [shipments, projects, productionRuns] = await Promise.all([
      prisma.shipment.findMany({
        include: {
          productionRun: {
            include: {
              module: true,
            },
          },
          project: true,
        },
        orderBy: [{ departureDate: "asc" }, { createdAt: "desc" }],
      }),
      prisma.project.findMany({
        orderBy: [{ name: "asc" }],
      }),
      prisma.productionRun.findMany({
        include: {
          module: true,
        },
        orderBy: [{ createdAt: "desc" }],
      }),
    ]);

    const now = new Date();
    const activeShipments = shipments.filter((shipment) =>
      ["PLANNED", "LOADING", "IN_TRANSIT"].includes(shipment.status),
    );
    const delayedShipments = activeShipments.filter((shipment) => shipment.eta && shipment.eta < now);
    const weightInTransit = shipments
      .filter((shipment) => shipment.status === "IN_TRANSIT")
      .reduce((total, shipment) => total + shipment.weightKg, 0);

    return {
      activeShipments,
      connected: true,
      delayedShipments,
      productionRuns,
      projects,
      shipments,
      weightInTransit,
    };
  } catch {
    return {
      activeShipments: [],
      connected: false,
      delayedShipments: [],
      productionRuns: [],
      projects: [],
      shipments: [],
      weightInTransit: 0,
    };
  }
}

function defaultEta() {
  const date = new Date();
  date.setDate(date.getDate() + 2);
  return formatDateInputValue(date);
}

function shipmentStatusClass(status: ShipmentStatus) {
  if (status === "DELIVERED" || status === "INSTALLED") {
    return "capacity-warning capacity-warning-under";
  }

  if (status === "IN_TRANSIT" || status === "LOADING") {
    return "capacity-warning capacity-warning-near";
  }

  return "rounded-lg border border-white/10 bg-white/[0.06] p-5";
}

export default async function ShipmentsPage() {
  const { activeShipments, connected, delayedShipments, productionRuns, projects, shipments, weightInTransit } =
    await getShipmentData();

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <section className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-6 py-8">
        <nav className="flex items-center justify-between border-b border-white/10 pb-5">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-300">ConstructionIQ</p>
            <h1 className="mt-2 text-3xl font-semibold">Logistics & Shipment Management</h1>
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
            <div className={connected ? "status status-live" : "status status-offline"}>
              {connected ? "Database connected" : "Database not connected"}
            </div>
          </div>
        </nav>

        <div className="py-10">
          <section className="kpi-grid production-kpi-grid">
            <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
              <p className="text-sm text-slate-400">Active Shipments</p>
              <p className="mt-3 text-4xl font-semibold">{activeShipments.length.toLocaleString("en-US")}</p>
              <p className="mt-2 text-sm text-cyan-200">planned, loading, or in transit</p>
            </article>
            <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
              <p className="text-sm text-slate-400">Delayed Shipments</p>
              <p className="mt-3 text-4xl font-semibold">{delayedShipments.length.toLocaleString("en-US")}</p>
              <p className="mt-2 text-sm text-cyan-200">ETA has passed</p>
            </article>
            <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
              <p className="text-sm text-slate-400">Weight In Transit</p>
              <p className="mt-3 text-4xl font-semibold">{formatWeightKg(weightInTransit)}</p>
              <p className="mt-2 text-sm text-cyan-200">currently moving</p>
            </article>
            <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
              <p className="text-sm text-slate-400">Total Shipments</p>
              <p className="mt-3 text-4xl font-semibold">{shipments.length.toLocaleString("en-US")}</p>
              <p className="mt-2 text-sm text-cyan-200">logistics records</p>
            </article>
          </section>

          <div className="modules-layout mt-8">
            <aside className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
              <p className="text-sm text-slate-400">Create shipment</p>
              <h2 className="mt-2 text-3xl font-semibold">Dispatch modules to site</h2>
              <p className="mt-3 text-sm text-slate-300">
                Connect each shipment to a project and production run for factory-to-site traceability.
              </p>
              <ActionForm action={createShipment} className="module-form mt-8">
                <label>
                  Shipment ID
                  <input name="shipmentNumber" required placeholder="SHIP-AAC-001" />
                </label>
                <label>
                  Project
                  <select name="projectId" required defaultValue="">
                    <option value="" disabled>
                      Select project
                    </option>
                    {projects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="module-form-wide">
                  Production Run
                  <select name="productionRunId" required defaultValue="">
                    <option value="" disabled>
                      Select production run
                    </option>
                    {productionRuns.map((run) => (
                      <option key={run.id} value={run.id}>
                        {run.runNumber} ({run.module?.name ?? "Unknown module"})
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Carrier
                  <input name="carrier" required placeholder="NorthLine Logistics" />
                </label>
                <label>
                  Truck Number
                  <input name="truckNumber" required placeholder="HH-CIQ-204" />
                </label>
                <label>
                  Departure Date
                  <input name="departureDate" required type="date" defaultValue={formatDateInputValue(new Date())} />
                </label>
                <label>
                  ETA
                  <input name="eta" required type="date" defaultValue={defaultEta()} />
                </label>
                <label>
                  Weight
                  <input name="weightKg" required type="number" min="1" placeholder="18000" />
                </label>
                <label>
                  Status
                  <select name="status" required defaultValue="PLANNED">
                    {editableStatuses.map((status) => (
                      <option key={status} value={status}>
                        {statusLabels[status]}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Origin
                  <input name="origin" required defaultValue="ConstructionIQ AAC Factory, Hamburg" />
                </label>
                <label>
                  Destination
                  <input name="destination" required placeholder="Project site address" />
                </label>
                <button
                  className="button-primary module-form-wide"
                  disabled={!connected || projects.length === 0 || productionRuns.length === 0}
                  type="submit"
                >
                  Create shipment
                </button>
              </ActionForm>
            </aside>

            <section>
              <div className="flex items-center justify-between module-list-header">
                <div>
                  <p className="text-sm text-slate-400">Shipment timeline</p>
                  <h2 className="mt-2 text-3xl font-semibold">{shipments.length} shipments</h2>
                </div>
              </div>

              <div className="shipment-timeline mt-8">
                {shipments.length === 0 ? (
                  <article className="rounded-lg border border-white/10 bg-white/5 p-5">
                    <p className="font-semibold">No shipments yet</p>
                    <p className="mt-2 text-sm text-slate-300">
                      {connected
                        ? "Create the first shipment once production runs are ready to dispatch."
                        : "Start PostgreSQL and run the Prisma migrations to load shipment data."}
                    </p>
                  </article>
                ) : (
                  shipments.map((shipment) => (
                    <article key={shipment.id} className={shipmentStatusClass(shipment.status)}>
                      <div className="module-card-main">
                        <div>
                          <p className="text-sm text-cyan-200">{shipment.shipmentNumber}</p>
                          <h3>{shipment.project.name}</h3>
                          <p className="mt-2 text-sm text-slate-300">
                            {shipment.productionRun?.runNumber ?? "No run"} ·{" "}
                            {shipment.productionRun?.module?.name ?? "Unknown module"}
                          </p>
                        </div>
                        <span className="module-pill">{statusLabels[shipment.status]}</span>
                      </div>

                      <dl className="module-facts mt-3">
                        <div>
                          <dt>Carrier</dt>
                          <dd>{shipment.carrier}</dd>
                        </div>
                        <div>
                          <dt>Truck</dt>
                          <dd>{shipment.truckNumber || shipment.trackingNumber || "Not set"}</dd>
                        </div>
                        <div>
                          <dt>Departure</dt>
                          <dd>{formatDate(shipment.departureDate)}</dd>
                        </div>
                        <div>
                          <dt>ETA</dt>
                          <dd>{formatDate(shipment.eta)}</dd>
                        </div>
                        <div>
                          <dt>Weight</dt>
                          <dd>{formatWeightKg(shipment.weightKg)}</dd>
                        </div>
                      </dl>

                      <div className="shipment-route">
                        <span>{shipment.origin}</span>
                        <span>{shipment.destination}</span>
                      </div>

                      <ActionForm action={updateShipmentStatus.bind(null, shipment.id)} className="status-form">
                        <select name="status" defaultValue={shipment.status}>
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
