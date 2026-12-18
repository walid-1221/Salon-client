import { Suspense } from "react";

import ServiceDetailsClient from "./service-details-client";

function DetailsFallback() {
  return (
    <main className="min-h-svh bg-[#0a0a0a] text-white">
      <section className="border-b border-white/10 bg-[radial-gradient(ellipse_at_top,rgba(222,91,21,0.16),transparent_55%),linear-gradient(to_bottom,#111110,#0a0a0a)]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold tracking-[0.28em] text-brand uppercase">Service Details</p>
          <div className="mt-4 h-12 w-2/3 max-w-lg animate-pulse rounded bg-white/10" />
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="h-96 animate-pulse rounded-xl border border-white/10 bg-white/[0.03]" />
          <div className="h-96 animate-pulse rounded-xl border border-white/10 bg-white/[0.03]" />
        </div>
      </section>
    </main>
  );
}

export default function ServiceDetailsPage() {
  return (
    <Suspense fallback={<DetailsFallback />}>
      <ServiceDetailsClient />
    </Suspense>
  );
}
