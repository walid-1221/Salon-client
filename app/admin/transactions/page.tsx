"use client";

import * as React from "react";
import { api } from "@/lib/api";
import { toast } from "@/components/ui/toast";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type Tx = {
  _id: string;
  customerName?: string;
  customerEmail?: string;
  serviceName?: string;
  appointmentDate?: string;
  amount?: number;
  currency?: string;
  stripeSessionId?: string;
  sessionId?: string;
  status?: string;
  createdAt?: string;
  transactionDate?: string;
};

function formatDate(value?: string) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString();
}

function shortSessionId(value?: string) {
  if (!value) return "-";
  if (value.length <= 18) return value;
  return `${value.slice(0, 18)}...`;
}

function statusBadgeClass(status?: string) {
  const s = (status || "").toLowerCase();
  if (s === "paid" || s === "succeeded" || s === "complete" || s === "completed") {
    return "border border-emerald-500/20 bg-emerald-500/15 text-emerald-300";
  }
  if (s === "pending" || s === "unpaid" || s === "processing") {
    return "border border-amber-500/20 bg-amber-500/15 text-amber-300";
  }
  if (s === "failed" || s === "canceled" || s === "cancelled") {
    return "border border-red-500/20 bg-red-500/15 text-red-300";
  }
  return "border border-white/15 bg-white/5 text-white/60";
}

export default function TransactionsPage() {
  const [items, setItems] = React.useState<Tx[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    (async () => {
      try {
        const res = await api.get<{ ok: boolean; transactions: Tx[] }>("/admin/transactions");
        setItems(Array.isArray(res.transactions) ? res.transactions : []);
      } catch (e) {
        toast.add({
          type: "error",
          title: "Failed to load transactions",
          description: e instanceof Error ? e.message : "Please try again.",
        });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-orange-400 uppercase">Admin</p>
        <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
          Transactions
        </h1>
        <p className="mt-2 text-sm text-white/50">View all payment transactions.</p>
      </div>

      <Card className="border-white/10 bg-white/[0.03] text-white">
        <CardHeader>
          <CardTitle className="text-lg">Payment Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3" aria-label="Loading transactions">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-12 animate-pulse rounded-lg bg-white/5" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 px-6 py-12 text-center text-white/50">
              No transactions yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-white/10 hover:bg-transparent">
                    <TableHead className="text-white/50">Customer</TableHead>
                    <TableHead className="text-white/50">Service</TableHead>
                    <TableHead className="text-white/50">Appointment</TableHead>
                    <TableHead className="text-white/50">Amount</TableHead>
                    <TableHead className="text-white/50">Session ID</TableHead>
                    <TableHead className="text-white/50">Status</TableHead>
                    <TableHead className="text-white/50">Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((t) => {
                    const sessionId = t.stripeSessionId || t.sessionId;
                    const txDate = t.createdAt || t.transactionDate;
                    const amount = Number(t.amount || 0);
                    const currency = (t.currency || "USD").toUpperCase();
                    return (
                      <TableRow key={t._id} className="border-white/10 hover:bg-white/[0.02]">
                        <TableCell>
                          <p className="font-medium text-white">{t.customerName || "Customer"}</p>
                          <p className="text-xs text-white/40">{t.customerEmail || "-"}</p>
                        </TableCell>
                        <TableCell className="text-white/75">{t.serviceName || "-"}</TableCell>
                        <TableCell className="text-white/60">{t.appointmentDate || "-"}</TableCell>
                        <TableCell className="font-medium text-white">
                          {currency} {amount.toFixed(2)}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-white/45" title={sessionId || ""}>
                          {shortSessionId(sessionId)}
                        </TableCell>
                        <TableCell>
                          <Badge className={statusBadgeClass(t.status)}>
                            {t.status || "unknown"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-white/55">{formatDate(txDate)}</TableCell>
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
