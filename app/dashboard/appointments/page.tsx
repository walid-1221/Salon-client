"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Calendar, Clock, CreditCard, Eye, XCircle } from "lucide-react";

import { api } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { toast } from "@/components/ui/toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Appointment = {
  id?: string;
  _id?: string;
  serviceName: string;
  serviceImage?: string;
  category?: string;
  price: number;
  appointmentDate: string;
  appointmentTime: string;
  status: "pending" | "confirmed" | "cancelled";
  paymentStatus: "unpaid" | "paid";
  createdAt?: string;
  message?: string;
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

function paymentBadge(status: Appointment["paymentStatus"]) {
  return status === "paid" ? (
    <Badge className="border border-blue-500/20 bg-blue-500/15 text-blue-300">Paid</Badge>
  ) : (
    <Badge className="border border-white/15 bg-white/5 text-white/60">Unpaid</Badge>
  );
}

export default function CustomerAppointmentsPage() {
  const [appointments, setAppointments] = React.useState<Appointment[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [actionId, setActionId] = React.useState<string | null>(null);
  const searchParams = useSearchParams();
  const router = useRouter();

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ ok: boolean; appointments: Appointment[] }>("/appointments/my");
      setAppointments(res.appointments || []);
    } catch (e) {
      toast.add({ type: "error", title: "Failed to load appointments", description: e instanceof Error ? e.message : "Please try again." });
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const res = await api.get<{ ok: boolean; appointments: Appointment[] }>("/appointments/my");
        if (!ignore) setAppointments(res.appointments || []);
      } catch (e) {
        if (!ignore) {
          toast.add({ type: "error", title: "Failed to load appointments", description: e instanceof Error ? e.message : "Please try again." });
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, []);

  // Handle Stripe return
  React.useEffect(() => {
    const payment = searchParams.get("payment");
    const sessionId = searchParams.get("session_id");
    if (payment === "success" && sessionId) {
      (async () => {
        try {
          // The webhook finalizes payment asynchronously and may land
          // a few seconds after the redirect back. Poll the read-only
          // verify endpoint briefly until the DB reports paid, then
          // reload so the badge updates without a manual refresh.
          for (let attempt = 0; attempt < 5; attempt++) {
            const verification = await api.post<{ ok: boolean; paid?: boolean }>("/payments/verify-payment", { sessionId });
            if (verification?.paid) break;
            if (attempt < 4) {
              await new Promise((resolve) => setTimeout(resolve, 2000));
            }
          }
          toast.add({
            type: "success",
            title: "Payment returned successfully",
            description: "The Stripe webhook finalizes your appointment payment status.",
          });
          await load();
        } catch (e) {
          toast.add({ type: "error", title: "Payment verification failed", description: e instanceof Error ? e.message : "Please contact support." });
        } finally {
          router.replace("/dashboard/appointments");
        }
      })();
    } else if (payment === "cancelled") {
      toast.add({ type: "info", title: "Payment cancelled", description: "You can pay anytime from this page." });
      router.replace("/dashboard/appointments");
    }
  }, [searchParams, router, load]);

  async function handleCancel(appt: Appointment) {
    const id = appointmentId(appt);
    if (!id) {
      toast.add({ type: "error", title: "Could not cancel appointment", description: "Missing appointment id. Please refresh and try again." });
      return;
    }
    setActionId(id);
    try {
      await api.patch(`/appointments/${encodeURIComponent(id)}/cancel`);
      toast.add({ type: "success", title: "Appointment cancelled" });
      await load();
    } catch (e) {
      toast.add({ type: "error", title: "Could not cancel", description: e instanceof Error ? e.message : "Please try again." });
    } finally {
      setActionId(null);
    }
  }

  async function handlePay(appt: Appointment) {
    const id = appointmentId(appt);
    if (!id) {
      toast.add({ type: "error", title: "Payment could not start", description: "Missing appointment id. Please refresh and try again." });
      return;
    }

    setActionId(id);
    try {
      const res = await api.post<{ ok: boolean; url?: string; error?: string }>("/payments/create-checkout-session", {
        appointmentId: id,
      });

      if (!res?.url) {
        throw new Error(res?.error || "Stripe checkout URL was not returned.");
      }

      window.location.href = res.url;
    } catch (e) {
      toast.add({
        type: "error",
        title: "Payment could not start",
        description: e instanceof Error ? e.message : "Please try again.",
      });
      setActionId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-orange-400 uppercase">Customer Dashboard</p>
          <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">My Appointments</h1>
          <p className="mt-2 text-sm text-white/50">View and manage your appointment requests.</p>
        </div>
        <Button className="bg-orange-500 text-white hover:bg-orange-600" onClick={() => router.push("/services")}>
          Book a Service
        </Button>
      </div>

      <Card className="border-white/10 bg-white/[0.03] text-white">
        <CardHeader>
          <CardTitle className="text-lg">Appointment Requests</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-14 animate-pulse rounded-lg bg-white/5" />
              ))}
            </div>
          ) : appointments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 px-6 py-12 text-center">
              <Calendar className="mx-auto size-8 text-orange-400" />
              <p className="mt-3 font-medium">No appointments yet</p>
              <p className="mt-1 text-sm text-white/45">When you book a service, it will appear here.</p>
              <Button className="mt-4 bg-orange-500 text-white hover:bg-orange-600" onClick={() => router.push("/services")}>
                Browse Services
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-white/10 hover:bg-transparent">
                    <TableHead className="text-white/50">Service</TableHead>
                    <TableHead className="text-white/50">Date & Time</TableHead>
                    <TableHead className="text-white/50">Requested</TableHead>
                    <TableHead className="text-white/50">Price</TableHead>
                    <TableHead className="text-white/50">Status</TableHead>
                    <TableHead className="text-white/50">Payment</TableHead>
                    <TableHead className="text-right text-white/50">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {appointments.map((a) => (
                    <TableRow key={appointmentId(a) || `${a.serviceName}-${a.appointmentDate}-${a.appointmentTime}`} className="border-white/10 hover:bg-white/[0.02]">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="size-10 shrink-0 overflow-hidden rounded-lg bg-white/10">
                            {a.serviceImage ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={a.serviceImage} alt={a.serviceName} className="size-full object-cover" />
                            ) : (
                              <div className="grid size-full place-items-center text-xs text-white/30">N/A</div>
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-white">{a.serviceName}</p>
                            <p className="text-xs text-white/40">{a.category || "Service"}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-white/70">
                        <div className="flex flex-col gap-0.5">
                          <span className="inline-flex items-center gap-1.5"><Calendar className="size-3.5 text-orange-400" />{a.appointmentDate}</span>
                          <span className="inline-flex items-center gap-1.5 text-white/45"><Clock className="size-3.5" />{a.appointmentTime}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-white/50">{formatDateTime(a.createdAt)}</TableCell>
                      <TableCell className="font-medium text-white">${Number(a.price || 0).toFixed(2)}</TableCell>
                      <TableCell>{statusBadge(a.status)}</TableCell>
                      <TableCell>{paymentBadge(a.paymentStatus)}</TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-2">
                          <Dialog>
                            <DialogTrigger
                              render={
                                <Button variant="ghost" size="icon" className="text-white/60 hover:bg-white/10 hover:text-white" />
                              }
                            >
                              <Eye className="size-4" />
                            </DialogTrigger>
                            <DialogContent className="border-white/10 bg-[#151515] text-white">
                              <DialogHeader>
                                <DialogTitle>{a.serviceName}</DialogTitle>
                                <DialogDescription className="text-white/45">Appointment details</DialogDescription>
                              </DialogHeader>
                              <div className="space-y-3 text-sm">
                                <Row label="Category" value={a.category || "-"} />
                                <Row label="Date" value={a.appointmentDate} />
                                <Row label="Time" value={a.appointmentTime} />
                                <Row label="Price" value={`$${Number(a.price || 0).toFixed(2)}`} />
                                <Row label="Status" value={a.status} />
                                <Row label="Payment" value={a.paymentStatus} />
                                <Row label="Message" value={a.message || "-"} />
                              </div>
                            </DialogContent>
                          </Dialog>

                          {a.status === "pending" && (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={actionId === appointmentId(a) || !appointmentId(a)}
                              onClick={() => handleCancel(a)}
                              className="border-red-500/30 bg-transparent text-red-300 hover:bg-red-500/10 hover:text-red-200"
                            >
                              <XCircle className="size-4" />
                              Cancel
                            </Button>
                          )}

                          {a.status === "confirmed" && a.paymentStatus === "unpaid" && (
                            <Button
                              size="sm"
                              disabled={!appointmentId(a) || actionId === appointmentId(a)}
                              onClick={() => handlePay(a)}
                              className="bg-orange-500 text-white hover:bg-orange-600"
                            >
                              <CreditCard className="size-4" />
                              {actionId === appointmentId(a) ? "Redirecting..." : "Pay Now"}
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-white/5 pb-2 last:border-0 last:pb-0">
      <span className="text-white/45">{label}</span>
      <span className="text-right text-white/85 capitalize">{value}</span>
    </div>
  );
}
