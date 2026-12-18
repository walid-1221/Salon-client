"use client";

import * as React from "react";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";

import { api } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { toast } from "@/components/ui/toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Appointment = {
  id?: string;
  _id?: string;
  customerName?: string;
  customerEmail?: string;
  serviceName?: string;
  category?: string;
  appointmentDate?: string;
  appointmentTime?: string;
  timeSlot?: string;
  message?: string;
  price?: number;
  servicePrice?: number;
  status: "pending" | "confirmed" | "cancelled";
  paymentStatus?: "unpaid" | "paid";
  createdAt?: string;
};

function appointmentId(appt: Appointment): string {
  return String(appt._id || appt.id || "").trim();
}

function statusBadge(status: Appointment["status"]) {
  const map = {
    pending: "bg-yellow-500/15 text-yellow-300 border-yellow-500/20",
    confirmed: "bg-emerald-500/15 text-emerald-300 border-emerald-500/20",
    cancelled: "bg-red-500/15 text-red-300 border-red-500/20",
  } as const;
  return <Badge className={`border ${map[status]} capitalize`}>{status}</Badge>;
}

export default function ManageAppointmentsPage() {
  const [appointments, setAppointments] = React.useState<Appointment[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ ok: boolean; appointments: Appointment[] }>("/admin/appointments");
      setAppointments(res.appointments || []);
    } catch (e) {
      toast.add({ type: "error", title: "Failed to load appointments", description: e instanceof Error ? e.message : "Please try again." });
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => { load(); }, [load]);

  async function updateStatus(appt: Appointment, status: "confirmed" | "cancelled") {
    const id = appointmentId(appt);
    if (!id) {
      toast.add({
        type: "error",
        title: "Action failed",
        description: "Missing appointment id. Please refresh and try again.",
      });
      return;
    }

    setBusyId(`${id}:${status}`);
    try {
      await api.patch(`/admin/appointments/${encodeURIComponent(id)}/status`, { status });
      toast.add({
        type: "success",
        title: status === "confirmed" ? "Appointment confirmed" : "Appointment cancelled",
      });
      await load();
    } catch (err) {
      toast.add({
        type: "error",
        title: "Action failed",
        description: err instanceof Error ? err.message : "Could not update appointment.",
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-orange-400 uppercase">Admin</p>
        <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">Manage Appointments</h1>
        <p className="mt-2 text-sm text-white/50">Review and manage all customer appointment requests.</p>
      </div>

      <Card className="border-white/10 bg-white/[0.03] text-white">
        <CardHeader>
          <CardTitle className="text-lg">All Appointments</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-12 animate-pulse rounded-lg bg-white/5" />)}</div>
          ) : appointments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 px-6 py-12 text-center text-white/50">No appointments found.</div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-white/10 hover:bg-transparent">
                    <TableHead className="text-white/50">Customer</TableHead>
                    <TableHead className="text-white/50">Service</TableHead>
                    <TableHead className="text-white/50">Date & Time</TableHead>
                    <TableHead className="text-white/50">Requested</TableHead>
                    <TableHead className="text-white/50">Message</TableHead>
                    <TableHead className="text-white/50">Price</TableHead>
                    <TableHead className="text-white/50">Status</TableHead>
                    <TableHead className="text-white/50">Payment</TableHead>
                    <TableHead className="text-right text-white/50">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {appointments.map((a) => {
                    const id = appointmentId(a);
                    const busy = busyId?.startsWith(`${id}:`) ?? false;
                    return (
                      <TableRow key={id || `${a.customerEmail}-${a.appointmentDate}-${a.appointmentTime}`} className="border-white/10 hover:bg-white/[0.02]">
                        <TableCell>
                          <div>
                            <p className="font-medium text-white">{a.customerName || "Customer"}</p>
                            <p className="text-xs text-white/40">{a.customerEmail || "?"}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <p className="text-white/85">{a.serviceName || "?"}</p>
                          <p className="text-xs text-white/40">{a.category || ""}</p>
                        </TableCell>
                        <TableCell className="text-sm text-white/70">
                          <p>{a.appointmentDate || "?"}</p>
                          <p className="text-white/40">{a.timeSlot || a.appointmentTime || ""}</p>
                        </TableCell>
                        <TableCell className="text-xs text-white/50">{formatDateTime(a.createdAt)}</TableCell>
                        <TableCell className="max-w-52 text-xs text-white/55">
                          <span className="line-clamp-2">{a.message || "-"}</span>
                        </TableCell>
                        <TableCell className="text-white/80">${Number(a.price ?? a.servicePrice ?? 0).toFixed(2)}</TableCell>
                        <TableCell>{statusBadge(a.status)}</TableCell>
                        <TableCell>
                          <Badge className={a.paymentStatus === "paid" ? "border border-blue-500/20 bg-blue-500/15 text-blue-300" : "border border-white/15 bg-white/5 text-white/60"}>
                            {a.paymentStatus || "unpaid"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center justify-end gap-2">
                            {a.status === "pending" && (
                              <Button size="sm" disabled={busy || !id} onClick={() => updateStatus(a, "confirmed")} className="bg-emerald-600 text-white hover:bg-emerald-700">
                                {busyId === `${id}:confirmed` ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
                                Confirm
                              </Button>
                            )}
                            {(a.status === "pending" || a.status === "confirmed") && (
                              <Button size="sm" variant="outline" disabled={busy || !id} onClick={() => updateStatus(a, "cancelled")} className="border-red-500/30 bg-transparent text-red-300 hover:bg-red-500/10">
                                {busyId === `${id}:cancelled` ? <Loader2 className="size-4 animate-spin" /> : <XCircle className="size-4" />}
                                Cancel
                              </Button>
                            )}
                            {a.status === "cancelled" && <span className="text-xs text-white/35">No actions</span>}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
