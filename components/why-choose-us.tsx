// WhyChooseUs Component
// Displays the key reasons/features for choosing SalonBook in a 4-column grid.

import { Award, Sparkles, ShieldCheck, CalendarCheck, type LucideIcon } from "lucide-react";

// Type definition for a single feature item
type Feature = {
  title: string;
  description: string;
  icon: LucideIcon;
};

// Static list of features with associated icons
const FEATURES: Feature[] = [
  {
    title: "Expert Stylists",
    description:
      "Skilled professionals who listen, advise, and craft looks that fit you perfectly.",
    icon: Award,
  },
  {
    title: "Premium Products",
    description:
      "We use trusted, salon-grade products that care for your hair and skin.",
    icon: Sparkles,
  },
  {
    title: "Hygienic Environment",
    description:
      "Clean tools, sanitized stations, and a safe, comfortable space every visit.",
    icon: ShieldCheck,
  },
  {
    title: "Easy Online Booking",
    description:
      "Pick a service, choose a time, and book in minutes — no phone tag needed.",
    icon: CalendarCheck,
  },
];

// Main exported component
export function WhyChooseUs() {
  return (
    // Section wrapper with dark background and accessible label
    <section
      id="why-choose-us"
      aria-labelledby="why-choose-us-title"
      className="bg-[#0a0a0a] py-16 text-white sm:py-20 lg:py-24"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold tracking-[0.28em] text-brand uppercase">
            The SalonBook Promise
          </p>
          <h2
            id="why-choose-us-title"
            className="mt-3 font-heading text-4xl font-semibold tracking-tight text-white sm:text-5xl"
          >
            Why Choose <span className="text-brand">Us</span>
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-white/55 sm:text-base">
            More than a salon visit — a calm, premium experience built around you.
          </p>
        </div>

        {/* Features Grid */}
        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              // Individual Feature Card
              <div
                key={feature.title}
                className="group rounded-xl border border-white/10 bg-white/[0.03] p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand/50 hover:bg-white/[0.05]"
              >
                {/* Feature Icon */}
                <span className="inline-flex size-12 items-center justify-center rounded-xl bg-brand/10 text-brand ring-1 ring-brand/20 transition-colors group-hover:bg-brand group-hover:text-white">
                  <Icon className="size-6" aria-hidden="true" />
                </span>
                
                {/* Feature Title */}
                <h3 className="mt-5 font-heading text-xl font-semibold tracking-wide text-white">
                  {feature.title}
                </h3>
                
                {/* Feature Description */}
                <p className="mt-2 text-sm leading-relaxed text-white/50">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}