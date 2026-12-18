"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { CalendarDays, Clock, DollarSign, ShieldAlert, Tag, ArrowLeft, CheckCircle2 } from "lucide-react";

import { api } from "@/lib/api";
import type { Service } from "@/lib/types";
import { formatDuration } from "@/lib/format";
import { useSession } from "@/lib/auth-client";
import { SiteHeader } from "@/components/site-header";
import { toast } from "@/components/ui/toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";

const TIME_SLOTS = [
  "09:00 AM",
  "10:00 AM",
  "11:00 AM",
  "12:00 PM",
  "02:00 PM",
  "03:00 PM",
  "04:00 PM",
  "05:00 PM",
] as const;

function todayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function ServiceDetailsClient() {
  const params = useParams<{ id: string | string[] }>();
  const rawId = params?.id;
  const id = Array.isArray(rawId) ? rawId[0] : rawId;
  const router = useRouter();
  const { data: session, isPending: sessionPending } = useSession();

  const [service, setService] = React.useState<Service | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [date, setDate] = React.useState("");
  const [timeSlot, setTimeSlot] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);

  const role = (session?.user as { role?: string } | undefined)?.role || "customer";
  const isBlocked = (session?.user as { isBlocked?: boolean } | undefined)?.isBlocked === true;
  // Backend serialize() returns "id" (not "_id"). Support both + route param fallback.
  const serviceId = String(service?.id || service?._id || id || "").trim();

  React.useEffect(() => {
    if (sessionPending) return;
    if (!session) {
      router.replace(`/signin?callbackUrl=/services/${id || ""}`);
      return;
    }
    if (isBlocked) router.replace("/signin?blocked=1");
  }, [sessionPending, session, isBlocked, router, id]);

  React.useEffect(() => {
    if (!id) return;
    let mounted = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get<{ ok: boolean; service: Service }>(`/services/${encodeURIComponent(id)}`);
        if (!mounted) return;
        if (!res?.service) {
          setService(null);
          setError("Service not found.");
          return;
        }
        setService(res.service);
      } catch (e) {
        if (mounted) {
          setService(null);
          setError(e instanceof Error ? e.message : "Service not found.");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [id]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const selectedServiceId = String(service?.id || service?._id || id || "").trim();
    const appointmentDate = date.trim();
    const selectedTimeSlot = timeSlot.trim();
    const note = message.trim();
    const today = todayStr();

    if (!selectedServiceId) {
      toast.add({ type: "error", title: "Service missing", description: "Service information is missing. Please reload the page." });
      return;
    }
    if (!appointmentDate) {
      toast.add({ type: "error", title: "Date required", description: "Please select an appointment date." });
      return;
    }
    if (appointmentDate < today) {
      toast.add({ type: "error", title: "Invalid date", description: "Please choose today or a future date." });
      return;
    }
    if (!selectedTimeSlot) {
      toast.add({ type: "error", title: "Time slot required", description: "Please select a time slot." });
      return;
    }
    if (!TIME_SLOTS.includes(selectedTimeSlot as (typeof TIME_SLOTS)[number])) {
      toast.add({ type: "error", title: "Invalid time slot", description: "Please select a valid time slot." });
      return;
    }

    setSubmitting(true);
    try {
      // Payload uses serviceId (NOT legacy "service"/name/email). api.post attaches Bearer token.
      const payload = {
        serviceId: selectedServiceId,
        appointmentDate, // YYYY-MM-DD
        timeSlot: selectedTimeSlot,
        message: note,
      };

      await api.post("/appointments", payload);

      toast.add({
        type: "success",
        title: "Appointment request submitted (pending)",
        description: "Your appointment request was sent and is now pending confirmation.",
      });
      setDate("");
      setTimeSlot("");
      setMessage("");
      setSubmitted(true);
      router.refresh();
    } catch (err) {
      const error = err as Error & { status?: number };
      const status = error?.status;
      const title =
        status === 409
          ? "Slot already booked"
          : status === 404
            ? "Service unavailable"
            : status === 400
              ? "Invalid booking details"
              : "Booking failed";
      toast.add({
        type: "error",
        title,
        description: error instanceof Error ? error.message : "Could not submit appointment request.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  if (sessionPending) return <PageLoader label="Checking your account..." />;
  if (!session || isBlocked) return <PageLoader label="Redirecting..." />;

  const name = service?.serviceName || "Service";

  return (
    <main className="min-h-svh bg-[#0a0a0a] text-white">
      <SiteHeader />
      <section className="border-b border-white/10 bg-[radial-gradient(ellipse_at_top,rgba(222,91,21,0.16),transparent_55%),linear-gradient(to_bottom,#111110,#0a0a0a)]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <Link href="/services" className="inline-flex items-center gap-2 text-sm text-white/55 transition hover:text-white">
            <ArrowLeft className="size-4" /> Back to services
          </Link>
          <p className="mt-6 text-xs font-semibold tracking-[0.28em] text-brand uppercase">Service Details</p>
          <h1 className="mt-3 font-heading text-4xl font-semibold tracking-tight sm:text-5xl">
            {loading ? "Loading..." : error ? "Service unavailable" : name}
          </h1>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        {loading ? (
          <DetailsSkeleton />
        ) : error || !service ? (
          <div className="mx-auto max-w-xl rounded-xl border border-white/10 bg-white/[0.03] px-6 py-14 text-center">
            <div className="mx-auto grid size-14 place-items-center rounded-full bg-red-500/10 text-red-300"><ShieldAlert className="size-7" /></div>
            <h2 className="mt-5 font-heading text-2xl font-semibold">Service not found</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/50">{error || "This service may be unavailable or no longer active."}</p>
            <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/services" className="inline-flex h-10 items-center justify-center rounded-md bg-brand px-4 text-sm font-medium text-white hover:bg-brand-hover">Browse services</Link>
              <Link href="/" className="inline-flex h-10 items-center justify-center rounded-md border border-white/15 px-4 text-sm font-medium text-white hover:bg-white/10">Go home</Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
            <div className="space-y-6">
              <div className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]">
                <div className="relative aspect-[16/10] bg-neutral-900">
                  {service.image ? (
                    <Image src={service.image} alt={name} fill sizes="(min-width: 1024px) 60vw, 100vw" className="object-cover" priority />
                  ) : (
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(222,91,21,0.3),transparent_55%),linear-gradient(to_bottom,#1a1a1a,#0f0f0f)]" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                  <div className="absolute bottom-4 left-4 flex flex-wrap gap-2">
                    <Badge className="border-white/15 bg-black/55 text-white/90 backdrop-blur">{service.category || "Service"}</Badge>
                    <Badge className="border-emerald-500/20 bg-emerald-500/20 text-emerald-200">Active</Badge>
                  </div>
                </div>
                <div className="p-6 sm:p-8">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold tracking-[0.2em] text-brand uppercase">{service.category || "Salon Service"}</p>
                      <h2 className="mt-2 font-heading text-3xl font-semibold tracking-tight text-white">{name}</h2>
                    </div>
                    <div className="rounded-lg border border-brand/20 bg-brand/10 px-4 py-3 text-right">
                      <p className="text-[11px] tracking-[0.16em] text-white/45 uppercase">Price</p>
                      <p className="mt-1 text-2xl font-semibold text-brand">${Number(service.price || 0).toFixed(2)}</p>
                    </div>
                  </div>
                  <p className="mt-6 text-base leading-relaxed text-white/65">{service.description || "No description available for this service yet."}</p>
                  <div className="mt-8 grid gap-4 sm:grid-cols-3">
                    <InfoTile icon={Tag} label="Category" value={service.category || "General"} />
                    <InfoTile icon={DollarSign} label="Price" value={`$${Number(service.price || 0).toFixed(2)}`} />
                    <InfoTile icon={Clock} label="Estimated Duration" value={formatDuration(service.duration)} />
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:sticky lg:top-6">
              {role === "admin" ? (
                <Card className="border-white/10 bg-white/[0.03] text-white">
                  <CardHeader>
                    <CardTitle className="font-heading text-2xl">Booking unavailable</CardTitle>
                    <CardDescription className="text-white/50">Admin accounts cannot book appointments.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="rounded-lg border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-100/90">
                      You&apos;re signed in as an admin. Please use the admin dashboard to manage services and appointments.
                    </div>
                    <Link href="/admin/dashboard" className="inline-flex h-10 w-full items-center justify-center rounded-md bg-brand px-4 text-sm font-medium text-white hover:bg-brand-hover">Go to Admin Dashboard</Link>
                  </CardContent>
                </Card>
              ) : (
                <Card className="border-white/10 bg-white/[0.03] text-white">
                  <CardHeader>
                    <p className="text-xs font-semibold tracking-[0.2em] text-brand uppercase">Book this service</p>
                    <CardTitle className="mt-2 font-heading text-2xl">Request an Appointment</CardTitle>
                    <CardDescription className="text-white/50">Choose a date and time slot. Your request will be submitted as <span className="text-yellow-300">pending</span>.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {submitted ? (
                      <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-5">
                        <div className="flex items-start gap-3">
                          <CheckCircle2 className="mt-0.5 size-5 text-emerald-300" />
                          <div>
                            <p className="font-medium text-emerald-100">Request submitted</p>
                            <p className="mt-1 text-sm text-emerald-100/70">Your appointment request is pending confirmation. You can track it from your dashboard.</p>
                          </div>
                        </div>
                        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                          <Link href="/dashboard/appointments" className="inline-flex h-10 items-center justify-center rounded-md bg-brand px-4 text-sm font-medium text-white hover:bg-brand-hover">View My Appointments</Link>
                          <Button variant="outline" className="border-white/15 bg-transparent text-white hover:bg-white/10" onClick={() => setSubmitted(false)}>Book another time</Button>
                        </div>
                      </div>
                    ) : null}

                    <form onSubmit={handleSubmit} className={submitted ? "mt-6 space-y-5" : "space-y-5"}>
                      <div className="rounded-lg border border-white/10 bg-black/20 px-4 py-3">
                        <div className="flex items-center justify-between gap-4 text-sm"><span className="text-white/50">Service</span><span className="font-medium text-white">{name}</span></div>
                        <div className="mt-2 flex items-center justify-between gap-4 text-sm"><span className="text-white/50">Price</span><span className="font-medium text-brand">${Number(service.price || 0).toFixed(2)}</span></div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="appointmentDate" className="text-white/80">Appointment Date <span className="text-brand">*</span></Label>
                        <div className="relative">
                          <CalendarDays className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/35" />
                          <Input id="appointmentDate" type="date" required min={todayStr()} value={date} onChange={(e) => setDate(e.target.value)} className="border-white/10 bg-white/5 pl-9 text-white [color-scheme:dark]" />
                        </div>
                        <p className="text-xs text-white/35">Choose today or a future date.</p>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="timeSlot" className="text-white/80">Time Slot <span className="text-brand">*</span></Label>
                        <div className="relative">
                          <Clock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/35" />
                          <select id="timeSlot" required value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)} className="flex h-9 w-full rounded-md border border-white/10 bg-white/5 px-3 pl-9 text-sm text-white outline-none transition focus:border-brand/60 focus:ring-2 focus:ring-brand/20">
                            <option value="" className="bg-[#151515]">Select a time slot</option>
                            {TIME_SLOTS.map((slot) => (<option key={slot} value={slot} className="bg-[#151515]">{slot}</option>))}
                          </select>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="message" className="text-white/80">Additional Message <span className="text-white/35">(optional)</span></Label>
                        <Textarea id="message" value={message} onChange={(e) => setMessage(e.target.value.slice(0, 300))} placeholder="Any preference or note for the stylist..." className="min-h-24 border-white/10 bg-white/5 text-white placeholder:text-white/30" maxLength={300} />
                        <div className="flex justify-end text-xs text-white/35">{message.length}/300</div>
                      </div>

                      <Button type="submit" disabled={submitting || loading || !serviceId} className="h-11 w-full bg-brand text-base font-semibold text-white hover:bg-brand-hover disabled:opacity-60">
                        {submitting ? "Submitting request..." : "Request Appointment"}
                      </Button>
                      <p className="text-center text-xs leading-relaxed text-white/35">By requesting, you agree to be contacted for confirmation. Payment is available after confirmation.</p>
                    </form>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

function InfoTile({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string; }) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.03] p-4">
      <div className="flex items-center gap-2 text-white/45"><Icon className="size-4 text-brand" /><span className="text-xs tracking-[0.14em] uppercase">{label}</span></div>
      <p className="mt-2 font-medium text-white">{value}</p>
    </div>
  );
}

function DetailsSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]">
        <Skeleton className="aspect-[16/10] w-full bg-white/10" />
        <div className="space-y-4 p-8">
          <Skeleton className="h-4 w-28 bg-white/10" />
          <Skeleton className="h-10 w-2/3 bg-white/10" />
          <Skeleton className="h-4 w-full bg-white/10" />
          <Skeleton className="h-4 w-5/6 bg-white/10" />
          <div className="grid gap-4 pt-4 sm:grid-cols-3"><Skeleton className="h-20 bg-white/10" /><Skeleton className="h-20 bg-white/10" /><Skeleton className="h-20 bg-white/10" /></div>
        </div>
      </div>
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6">
        <Skeleton className="h-4 w-28 bg-white/10" />
        <Skeleton className="mt-4 h-8 w-2/3 bg-white/10" />
        <Skeleton className="mt-6 h-10 w-full bg-white/10" />
        <Skeleton className="mt-4 h-10 w-full bg-white/10" />
        <Skeleton className="mt-4 h-24 w-full bg-white/10" />
        <Skeleton className="mt-6 h-11 w-full bg-white/10" />
      </div>
    </div>
  );
}

function PageLoader({ label }: { label: string }) {
  return (
    <main className="min-h-svh bg-[#0a0a0a] text-white">
      <SiteHeader />
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-white/60">
          <div className="size-8 animate-spin rounded-full border-2 border-white/15 border-t-brand" />
          <p className="text-sm">{label}</p>
        </div>
      </div>
    </main>
  );
}
