import { SalonHero } from "@/components/salon-hero";
import { FeaturedServices, FeaturedServicesSkeleton } from "@/components/featured-services";
import { ServiceCategories } from "@/components/service-categories";
import { Testimonials } from "@/components/Testimonials";
import { WhyChooseUs } from "@/components/why-choose-us";
import type { Service } from "@/lib/types";
import { Suspense } from "react";
import { connection } from "next/server";

const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:3000/api";

type ServicesResponse = {
  ok?: boolean;
  services?: Service[];
};

async function getActiveServices(): Promise<Service[]> {
  // Wait for a real request so this uncached backend fetch is excluded from prerendering.
  await connection();
  try {
    const res = await fetch(`${BACKEND_URL}/services`, { cache: "no-store" });
    if (!res.ok) {
      console.error("Home services fetch failed:", res.status);
      return [];
    }
    const data = (await res.json()) as ServicesResponse;
    const services = Array.isArray(data.services) ? data.services : [];
    return services.filter((s) => s?.status !== "inactive");
  } catch (error) {
    console.error("Failed to fetch services for home page:", error);
    return [];
  }
}

function deriveCategories(services: Service[]): string[] {
  const seen = new Set<string>();
  const categories: string[] = [];
  for (const s of services) {
    const raw = (s.category || "").trim();
    if (!raw) continue;
    const key = raw.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    categories.push(raw);
  }
  return categories;
}

async function FeaturedServicesSection() {
  const services = await getActiveServices();
  const categories = deriveCategories(services);

  return (
    <>
      <FeaturedServices services={services} />
      <ServiceCategories categories={categories} />
    </>
  );
}

export default function Home() {
  return (
    <>
      <SalonHero />
      <Suspense fallback={<FeaturedServicesSkeleton />}>
        <FeaturedServicesSection />
      </Suspense>
      <Suspense fallback={null}>
        <Testimonials />
      </Suspense>
      <WhyChooseUs />
    </>
  );
}
