"use client";

import * as React from "react";
import { CalendarCheck2, CalendarClock, CircleDollarSign, Scissors, Users } from "lucide-react";

import { api } from "@/lib/api";
import { toast } from "@/components/ui/toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Stats = {
  totalCustomers: number;
  totalActiveServices: number;
  totalAppointments: number;
  pendingAppointments: number;
  confirmedAppointments: number;
  totalSuccessfulPayments: number;
};

export default function AdminOverviewPage() {
  const [stats, setStats] = React.useState<Stats | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    (async () => {
      try {
        const res = await api.get<{ ok: boolean; stats: Stats }>("/admin/stats");
        setStats(res.stats);
      } catch (e) {
        toast.add({ type: "error", title: "Failed to load stats", description: e instanceof Error ? e.message : "Please try again." });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const cards = [
    { label: "Total Customers", value: stats?.totalCustomers ?? 0, icon: Users, color: "text-sky-400", bg: "bg-sky-500/10" },
    { label: "Active Services", value: stats?.totalActiveServices ?? 0, icon: Scissors, color: "text-orange-400", bg: "bg-orange-500/10" },
    { label: "Total Appointments", value: stats?.totalAppointments ?? 0, icon: CalendarClock, color: "text-violet-400", bg: "bg-violet-500/10" },
    { label: "Pending", value: stats?.pendingAppointments ?? 0, icon: CalendarClock, color: "text-yellow-400", bg: "bg-yellow-500/10" },
    { label: "Confirmed", value: stats?.confirmedAppointments ?? 0, icon: CalendarCheck2, color: "text-emerald-400", bg: "bg-emerald-500/10" },
    { label: "Successful Payments", value: stats?.totalSuccessfulPayments ?? 0, icon: CircleDollarSign, color: "text-green-400", bg: "bg-green-500/10" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-orange-400 uppercase">Admin Dashboard</p>
        <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">Overview</h1>
        <p className="mt-2 text-sm text-white/50">Monitor your salon business at a glance.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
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
    </div>
  );
}
