"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Clock, Search, SlidersHorizontal, Tag } from "lucide-react";

import { api } from "@/lib/api";
import type { Service } from "@/lib/types";
import { formatDuration } from "@/lib/format";
import { SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

export default function ServicesClient() {
  const searchParams = useSearchParams();
  const categoryParam = (searchParams.get("category") || "").trim();
  const [services, setServices] = React.useState<Service[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [category, setCategory] = React.useState("all");
  const [sort, setSort] = React.useState("default");

  React.useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await api.get<{ ok: boolean; services: Service[] }>("/services");
        if (mounted) setServices(res.services || []);
      } catch (e) {
        if (mounted) setError(e instanceof Error ? e.message : "Failed to load services.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const categories = React.useMemo(() => {
    const set = new Set<string>();
    services.forEach((s) => {
      if (s.category) set.add(s.category);
    });
    const list = Array.from(set).sort((a, b) => a.localeCompare(b));
    // Keep URL-driven category selectable even if it's not present in loaded services.
    if (categoryParam && !list.some((c) => c.toLowerCase() === categoryParam.toLowerCase())) {
      list.unshift(categoryParam);
    }
    return ["all", ...list];
  }, [services, categoryParam]);

  React.useEffect(() => {
    if (!categoryParam) {
      setCategory("all");
      return;
    }
    const match = categories.find((c) => c.toLowerCase() === categoryParam.toLowerCase());
    setCategory(match || categoryParam);
  }, [categoryParam, categories]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = services.filter((s) => {
      const name = (s.serviceName || "").toLowerCase();
      const cat = (s.category || "").toLowerCase();
      const matchesSearch = !q || name.includes(q) || cat.includes(q);
      const matchesCategory =
        category === "all" || (s.category || "").toLowerCase() === category.toLowerCase();
      return matchesSearch && matchesCategory;
    });
    if (sort === "price-asc") list = [...list].sort((a, b) => (a.price || 0) - (b.price || 0));
    if (sort === "price-desc") list = [...list].sort((a, b) => (b.price || 0) - (a.price || 0));
    return list;
  }, [services, search, category, sort]);

  return (
    <main className="min-h-svh bg-[#0a0a0a] text-white">
      <SiteHeader />

      <section className="border-b border-white/10 bg-[radial-gradient(ellipse_at_top,rgba(222,91,21,0.18),transparent_55%),linear-gradient(to_bottom,#111110,#0a0a0a)]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-18 lg:px-8">
          <p className="text-xs font-semibold tracking-[0.28em] text-brand uppercase">Our Services</p>
          <h1 className="mt-3 font-heading text-4xl font-semibold tracking-tight sm:text-5xl">
            Find Your Perfect Service
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/55 sm:text-base">
            Browse our salon services, compare prices, and book the appointment that fits your style.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        {/* Filters */}
        <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/35" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by service or category..."
              className="border-white/10 bg-white/5 pl-9 text-white placeholder:text-white/30"
              aria-label="Search services"
            />
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <label className="flex items-center gap-2 text-sm text-white/55">
              <SlidersHorizontal className="size-4 text-brand" />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-9 rounded-md border border-white/10 bg-[#151515] px-3 text-sm text-white outline-none focus:border-brand/60"
                aria-label="Filter by category"
              >
                {categories.map((c) => (
                  <option key={c} value={c} className="bg-[#151515]">
                    {c === "all" ? "All categories" : c}
                  </option>
                ))}
              </select>
            </label>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="h-9 rounded-md border border-white/10 bg-[#151515] px-3 text-sm text-white outline-none focus:border-brand/60"
              aria-label="Sort by price"
            >
              <option value="default" className="bg-[#151515]">Sort: Featured</option>
              <option value="price-asc" className="bg-[#151515]">Price: Low to High</option>
              <option value="price-desc" className="bg-[#151515]">Price: High to Low</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="overflow-hidden rounded-sm border border-white/10 bg-white/[0.03]">
                <Skeleton className="aspect-[4/3] w-full bg-white/10" />
                <div className="space-y-3 p-5">
                  <Skeleton className="h-5 w-3/4 bg-white/10" />
                  <Skeleton className="h-4 w-full bg-white/10" />
                  <Skeleton className="h-4 w-2/3 bg-white/10" />
                  <Skeleton className="h-9 w-full bg-white/10" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="mt-10 rounded-xl border border-red-500/20 bg-red-500/10 px-6 py-10 text-center">
            <p className="font-medium text-red-200">Could not load services</p>
            <p className="mt-2 text-sm text-red-200/70">{error}</p>
            <Button
              onClick={() => window.location.reload()}
              className="mt-4 bg-brand text-white hover:bg-brand-hover"
            >
              Try again
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-10 rounded-xl border border-dashed border-white/15 bg-white/[0.02] px-6 py-14 text-center">
            <p className="font-heading text-2xl font-semibold">No services found</p>
            <p className="mt-2 text-sm text-white/45">
              {services.length === 0
                ? "Services will appear here once they are added."
                : "Try a different search or category filter."}
            </p>
            {services.length > 0 && (
              <Button
                variant="outline"
                className="mt-4 border-white/15 bg-transparent text-white hover:bg-white/10"
                onClick={() => { setSearch(""); setCategory("all"); setSort("default"); }}
              >
                Clear filters
              </Button>
            )}
          </div>
        ) : (
          <>
            <p className="mt-8 text-[0.68rem] font-semibold tracking-[0.2em] text-white/35 uppercase">
              {filtered.length} {filtered.length === 1 ? "service" : "services"} available
            </p>
            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filtered.map((s) => {
                const name = s.serviceName || "Service";
                return (
                  <Card
                    key={s._id}
                    className="group flex flex-col overflow-hidden rounded-sm border-white/10 bg-white/[0.035] p-0 text-white transition-colors duration-300 hover:border-brand/50 hover:bg-white/[0.05]"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden bg-neutral-900">
                      {s.image ? (
                        <Image
                          src={s.image}
                          alt={name}
                          fill
                          sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                          className="object-cover brightness-90 transition duration-700 ease-out group-hover:scale-105 group-hover:brightness-100"
                        />
                      ) : (
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(222,91,21,0.28),transparent_55%)]" />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/5 to-transparent" />
                      <Badge className="absolute top-3 left-3 border-white/15 bg-black/55 text-[0.62rem] tracking-[0.14em] text-white/85 uppercase backdrop-blur">
                        {s.category || "Service"}
                      </Badge>
                      <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-brand px-3 py-1.5 text-xs font-semibold text-white shadow-lg shadow-black/30">
                        <Tag className="size-3.5" aria-hidden="true" />
                        {s.price != null ? `$${Number(s.price).toFixed(2)}` : "Price on request"}
                      </span>
                    </div>

                    <CardContent className="flex flex-1 flex-col gap-3 p-5">
                      <div>
                        <span className="mb-2 block h-0.5 w-8 bg-brand transition-all duration-300 group-hover:w-12" />
                        <h2 className="font-heading text-xl leading-tight font-semibold tracking-wide text-white">
                          {name}
                        </h2>
                      </div>
                      <p className="line-clamp-2 text-sm leading-relaxed text-white/50">
                        {s.description || "Service details available on the next page."}
                      </p>
                      <div className="mt-auto flex items-center justify-between gap-3 border-t border-white/10 pt-4">
                        <span className="inline-flex items-center gap-2 text-xs text-white/45">
                          <Clock className="size-3.5 text-brand" />
                          {formatDuration(s.duration)}
                        </span>
                        <Link href={`/services/${s.id || s._id}`} className="inline-flex h-8 items-center justify-center rounded-md bg-brand px-3 text-sm font-medium text-white transition-colors hover:bg-brand-hover">View Details</Link>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </>
        )}
      </section>
    </main>
  );
}
