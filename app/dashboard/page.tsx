"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, CheckCircle2, Clock, XCircle } from "lucide-react";

import { useSession } from "@/lib/auth-client";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Stats = { total: number; pending: number; confirmed: number; cancelled: number };

export default function CustomerOverviewPage() {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const [stats, setStats] = React.useState<Stats | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (isPending) return;
    if (!session) {
      router.replace("/signin");
      return;
    }
    const role = (session.user as { role?: string }).role;
    if (role === "admin") {
      router.replace("/admin/dashboard");
      return;
    }

    let mounted = true;
    (async () => {
      try {
        const res = await api.get<{ ok: boolean; stats: Stats }>("/appointments/stats/my");
        if (mounted) setStats(res.stats);
      } catch (e) {
        if (mounted) setError(e instanceof Error ? e.message : "Failed to load stats.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [isPending, session, router]);

  if (isPending) {
    return <LoadingBlock label="Loading dashboard..." />;
  }

  const cards = [
    { label: "Total Requests", value: stats?.total ?? 0, icon: CalendarDays, color: "text-orange-400", bg: "bg-orange-500/10" },
    { label: "Pending", value: stats?.pending ?? 0, icon: Clock, color: "text-yellow-400", bg: "bg-yellow-500/10" },
    { label: "Confirmed", value: stats?.confirmed ?? 0, icon: CheckCircle2, color: "text-emerald-400", bg: "bg-emerald-500/10" },
    { label: "Cancelled", value: stats?.cancelled ?? 0, icon: XCircle, color: "text-red-400", bg: "bg-red-500/10" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-orange-400 uppercase">Customer Dashboard</p>
        <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">Overview</h1>
        <p className="mt-2 text-sm text-white/50">Track your salon appointment requests at a glance.</p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Card key={c.label} className="border-white/10 bg-white/[0.03] text-white">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-white/60">{c.label}</CardTitle>
                <div className={`grid size-9 place-items-center rounded-lg ${c.bg} ${c.color}`}>
                  <Icon className="size-4" />
                </div>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="h-9 w-16 animate-pulse rounded bg-white/10" />
                ) : (
                  <p className="text-3xl font-semibold">{c.value}</p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="border-white/10 bg-white/[0.03] text-white">
        <CardHeader>
          <CardTitle className="text-lg">Quick tips</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-white/55">
          <p>• Browse packages and book an appointment from the Booking Packages page.</p>
          <p>• You can cancel an appointment while it is still <span className="text-yellow-300">pending</span>.</p>
          <p>• When an appointment is <span className="text-emerald-300">confirmed</span>, you can pay securely from My Appointments.</p>
        </CardContent>
      </Card>
    </div>
  );
}

function LoadingBlock({ label }: { label: string }) {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <div className="flex flex-col items-center gap-3 text-white/60">
        <div className="size-8 animate-spin rounded-full border-2 border-white/15 border-t-orange-500" />
        <p className="text-sm">{label}</p>
      </div>
    </div>
  );
}
