// SignatureServices Component
// Displays the salon's 4 signature service categories in a responsive image card grid.

import Image from "next/image";
import { Scissors } from "lucide-react";

// Static list of signature services with corresponding image paths and alt texts
const services = [
  {
    title: "Luxury Hair Styling",
    image: "/images/service-hair.jpg",
    alt: "Barber precision-cutting a client's hair with scissors",
  },
  {
    title: "Men's Grooming",
    image: "/images/service-grooming.jpg",
    alt: "Barber using clippers for a men's haircut",
  },
  {
    title: "Skin Care & Facials",
    image: "/images/service-facial.jpg",
    alt: "Esthetician applying a facial treatment",
  },
  {
    title: "Beard & Shaving",
    image: "/images/service-beard.jpg",
    alt: "Barber shaping a client's beard",
  },
] as const;

// Main exported component for the "Our Signature Services" section
export function SignatureServices() {
  return (
    // Section wrapper with smooth scroll margin and accessible label
    <section
      id="services"
      aria-labelledby="signature-services-title"
      className="scroll-mt-24 bg-[#0a0a0a] py-16 text-white sm:py-20 lg:py-24"
    >
      <div className="mx-auto w-full max-w-[1400px] px-5 sm:px-8 lg:px-10">

        {/* Section Header: Title on left, description on right */}
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">

          <div className="flex items-start gap-6 sm:gap-10 lg:gap-16">

            {/* Decorative scissors icon (hidden on mobile) */}
            <Scissors
              className="mt-1 hidden size-14 shrink-0 -rotate-12 text-orange-500/80 sm:block lg:size-16"
              strokeWidth={0.9}
              aria-hidden="true"
            />

            {/* Main Section Heading */}
            <h2
              id="signature-services-title"
              className="font-heading text-5xl leading-[0.95] font-semibold tracking-tight text-white sm:text-6xl lg:text-7xl"
            >
              Our Signature
              <span className="block text-orange-500">
                Services
              </span>
            </h2>

          </div>

          {/* Short descriptive paragraph */}
          <p className="max-w-xl text-sm leading-relaxed text-gray-400 lg:mb-3 lg:text-right lg:text-[0.95rem]">
            At our salon, beauty is an art and precision is our promise. Our
            experts deliver personalized care using premium products and
            advanced techniques.
          </p>

        </div>

        {/* Services Card Grid: 2 columns on mobile, 4 columns on desktop */}
        <div className="mt-12 grid grid-cols-2 gap-3 sm:gap-5 lg:mt-14 lg:grid-cols-4">

          {services.map((service) => (
            // Individual Service Card with hover ring effect
            <article
              key={service.title}
              className="group relative overflow-hidden rounded-[2px] ring-1 ring-white/10 transition-all duration-300 hover:ring-2 hover:ring-orange-500/70"
            >

              {/* Image Container with vertical aspect ratio */}
              <div className="relative aspect-[5/9] overflow-hidden bg-[#151515]">

                <Image
                  src={service.image}
                  alt={service.alt}
                  fill
                  sizes="(min-width: 1024px) 25vw, 50vw"
                  className="object-cover brightness-90 transition duration-700 ease-out group-hover:scale-105 group-hover:brightness-100"
                />

                {/* Dark Gradient Overlay for text readability */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/20 transition-colors duration-300 group-hover:from-black/70" />

                {/* Service Title Overlay at the bottom */}
                <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">

                  {/* Small animated orange accent bar */}
                  <span className="mb-2 block h-0.5 w-8 bg-orange-500 transition-all duration-300 group-hover:w-12" />

                  {/* Service Category Name */}
                  <h3 className="font-heading text-lg leading-tight font-semibold tracking-wide text-white sm:text-xl lg:text-2xl">
                    {service.title}
                  </h3>

                </div>

              </div>

            </article>
          ))}

        </div>

      </div>
    </section>
  );
}