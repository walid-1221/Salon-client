// ServiceCategories Component
// Displays clickable service category cards with icons that link to filtered services pages.

import Link from "next/link";
import {
  Scissors,
  Palette,
  Sparkles,
  Flower2,
  Brush,
  Hand,
  Bath,
  type LucideIcon,
} from "lucide-react";

// Mapping from lowercase category name to its icon and short hint text
const CATEGORY_META: Record<string, { icon: LucideIcon; hint: string }> = {
  "haircut & styling": { icon: Scissors, hint: "Cuts, trims & styling" },
  "hair coloring": { icon: Palette, hint: "Color, highlights & tone" },
  "hair treatment": { icon: Sparkles, hint: "Repair & nourish" },
  "facial & skincare": { icon: Flower2, hint: "Glow & rejuvenation" },
  makeup: { icon: Brush, hint: "Looks for every occasion" },
  "manicure & pedicure": { icon: Hand, hint: "Nails & hand care" },
  "spa & massage": { icon: Bath, hint: "Relax & unwind" },
};

// Default category list used if no categories are passed from the backend
const FALLBACK_CATEGORIES = [
  "Haircut & Styling",
  "Hair Coloring",
  "Hair Treatment",
  "Facial & Skincare",
  "Makeup",
  "Manicure & Pedicure",
  "Spa & Massage",
];

// Resolves icon and hint metadata for a given category name (case-insensitive)
function metaFor(category: string) {
  const key = category.trim().toLowerCase();
  return (
    CATEGORY_META[key] || {
      icon: Sparkles,
      hint: "Explore services",
    }
  );
}

// Main exported component rendering the category grid
export function ServiceCategories({ categories }: { categories: string[] }) {
  // Use provided categories, otherwise fallback list; cap the list at 8 items
  const list = (categories.length > 0 ? categories : FALLBACK_CATEGORIES).slice(0, 8);

  return (
    // Section wrapper with dark border and background
    <section
      id="service-categories"
      aria-labelledby="service-categories-title"
      className="border-y border-white/10 bg-[#111110] py-16 text-white sm:py-20"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-[0.28em] text-brand uppercase">
            Browse by Type
          </p>
          <h2
            id="service-categories-title"
            className="mt-3 font-heading text-4xl font-semibold tracking-tight text-white sm:text-5xl"
          >
            Explore by <span className="text-brand">Category</span>
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-white/55 sm:text-base">
            Find the right treatment faster. Pick a category and see matching services.
          </p>
        </div>

        {/* Responsive category card grid (2 columns on mobile up to 7 on large screens) */}
        <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
          {list.map((category) => {
            // Get icon and hint text for the current category
            const { icon: Icon, hint } = metaFor(category);
            return (
              // Category Card: navigates to filtered services page
              <Link
                key={category}
                href={`/services?category=${encodeURIComponent(category)}`}
                className="group flex flex-col items-start rounded-xl border border-white/10 bg-white/[0.03] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand/50 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
              >
                {/* Category Icon Badge */}
                <span className="inline-flex size-10 items-center justify-center rounded-lg bg-brand/10 text-brand ring-1 ring-brand/20 transition-colors group-hover:bg-brand group-hover:text-white">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                
                {/* Category Name */}
                <span className="mt-4 font-heading text-base font-semibold leading-tight tracking-wide text-white">
                  {category}
                </span>
                
                {/* Short Hint Text */}
                <span className="mt-1 text-[11px] leading-relaxed text-white/40">{hint}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}