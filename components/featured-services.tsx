import Image from "next/image";
import Link from "next/link";
import { Clock, Tag, ArrowRight } from "lucide-react";

import type { Service } from "@/lib/types";
import { formatDuration } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function serviceName(s: Service) {
  return s.serviceName || "Service";
}

function serviceId(s: Service) {
  return s.id || s._id || "";
}

export function FeaturedServices({ services }: { services: Service[] }) {
  const featured = services.slice(0, 6);

  return (
    <section
      id="featured-services"
      aria-labelledby="featured-services-title"
      className="bg-[#0a0a0a] py-16 text-white sm:py-20 lg:py-24"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-[0.28em] text-brand uppercase">
              Handpicked For You
            </p>
            <h2
              id="featured-services-title"
              className="mt-3 font-heading text-4xl font-semibold tracking-tight text-white sm:text-5xl"
            >
              Featured Salon <span className="text-brand">Services</span>
            </h2>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/55 sm:text-base">
              Discover our most loved treatments, crafted by expert stylists with premium products.
            </p>
          </div>
          <Link href="/services" className="inline-flex">
            <Button
              variant="outline"
              className="border-white/15 bg-transparent text-white hover:bg-white/10 hover:text-white"
            >
              View All Services
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </Link>
        </div>

        {featured.length === 0 ? (
          <div className="mt-10 rounded-xl border border-dashed border-white/15 bg-white/[0.02] px-6 py-14 text-center">
            <p className="font-heading text-2xl font-semibold">No services available yet</p>
            <p className="mt-2 text-sm text-white/45">
              Check back soon — our featured services will appear here.
            </p>
            <Link href="/services" className="mt-5 inline-flex">
              <Button className="bg-brand text-white hover:bg-brand-hover">Browse Services</Button>
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((s) => {
              const name = serviceName(s);
              const id = serviceId(s);
              return (
                <Card
                  key={id || name}
                  className="group flex flex-col overflow-hidden rounded-sm border-white/10 bg-white/[0.035] p-0 text-white transition-colors duration-300 hover:border-brand/50 hover:bg-white/[0.05]"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-neutral-900">
                    {s.image ? (
                      <Image
                        src={s.image}
                        alt={name}
                        fill
                        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                        className="object-cover brightness-90 transition duration-700 ease-out group-hover:scale-105 group-hover:brightness-100"
                      />
                    ) : (
                      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(222,91,21,0.35),transparent_55%),linear-gradient(to_bottom,#1a1a1a,#0f0f0f)]" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/5 to-transparent" />
                    <Badge className="absolute top-3 left-3 border-white/15 bg-black/55 text-[0.62rem] tracking-[0.14em] text-white/85 uppercase backdrop-blur">
                      {s.category || "Service"}
                    </Badge>
                    <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-brand px-3 py-1.5 text-xs font-semibold text-white shadow-lg shadow-black/30">
                      <Tag className="size-3.5" aria-hidden="true" />
                      
                    </span>
                  </div>

                  <CardContent className="flex flex-1 flex-col gap-3 p-5">
                    <div>
                      <span className="mb-2 block h-0.5 w-8 bg-brand transition-all duration-300 group-hover:w-12" />
                      <h3 className="font-heading text-xl leading-tight font-semibold tracking-wide text-white">
                        {name}
                      </h3>
                    </div>
                    <p className="line-clamp-2 text-sm leading-relaxed text-white/50">
                      {s.description || "Professional salon service tailored to your style."}
                    </p>
                    <div className="mt-auto flex items-center justify-between gap-3 border-t border-white/10 pt-4">
                      <span className="inline-flex items-center gap-2 text-xs text-white/45">
                        <Clock className="size-3.5 text-brand" />
                        {formatDuration(s.duration)}
                      </span>
                      <Link
                        href={`/services/${encodeURIComponent(id)}`}
                        className="inline-flex h-8 items-center justify-center rounded-md bg-brand px-3 text-sm font-medium text-white transition-colors hover:bg-brand-hover"
                      >
                        View Details
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export function FeaturedServicesSkeleton() {
  return (
    <section className="bg-[#0a0a0a] py-16 text-white sm:py-20 lg:py-24" aria-label="Loading featured services">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <Skeleton className="h-3 w-36 bg-white/10" />
          <Skeleton className="mt-4 h-10 w-72 max-w-full bg-white/10" />
          <Skeleton className="mt-4 h-4 w-full max-w-xl bg-white/10" />
        </div>
        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="overflow-hidden rounded-sm border border-white/10 bg-white/[0.03]">
              <Skeleton className="aspect-[4/3] w-full bg-white/10" />
              <div className="space-y-3 p-5">
                <Skeleton className="h-5 w-3/4 bg-white/10" />
                <Skeleton className="h-4 w-full bg-white/10" />
                <Skeleton className="h-4 w-2/3 bg-white/10" />
                <div className="flex items-center justify-between pt-2">
                  <Skeleton className="h-4 w-24 bg-white/10" />
                  <Skeleton className="h-8 w-24 bg-white/10" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
