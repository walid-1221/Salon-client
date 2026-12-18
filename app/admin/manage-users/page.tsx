"use client";

import * as React from "react";
import { Ban, CheckCircle2, Loader2 } from "lucide-react";

import { api } from "@/lib/api";
import { toast } from "@/components/ui/toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type User = {
  _id: string;
  name?: string;
  email?: string;
  role?: string;
  isBlocked?: boolean;
  createdAt?: string;
  phone?: string;
};

export default function ManageUsersPage() {
  const [users, setUsers] = React.useState<User[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ ok: boolean; users: User[] }>("/admin/users");
      setUsers(res.users || []);
    } catch (e) {
      toast.add({ type: "error", title: "Failed to load users", description: e instanceof Error ? e.message : "Please try again." });
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const res = await api.get<{ ok: boolean; users: User[] }>("/admin/users");
        if (!ignore) setUsers(res.users || []);
      } catch (e) {
        if (!ignore) {
          toast.add({ type: "error", title: "Failed to load users", description: e instanceof Error ? e.message : "Please try again." });
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, []);

  async function toggleBlock(id: string, blocked: boolean) {
    setBusyId(id);
    try {
      const res = await api.patch<{ ok: boolean; isBlocked: boolean }>(
        `/admin/users/${id}/${blocked ? "unblock" : "block"}`
      );
      toast.add({ type: "success", title: res.isBlocked ? "User blocked" : "User unblocked" });
      await load();
    } catch (e) {
      toast.add({ type: "error", title: "Action failed", description: e instanceof Error ? e.message : "Please try again." });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-orange-400 uppercase">Admin</p>
        <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">Manage Users</h1>
        <p className="mt-2 text-sm text-white/50">View customers and block/unblock access.</p>
      </div>

      <Card className="border-white/10 bg-white/[0.03] text-white">
        <CardHeader>
          <CardTitle className="text-lg">Customers</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-12 animate-pulse rounded-lg bg-white/5" />)}</div>
          ) : users.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 px-6 py-12 text-center text-white/50">No users found.</div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-white/10 hover:bg-transparent">
                    <TableHead className="text-white/50">Name</TableHead>
                    <TableHead className="text-white/50">Email</TableHead>
                    <TableHead className="text-white/50">Role</TableHead>
                    <TableHead className="text-white/50">Status</TableHead>
                    <TableHead className="text-right text-white/50">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((u) => {
                    const blocked = u.isBlocked === true;
                    return (
                      <TableRow key={u._id} className="border-white/10 hover:bg-white/[0.02]">
                        <TableCell className="font-medium text-white">{u.name || "Unnamed"}</TableCell>
                        <TableCell className="text-white/70">{u.email}</TableCell>
                        <TableCell>
                          <Badge className="border border-white/15 bg-white/5 text-white/70 capitalize">{u.role || "customer"}</Badge>
                        </TableCell>
                        <TableCell>
                          {blocked ? (
                            <Badge className="border border-red-500/20 bg-red-500/15 text-red-300">Blocked</Badge>
                          ) : (
                            <Badge className="border border-emerald-500/20 bg-emerald-500/15 text-emerald-300">Active</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {u.role === "admin" ? (
                            <span className="text-xs text-white/35">Protected (admin)</span>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busyId === u._id}
                              onClick={() => toggleBlock(u._id, blocked)}
                              className={blocked ? "border-emerald-500/30 bg-transparent text-emerald-300 hover:bg-emerald-500/10" : "border-red-500/30 bg-transparent text-red-300 hover:bg-red-500/10"}
                            >
                              {busyId === u._id ? <Loader2 className="size-4 animate-spin" /> : blocked ? <CheckCircle2 className="size-4" /> : <Ban className="size-4" />}
                              {blocked ? "Unblock" : "Block"}
                            </Button>
                          )}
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
