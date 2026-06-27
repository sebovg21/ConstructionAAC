"use client";

import Link from "next/link";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <section className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-6 py-8">
        <nav className="flex items-center justify-between border-b border-white/10 pb-5">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-300">ConstructionIQ</p>
            <h1 className="mt-2 text-3xl font-semibold">Something Went Wrong</h1>
          </div>
          <div className="nav-actions">
            <Link className="nav-link" href="/">
              Dashboard
            </Link>
            <button className="button-primary" onClick={reset} type="button">
              Try again
            </button>
          </div>
        </nav>

        <article className="mt-8 rounded-lg border border-white/10 bg-white/5 p-5">
          <p className="font-semibold">ConstructionIQ could not complete this request.</p>
          <p className="mt-2 text-sm text-slate-300">
            Please retry the action. If the problem continues, check the database connection and server logs.
          </p>
        </article>
      </section>
    </main>
  );
}
