import Link from "next/link";
import { ActionForm } from "@/app/components/action-form";
import {
  ensureApartmentTemplates,
} from "./actions";
import { createClientApartmentDesign } from "./actions";
import { LayoutDesigner } from "./layout-designer";
import {
  kitchenStyleLabels,
  livingPreferenceLabels,
  standardApartmentTemplates,
  startModeLabels,
} from "@/lib/apartment-configurator";
import { lineCostCents, lineProductionHours, lineWeightKg, projectTotals } from "@/lib/calculations";
import { formatCurrency, formatHours, formatWeightKg } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

async function getConfiguratorData() {
  try {
    const [templates, designs] = await Promise.all([
      prisma.apartmentTemplate.findMany({
        include: {
          modules: {
            include: { module: true },
          },
        },
        orderBy: [{ targetAreaSqm: "asc" }],
      }),
      prisma.clientApartmentDesign.findMany({
        include: {
          estimate: {
            select: { id: true, status: true },
          },
          matchedTemplate: {
            include: {
              modules: {
                include: { module: true },
              },
            },
          },
        },
        orderBy: [{ updatedAt: "desc" }],
        take: 12,
      }),
    ]);

    return { connected: true, designs, templates };
  } catch {
    return { connected: false, designs: [], templates: [] };
  }
}

function templateFacts(template: {
  bathroomCount: number;
  bedroomCount: number;
  kitchenStyle: keyof typeof kitchenStyleLabels;
  livingPreference: keyof typeof livingPreferenceLabels;
  targetAreaSqm: number;
}) {
  return `${template.targetAreaSqm} sqm · ${template.bedroomCount} bed · ${template.bathroomCount} bath · ${kitchenStyleLabels[template.kitchenStyle]} · ${livingPreferenceLabels[template.livingPreference]}`;
}

function FloorPlanPreview({
  balcony,
  bathroomCount,
  bedroomCount,
  kitchenStyle,
  livingPreference,
}: {
  balcony: boolean;
  bathroomCount: number;
  bedroomCount: number;
  kitchenStyle: keyof typeof kitchenStyleLabels;
  livingPreference: keyof typeof livingPreferenceLabels;
}) {
  const livingSize = livingPreference === "LARGE" ? "2fr" : livingPreference === "BALANCED" ? "1.5fr" : "1fr";

  return (
    <div
      aria-label="Apartment layout preview"
      className="rounded-lg border border-white/10 bg-slate-900 p-3"
      style={{
        display: "grid",
        gap: "6px",
        gridTemplateColumns: `${livingSize} 1fr`,
        gridTemplateRows: "56px 56px 56px",
      }}
    >
      <div className="rounded bg-cyan-300/20 p-2 text-xs text-cyan-100" style={{ gridRow: "span 2" }}>
        Living
      </div>
      <div className="rounded bg-white/10 p-2 text-xs text-slate-200">
        {kitchenStyle === "COMPACT" ? "Kitchenette" : kitchenStyle === "OPEN" ? "Open Kitchen" : "Kitchen"}
      </div>
      <div className="rounded bg-white/10 p-2 text-xs text-slate-200">Bath x{bathroomCount}</div>
      <div className="rounded bg-white/10 p-2 text-xs text-slate-200">Bedroom x{bedroomCount || "Studio"}</div>
      <div className="rounded bg-white/10 p-2 text-xs text-slate-200">{balcony ? "Balcony" : "Storage"}</div>
    </div>
  );
}

