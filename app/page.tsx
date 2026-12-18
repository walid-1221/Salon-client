
import { SalonHero } from "@/components/salon-hero";
import {
  FeaturedServices,
  FeaturedServicesSkeleton,
} from "@/components/featured-services";
import { ServiceCategories } from "@/components/service-categories";
import { Testimonials } from "@/components/Testimonials";
import { WhyChooseUs } from "@/components/why-choose-us";
import type { Service } from "@/lib/types";
import { Suspense } from "react";
import { connection } from "next/server";

// Backend API URL
const BACKEND_URL =
  process.env.BACKEND_URL ||
  (process.env.NODE_ENV === "production"
    ? "https://salon-client-zeta.vercel.app/api"
    : "http://localhost:3000/api");

type ServicesResponse = {
  ok?: boolean;
  services?: Service[];
};

// Fetch active services
async function getActiveServices(): Promise<Service[]> {
  // Wait for a real request so this uncached fetch is excluded from prerendering.
  await connection();

  const apiUrl = `${BACKEND_URL.replace(/\/$/, "")}/services`;

  try {
    console.log("Fetching home services from:", apiUrl);

    const res = await fetch(apiUrl, {
      cache: "no-store",
    });

    console.log("Home services response status:", res.status);

    if (!res.ok) {
      console.error("Home services fetch failed:", res.status);
      return [];
    }

    const data = (await res.json()) as ServicesResponse;

    const services = Array.isArray(data.services)
      ? data.services
      : [];

    const activeServices = services.filter(
      (service) => service?.status !== "inactive"
    );

    console.log("Total services received:", services.length);
    console.log("Active services:", activeServices.length);

    return activeServices;
  } catch (error) {
    console.error("Failed to fetch services for home page:", error);
    return [];
  }
}

// Extract unique categories
function deriveCategories(services: Service[]): string[] {
  const seen = new Set<string>();
  const categories: string[] = [];

  for (const service of services) {
    const raw = (service.category || "").trim();

    if (!raw) continue;

    const key = raw.toLowerCase();

    if (seen.has(key)) continue;

    seen.add(key);
    categories.push(raw);
  }

  return categories;
}

// Featured services and categories section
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

// Home page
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
