import { Suspense } from "react";

import ServicesClient from "./services-client";

function ServicesFallback() {
  return (
    <main className="min-h-svh bg-[#0a0a0a] text-white">
      <section className="border-b border-white/10 bg-[radial-gradient(ellipse_at_top,rgba(222,91,21,0.18),transparent_55%),linear-gradient(to_bottom,#111110,#0a0a0a)]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-18 lg:px-8">
          <p className="text-xs font-semibold tracking-[0.28em] text-brand uppercase">Our Services</p>
          <h1 className="mt-3 font-heading text-4xl font-semibold tracking-tight sm:text-5xl">
            Find Your Perfect Service
          </h1>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="h-14 animate-pulse rounded-xl border border-white/10 bg-white/[0.03]" />
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-72 animate-pulse rounded-sm border border-white/10 bg-white/[0.03]" />
          ))}
        </div>
      </section>
    </main>
  );
}

export default function ServicesPage() {
  return (
    <Suspense fallback={<ServicesFallback />}>
      <ServicesClient />
    </Suspense>
  );
}
