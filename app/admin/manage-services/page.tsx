"use client";

import * as React from "react";
import { Loader2, Plus, Pencil, Trash2, ToggleLeft, ToggleRight } from "lucide-react";

import { api, BASE_URL } from "@/lib/api";
import { formatDuration } from "@/lib/format";
import { toast } from "@/components/ui/toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

type Service = {
  _id: string;
  serviceName?: string;
  category?: string;
  description?: string;
  price?: number;
  duration?: number;
  image?: string;
  status?: "active" | "inactive";
};

const emptyForm = { serviceName: "", category: "", description: "", price: "", duration: "" };

export default function ManageServicesPage() {
  const [services, setServices] = React.useState<Service[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Service | null>(null);
  const [form, setForm] = React.useState(emptyForm);
  const [imageFile, setImageFile] = React.useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<Service | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ ok: boolean; services: Service[] }>("/admin/services");
      setServices(res.services || []);
    } catch (e) {
      toast.add({ type: "error", title: "Failed to load services", description: e instanceof Error ? e.message : "Please try again." });
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => { load(); }, [load]);

  React.useEffect(() => {
    return () => {
      if (previewUrl.startsWith("blob:")) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function resetImageSelection(nextPreview = "") {
    if (previewUrl.startsWith("blob:")) URL.revokeObjectURL(previewUrl);
    setImageFile(null);
    setPreviewUrl(nextPreview);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function openAdd() {
    setEditing(null);
    setForm(emptyForm);
    resetImageSelection("");
    setOpen(true);
  }

  function openEdit(s: Service) {
    setEditing(s);
    setForm({
      serviceName: s.serviceName || "",
      category: s.category || "",
      description: s.description || "",
      price: s.price !== undefined ? String(s.price) : "",
      duration: s.duration ? String(s.duration) : "",
    });
    resetImageSelection(s.image || "");
    setOpen(true);
  }

  function handleImageChange(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.add({ type: "error", title: "Invalid file", description: "Please select an image file." });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.add({ type: "error", title: "Image too large", description: "Maximum image size is 5 MB." });
      return;
    }
    if (previewUrl.startsWith("blob:")) URL.revokeObjectURL(previewUrl);
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const price = Number(form.price);
    const duration = Number(form.duration);
    if (!form.serviceName.trim() || !form.category.trim() || !form.description.trim()) {
      toast.add({ type: "error", title: "Missing fields", description: "Please fill all required fields." });
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      toast.add({ type: "error", title: "Invalid price", description: "Price must be greater than 0." });
      return;
    }
    if (!Number.isFinite(duration) || duration <= 0) {
      toast.add({ type: "error", title: "Invalid duration", description: "Duration must be greater than 0." });
      return;
    }
    if (!editing && !imageFile) {
      toast.add({ type: "error", title: "Image required", description: "Please upload a service image file." });
      return;
    }
    if (imageFile && imageFile.size > 5 * 1024 * 1024) {
      toast.add({ type: "error", title: "Image too large", description: "Maximum image size is 5 MB." });
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("serviceName", form.serviceName.trim());
      fd.append("category", form.category.trim());
      fd.append("description", form.description.trim());
      fd.append("price", String(price));
      fd.append("duration", String(Math.round(duration)));
      fd.append("status", editing?.status === "inactive" ? "inactive" : "active");
      if (imageFile) fd.append("image", imageFile);

      const url = editing ? `${BASE_URL}/admin/services/${editing._id}` : `${BASE_URL}/admin/services`;
      const method = editing ? "PUT" : "POST";
      const res = await apiFetchForm(url, method, fd);

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data as { error?: string })?.error || "Save failed.");

      toast.add({ type: "success", title: editing ? "Service updated" : "Service created" });
      setOpen(false);
      await load();
    } catch (e) {
      toast.add({ type: "error", title: "Save failed", description: e instanceof Error ? e.message : "Please try again." });
    } finally {
      setSaving(false);
    }
  }

  function apiFetchForm(url: string, method: "POST" | "PUT", body: FormData) {
    // Better Auth session cookie is sent with credentials: include.
    return fetch(url, {
      method,
      body,
      credentials: "include",
    });
  }

  async function handleDelete(id: string) {
    setBusyId(id);
    try {
      await api.del(`/admin/services/${id}`);
      toast.add({ type: "success", title: "Service deleted" });
      setDeleteTarget(null);
      await load();
    } catch (e) {
      toast.add({ type: "error", title: "Delete failed", description: e instanceof Error ? e.message : "Please try again." });
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggle(id: string) {
    setBusyId(id);
    try {
      const res = await api.patch<{ ok: boolean; status: string }>(`/admin/services/${id}/status`);
      toast.add({ type: "success", title: `Service ${res.status === "active" ? "activated" : "deactivated"}` });
      await load();
    } catch (e) {
      toast.add({ type: "error", title: "Update failed", description: e instanceof Error ? e.message : "Please try again." });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-orange-400 uppercase">Admin</p>
          <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">Manage Services</h1>
          <p className="mt-2 text-sm text-white/50">Add, edit, or deactivate salon services.</p>
        </div>
        <Button onClick={openAdd} className="bg-orange-500 text-white hover:bg-orange-600">
          <Plus className="size-4" /> Add New Service
        </Button>
      </div>

      <Card className="border-white/10 bg-white/[0.03] text-white">
        <CardHeader>
          <CardTitle className="text-lg">Services</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-12 animate-pulse rounded-lg bg-white/5" />)}</div>
          ) : services.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 px-6 py-12 text-center text-white/50">
              No services yet. Add your first service.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-white/10 hover:bg-transparent">
                    <TableHead className="text-white/50">Service</TableHead>
                    <TableHead className="text-white/50">Category</TableHead>
                    <TableHead className="text-white/50">Price</TableHead>
                    <TableHead className="text-white/50">Duration</TableHead>
                    <TableHead className="text-white/50">Status</TableHead>
                    <TableHead className="text-right text-white/50">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {services.map((s) => {
                    const name = s.serviceName || "Untitled";
                    const status = s.status === "inactive" ? "inactive" : "active";
                    return (
                      <TableRow key={s._id} className="border-white/10 hover:bg-white/[0.02]">
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="size-10 shrink-0 overflow-hidden rounded-lg bg-white/10">
                              {s.image ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={s.image} alt={name} className="size-full object-cover" />
                              ) : null}
                            </div>
                            <span className="font-medium">{name}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-white/70">{s.category || "-"}</TableCell>
                        <TableCell className="text-white/80">${Number(s.price || 0).toFixed(2)}</TableCell>
                        <TableCell className="text-white/70">{formatDuration(s.duration)}</TableCell>
                        <TableCell>
                          <Badge className={status === "active" ? "border border-emerald-500/20 bg-emerald-500/15 text-emerald-300" : "border border-white/15 bg-white/5 text-white/50"}>
                            {status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="icon" className="text-white/60 hover:bg-white/10 hover:text-white" onClick={() => openEdit(s)} title="Edit">
                              <Pencil className="size-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="text-white/60 hover:bg-white/10 hover:text-white" disabled={busyId === s._id} onClick={() => handleToggle(s._id)} title="Toggle status">
                              {status === "active" ? <ToggleRight className="size-4 text-emerald-400" /> : <ToggleLeft className="size-4" />}
                            </Button>
                            <Button variant="ghost" size="icon" className="text-red-300 hover:bg-red-500/10 hover:text-red-200" disabled={busyId === s._id} onClick={() => setDeleteTarget(s)} title="Delete">
                              <Trash2 className="size-4" />
                            </Button>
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

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto border-white/10 bg-[#151515] text-white sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Service" : "Add New Service"}</DialogTitle>
            <DialogDescription className="text-white/45">
              {editing ? "Update the service details. Upload a new image only if you want to replace it." : "Create a new salon service."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-2">
              <Label className="text-white/75">Service name *</Label>
              <Input value={form.serviceName} onChange={(e) => setForm((f) => ({ ...f, serviceName: e.target.value }))} className="border-white/10 bg-white/5 text-white" required />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label className="text-white/75">Category *</Label>
                <Input value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} className="border-white/10 bg-white/5 text-white" placeholder="Hair / Facial / ..." required />
              </div>
              <div className="space-y-2">
                <Label className="text-white/75">Price (USD) *</Label>
                <Input type="number" min="1" step="0.01" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} className="border-white/10 bg-white/5 text-white" required />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-white/75">Duration (minutes) *</Label>
              <Input type="number" min="1" step="1" value={form.duration} onChange={(e) => setForm((f) => ({ ...f, duration: e.target.value }))} className="border-white/10 bg-white/5 text-white" required />
            </div>
            <div className="space-y-2">
              <Label className="text-white/75">Description *</Label>
              <Textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="min-h-24 border-white/10 bg-white/5 text-white" required />
            </div>
            <div className="space-y-2">
              <Label className="text-white/75">Service image * (file upload)</Label>
              <Input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => { handleImageChange(e.target.files?.[0]); }}
                className="border-white/10 bg-white/5 text-white file:mr-3 file:rounded-md file:border-0 file:bg-orange-500 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-white"
                required={!editing}
              />
              <p className="text-xs text-white/40">Upload an image file (max 5 MB). {editing ? "Leave empty to keep the current image." : "Required for new services."}</p>
              {previewUrl ? (
                <div className="mt-2 overflow-hidden rounded-lg border border-white/10">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={previewUrl} alt="Preview" className="h-36 w-full object-cover" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />
                </div>
              ) : null}
            </div>

            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)} className="border-white/15 bg-transparent text-white hover:bg-white/10">Cancel</Button>
              <Button type="submit" disabled={saving} className="bg-orange-500 text-white hover:bg-orange-600">
                {saving ? <Loader2 className="size-4 animate-spin" /> : null}
                {editing ? "Save Changes" : "Create Service"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteTarget !== null} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent className="border-white/10 bg-[#151515] text-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this service?</AlertDialogTitle>
            <AlertDialogDescription className="text-white/50">
              {deleteTarget?.serviceName || "This service"} will be removed. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-white/15 bg-transparent text-white hover:bg-white/10">Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={!deleteTarget || busyId === deleteTarget._id}
              onClick={() => deleteTarget && handleDelete(deleteTarget._id)}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              {busyId ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
