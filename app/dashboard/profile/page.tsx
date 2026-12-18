"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save, Upload } from "lucide-react";

import { api, BASE_URL } from "@/lib/api";
import { useAuthUser } from "@/components/ProtectedRoute";
import { toast } from "@/components/ui/toast";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Profile = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  phone?: string | null;
  role?: string;
};

export default function CustomerProfilePage() {
  const { user, refetch } = useAuthUser();
  const router = useRouter();
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [form, setForm] = React.useState({ name: "", phone: "", image: "" });

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ ok: boolean; user: Profile }>("/users/me");
      setForm({
        name: res.user.name || "",
        phone: res.user.phone || "",
        image: res.user.image || "",
      });
    } catch (e) {
      toast.add({ type: "error", title: "Failed to load profile", description: e instanceof Error ? e.message : "Please try again." });
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  async function handleImageUpload(file: File) {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await fetch(`${BASE_URL}/uploads/image`, {
        method: "POST",
        body: fd,
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Upload failed.");
      setForm((f) => ({ ...f, image: data.url }));
      toast.add({ type: "success", title: "Image uploaded" });
    } catch (e) {
      toast.add({ type: "error", title: "Image upload failed", description: e instanceof Error ? e.message : "Please try again." });
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put("/users/profile", {
        name: form.name.trim(),
        phone: form.phone.trim(),
        image: form.image.trim(),
      });
      toast.add({ type: "success", title: "Profile updated" });
      await refetch();
      router.refresh();
    } catch (e) {
      toast.add({ type: "error", title: "Update failed", description: e instanceof Error ? e.message : "Please try again." });
    } finally {
      setSaving(false);
    }
  }

  const displayName = form.name || user?.name || "User";
  const fallback = displayName.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "U";

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-orange-400 uppercase">Customer Dashboard</p>
        <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">My Profile</h1>
        <p className="mt-2 text-sm text-white/50">Manage your personal information.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card className="border-white/10 bg-white/[0.03] text-white">
          <CardContent className="flex flex-col items-center gap-4 pt-6">
            <Avatar className="size-24 border-2 border-orange-500/30">
              {form.image ? <AvatarImage src={form.image} alt={displayName} /> : null}
              <AvatarFallback className="bg-orange-500/20 text-2xl text-orange-300">{fallback}</AvatarFallback>
            </Avatar>
            <div className="text-center">
              <p className="text-lg font-semibold">{displayName}</p>
              <p className="text-sm text-white/45">{user?.email}</p>
              <p className="mt-2 inline-flex rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] uppercase tracking-wider text-white/55">
                {(user?.role as string) || "customer"}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-white/10 bg-white/[0.03] text-white">
          <CardHeader>
            <CardTitle>Profile Information</CardTitle>
            <CardDescription className="text-white/45">Update your name, phone, and photo. Role cannot be changed.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-10 animate-pulse rounded-lg bg-white/5" />
                ))}
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-white/75">Full name</Label>
                  <Input
                    id="name"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    className="border-white/10 bg-white/5 text-white placeholder:text-white/30"
                    placeholder="Your name"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email" className="text-white/75">Email</Label>
                  <Input
                    id="email"
                    value={user?.email || ""}
                    disabled
                    className="border-white/10 bg-white/5 text-white/50"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone" className="text-white/75">Phone</Label>
                  <Input
                    id="phone"
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    className="border-white/10 bg-white/5 text-white placeholder:text-white/30"
                    placeholder="+1 555 000 0000"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-white/75">Profile image</Label>
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <Input
                      value={form.image}
                      onChange={(e) => setForm((f) => ({ ...f, image: e.target.value }))}
                      className="border-white/10 bg-white/5 text-white placeholder:text-white/30"
                      placeholder="https://... or upload a file"
                    />
                    <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-md border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-white hover:bg-white/10">
                      {uploading ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
                      {uploading ? "Uploading..." : "Upload"}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploading}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleImageUpload(file);
                          e.currentTarget.value = "";
                        }}
                      />
                    </label>
                  </div>
                  <p className="text-xs text-white/35">You can paste an image URL or upload (ImgBB via server).</p>
                </div>

                <div className="flex justify-end">
                  <Button type="submit" disabled={saving || uploading} className="bg-orange-500 text-white hover:bg-orange-600">
                    {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                    Save Changes
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
