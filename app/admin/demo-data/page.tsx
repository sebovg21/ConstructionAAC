import Link from "next/link";
import { loadDemoData } from "./actions";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type SearchParams = {
  assignments?: string;
  estimates?: string;
  factorySettings?: string;
  modules?: string;
  productionRuns?: string;
  projects?: string;
  shipments?: string;
  status?: string;
};

async function getDatabaseStatus() {
  try {
    await prisma.user.count();
    return true;
  } catch {
    return false;
  }
}

function countValue(value: string | undefined) {
  return Number.parseInt(value ?? "0", 10).toLocaleString("en-US");
}

export default async function DemoDataPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const connected = await getDatabaseStatus();
  const alreadyLoaded = params.status === "exists";
  const error = params.status === "error";
  const loaded = params.status === "loaded";

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <section className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-6 py-8">
        <nav className="flex items-center justify-between border-b border-white/10 pb-5">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-300">ConstructionIQ</p>
            <h1 className="mt-2 text-3xl font-semibold">Demo Data</h1>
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
            <p className="text-sm text-slate-400">Safe seed action</p>
            <h2 className="mt-2 text-3xl font-semibold">Load AAC demo data</h2>
            <p className="mt-3 text-sm text-slate-300">
              Creates missing demo modules, projects, assignments, production runs, and factory settings without
              deleting existing user data.
            </p>
            <form action={loadDemoData} className="mt-8">
              <button className="button-primary" disabled={!connected} type="submit">
                Load Demo Data
              </button>
            </form>
          </aside>

          <section>
            {error ? (
              <article className="capacity-warning capacity-warning-over">
                <p className="text-sm text-slate-400">Seed status</p>
                <p className="mt-3 text-3xl font-semibold">Demo data could not be loaded.</p>
                <p className="mt-2 text-sm">Check the database connection and try again.</p>
              </article>
            ) : null}

            {alreadyLoaded ? (
              <article className="capacity-warning capacity-warning-under">
                <p className="text-sm text-slate-400">Seed status</p>
                <p className="mt-3 text-3xl font-semibold">Demo data already loaded.</p>
                <p className="mt-2 text-sm">No new demo records were created.</p>
              </article>
            ) : null}

            {loaded ? (
              <article className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
                <p className="text-sm text-slate-400">Seed complete</p>
                <h2 className="mt-2 text-3xl font-semibold">Demo data loaded</h2>
                <dl className="module-facts mt-8">
                  <div>
                    <dt>Modules</dt>
                    <dd>{countValue(params.modules)}</dd>
                  </div>
                  <div>
                    <dt>Projects</dt>
                    <dd>{countValue(params.projects)}</dd>
                  </div>
                  <div>
                    <dt>Assignments</dt>
                    <dd>{countValue(params.assignments)}</dd>
                  </div>
                  <div>
                    <dt>Production Runs</dt>
                    <dd>{countValue(params.productionRuns)}</dd>
                  </div>
                  <div>
                    <dt>Estimates</dt>
                    <dd>{countValue(params.estimates)}</dd>
                  </div>
                  <div>
                    <dt>Factory Settings</dt>
                    <dd>{countValue(params.factorySettings)}</dd>
                  </div>
                  <div>
                    <dt>Shipments</dt>
                    <dd>{countValue(params.shipments)}</dd>
                  </div>
                </dl>
              </article>
            ) : null}

            {!loaded && !alreadyLoaded && !error ? (
              <article className="rounded-lg border border-white/10 bg-white/5 p-5">
                <p className="font-semibold">Ready to seed</p>
                <p className="mt-2 text-sm text-slate-300">
                  The loader checks modules by SKU and projects by project name before creating anything.
                </p>
              </article>
            ) : null}
          </section>
        </div>
      </section>
    </main>
  );
}
