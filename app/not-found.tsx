import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <section className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-6 py-8">
        <nav className="flex items-center justify-between border-b border-white/10 pb-5">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-300">ConstructionIQ</p>
            <h1 className="mt-2 text-3xl font-semibold">Page Not Found</h1>
          </div>
          <div className="nav-actions">
            <Link className="nav-link" href="/">
              Dashboard
            </Link>
            <Link className="nav-link" href="/projects">
              Projects
            </Link>
          </div>
        </nav>

        <article className="mt-8 rounded-lg border border-white/10 bg-white/5 p-5">
          <p className="font-semibold">This ConstructionIQ page does not exist.</p>
          <p className="mt-2 text-sm text-slate-300">
            The record may have been removed, or the address may be incorrect.
          </p>
        </article>
      </section>
    </main>
  );
}
