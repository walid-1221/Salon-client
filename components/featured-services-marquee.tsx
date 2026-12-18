"use client";

import Image from "next/image";
import Link from "next/link";
import { Clock, Tag } from "lucide-react";
import Marquee from "react-fast-marquee";

import type { Service } from "@/lib/types";
import { formatDuration } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

function serviceName(s: Service) {
  return s.serviceName || "Service";
}

function serviceId(s: Service) {
  return s.id || s._id || "";
}

/**
 * Auto-scrolling marquee of featured service cards (client island).
 * Mirrors the original MarqueeClient design: fixed-width cards,
 * gradient edge fade, pause on hover.
 */
export function FeaturedServicesMarquee({ services }: { services: Service[] }) {
  return (
    <div className="mt-10 w-full overflow-hidden">
      <Marquee
        direction="right"
        gradient={true}
        gradientColor="#0a0a0a"
        gradientWidth={80}
        speed={35}
        pauseOnHover={true}
        className="py-4"
        style={{
          overflow: "hidden",
          scrollbarWidth: "none",
          msOverflowStyle: "none",
        }}
      >
        {services.map((s) => {
          const name = serviceName(s);
          const id = serviceId(s);
          return (
            <Card
              key={id || name}
              className="group mx-3 flex w-[320px] shrink-0 flex-col overflow-hidden rounded-sm border-white/10 bg-white/[0.035] p-0 text-white transition-colors duration-300 hover:border-brand/50 hover:bg-white/[0.05] md:mx-4"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-neutral-900">
                {s.image ? (
                  <Image
                    src={s.image}
                    alt={name}
                    fill
                    sizes="320px"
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
                  ${Number(s.price ?? 0).toFixed(2)}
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
      </Marquee>
    </div>
  );
}