export default async function ClientConfiguratorPage() {
  const { connected, designs, templates } = await getConfiguratorData();
  const templateCount = templates.length;
  const averageMatch =
    designs.length > 0
      ? designs.reduce((total, design) => total + design.matchScore, 0) / designs.length
      : 0;
  const generatedDemand = designs.reduce(
    (total, design) =>
      total + design.matchedTemplate.modules.reduce((sum, templateModule) => sum + templateModule.quantity, 0),
    0,
  );
  const displayedTemplates = templates.length > 0 ? templates : standardApartmentTemplates;

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <section className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-6 py-8">
        <nav className="flex items-center justify-between border-b border-white/10 pb-5">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-300">ConstructionIQ</p>
            <h1 className="mt-2 text-3xl font-semibold">Client Apartment Configurator</h1>
          </div>
          <div className="nav-actions">
            <Link className="nav-link" href="/">
              Dashboard
            </Link>
            <Link className="nav-link" href="/estimators">
              Estimators
            </Link>
            <Link className="nav-link" href="/planning-imports">
              Planning Imports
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
              <p className="text-sm text-slate-400">Standard Designs</p>
              <p className="mt-3 text-4xl font-semibold">{templateCount.toLocaleString("en-US")}</p>
              <p className="mt-2 text-sm text-cyan-200">factory-safe apartment types</p>
            </article>
            <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
              <p className="text-sm text-slate-400">Client Designs</p>
              <p className="mt-3 text-4xl font-semibold">{designs.length.toLocaleString("en-US")}</p>
              <p className="mt-2 text-sm text-cyan-200">captured preferences</p>
            </article>
            <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
              <p className="text-sm text-slate-400">Average Match</p>
              <p className="mt-3 text-4xl font-semibold">{Math.round(averageMatch)}%</p>
              <p className="mt-2 text-sm text-cyan-200">template fit confidence</p>
            </article>
            <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
              <p className="text-sm text-slate-400">Generated Demand</p>
              <p className="mt-3 text-4xl font-semibold">{generatedDemand.toLocaleString("en-US")}</p>
              <p className="mt-2 text-sm text-cyan-200">standard factory modules</p>
            </article>
          </section>

          <div className="modules-layout mt-8">
            <aside className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
              <p className="text-sm text-slate-400">Customer experience</p>
              <h2 className="mt-2 text-3xl font-semibold">Personalize the apartment</h2>
              <p className="mt-3 text-sm text-slate-300">
                The customer makes high-level design choices. ConstructionIQ maps them back to the closest standard apartment design and creates a draft estimate automatically.
              </p>

              {templates.length === 0 ? (
                <ActionForm action={ensureApartmentTemplates} className="mt-8">
                  <button className="button-primary" disabled={!connected} type="submit">
                    Initialize Standard Apartment Designs
                  </button>
                </ActionForm>
              ) : (
                <LayoutDesigner action={createClientApartmentDesign} connected={connected} />
              )}
            </aside>

            <section>
              <div className="flex items-center justify-between module-list-header">
                <div>
                  <p className="text-sm text-slate-400">Factory standard designs</p>
                  <h2 className="mt-2 text-3xl font-semibold">6 controlled choices</h2>
                </div>
              </div>

              <div className="mt-8 grid gap-4">
                {displayedTemplates.map((template) => (
                  <article key={template.code} className="module-card">
                    <div className="module-card-main">
                      <div>
                        <p className="text-sm text-cyan-200">{template.code}</p>
                        <h3>{template.name}</h3>
                        <p className="mt-2 text-sm text-slate-300">{template.description}</p>
                      </div>
                      <span className="module-pill">{template.targetAreaSqm} sqm</span>
                    </div>
                    <FloorPlanPreview
                      balcony={template.balcony}
                      bathroomCount={template.bathroomCount}
                      bedroomCount={template.bedroomCount}
                      kitchenStyle={template.kitchenStyle}
                      livingPreference={template.livingPreference}
                    />
                    <p className="mt-3 text-sm text-cyan-200">{templateFacts(template)}</p>
                    <p className="mt-2 text-sm text-slate-300">{template.layoutNotes}</p>
                  </article>
                ))}
              </div>
            </section>
          </div>

          <section className="mt-8">
            <div className="flex items-center justify-between module-list-header">
              <div>
                <p className="text-sm text-slate-400">Recent customer matches</p>
                <h2 className="mt-2 text-3xl font-semibold">{designs.length} captured designs</h2>
              </div>
            </div>

            <div className="mt-8 grid gap-4">
              {designs.length === 0 ? (
                <article className="rounded-lg border border-white/10 bg-white/5 p-5">
                  <p className="font-semibold">No client designs yet</p>
                  <p className="mt-2 text-sm text-slate-300">
                    Initialize the six apartment templates, then submit a client preference to create the first match and draft estimate.
                  </p>
                </article>
              ) : (
                designs.map((design) => {
                  const totals = projectTotals(
                    design.matchedTemplate.modules.map((templateModule) => ({
                      module: templateModule.module,
                      quantity: templateModule.quantity,
                    })),
                  );

                  return (
                    <article key={design.id} className="module-card">
                      <div className="module-card-main">
                        <div>
                          <p className="text-sm text-cyan-200">
                            {design.customerName} · {startModeLabels[design.startMode]}
                          </p>
                          <h3>{design.projectName}</h3>
                          <p className="mt-2 text-sm text-slate-300">
                            Matched to {design.matchedTemplate.name} with {design.matchScore}% confidence.
                          </p>
                        </div>
                        <span className="module-pill">{design.matchScore}% match</span>
                      </div>

                      <dl className="module-facts">
                        <div>
                          <dt>Desired Size</dt>
                          <dd>{design.desiredAreaSqm.toLocaleString("en-US")} sqm</dd>
                        </div>
                        <div>
                          <dt>Preference</dt>
                          <dd>
                            {design.bedroomCount} bed / {design.bathroomCount} bath
                          </dd>
                        </div>
                        <div>
                          <dt>Kitchen</dt>
                          <dd>{kitchenStyleLabels[design.kitchenStyle]}</dd>
                        </div>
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
                      </dl>

                      <div className="production-table-wrap">
                        <table className="production-table">
                          <thead>
                            <tr>
                              <th>Factory Module</th>
                              <th>Quantity</th>
                              <th>Cost</th>
                              <th>Weight</th>
                              <th>Hours</th>
                            </tr>
                          </thead>
                          <tbody>
                            {design.matchedTemplate.modules.map((templateModule) => (
                              <tr key={templateModule.id}>
                                <td>
                                  <strong>{templateModule.module.name}</strong>
                                  <span>{templateModule.module.sku}</span>
                                </td>
                                <td>{templateModule.quantity.toLocaleString("en-US")}</td>
                                <td>{formatCurrency(lineCostCents(templateModule.module, templateModule.quantity))}</td>
                                <td>{formatWeightKg(lineWeightKg(templateModule.module, templateModule.quantity))}</td>
                                <td>{formatHours(lineProductionHours(templateModule.module, templateModule.quantity))}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <div className="assignment-actions">
                        {design.estimate ? (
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
      </section>
    </main>
  );
}
