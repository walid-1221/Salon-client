"use client"

import * as React from "react"
import Image from "next/image"
import { ArrowUpRight, Clock, Phone } from "lucide-react"
import { cn } from "cn"

import { buttonVariants } from "@/components/ui/button"
import { SiteHeader } from "@/components/site-header"

const thumbnails = [
  { src: "/images/thumb-1.jpg", alt: "Barber styling a client's hair" },
  { src: "/images/thumb-2.jpg", alt: "SalonBook barbershop interior" },
  { src: "/images/thumb-3.jpg", alt: "Barber trimming a client's beard" },
] as const

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M13.5 9H16V6h-2.5C11.57 6 10 7.57 10 9.5V11H8v3h2v7h3v-7h2.1l.4-3H13v-1.5c0-.28.22-.5.5-.5Z" />
    </svg>
  )
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      className={className}
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}

function SocialRail() {
  return (
    <div className="absolute top-1/2 right-5 hidden -translate-y-1/2 flex-col items-center gap-5 xl:flex">
      <a
        href="https://www.facebook.com"
        aria-label="Facebook"
        className="text-white/55 transition-colors hover:text-brand-hover"
      >
        <FacebookIcon className="size-4" />
      </a>
      <a
        href="https://www.instagram.com"
        aria-label="Instagram"
        className="text-white/55 transition-colors hover:text-brand-hover"
      >
        <InstagramIcon className="size-4" />
      </a>
      <span className="mt-1 h-14 w-px bg-white/20" />
    </div>
  )
}

function InfoCard({
  icon: Icon,
  title,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="rounded-sm border border-white/10 bg-black/40 p-5 backdrop-blur-md">
      <div className="flex items-center gap-2.5">
        <Icon className="size-4 text-brand" />
        <h2 className="font-heading text-lg font-semibold text-white">
          {title}
        </h2>
      </div>
      <div className="mt-4 space-y-2">{children}</div>
    </div>
  )
}

function InfoRow({
  label,
  value,
  href,
}: {
  label: string
  value: string
  href?: string
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.78rem]">
      <span className="font-semibold tracking-wide text-white/50">{label}</span>
      {href ? (
        <a
          href={href}
          className="text-white/90 transition-colors hover:text-brand-hover"
        >
          {value}
        </a>
      ) : (
        <span className="text-white/90">{value}</span>
      )}
    </div>
  )
}

export function SalonHero() {
  const [activeThumb, setActiveThumb] = React.useState(0)

  return (
    <section
      id="home"
      className="relative isolate min-h-svh overflow-hidden bg-black text-white"
    >
      <Image
        src="/images/hero-barber.jpg"
        alt="Barber shaping a client's hair at SalonBook"
        fill
        priority
        sizes="100vw"
        className="object-cover object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/55 to-black/20" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/50" />

      <SiteHeader />

      <div className="relative z-10 mx-auto flex min-h-svh w-full max-w-[1440px] flex-col px-5 pt-28 pb-8 sm:px-8 lg:px-10 lg:pt-32">
        <div className="flex flex-1 items-center py-10 lg:py-16">
          <div className="max-w-[46rem]">
            <p className="inline-block border-b-2 border-brand pb-1 text-base font-semibold tracking-wide text-white sm:text-lg">
              Crafted with Perfection
            </p>
            <h1 className="mt-6 text-balance font-heading text-[clamp(2.9rem,6.2vw,5.4rem)] leading-[0.95] font-semibold tracking-tight text-white">
              An Exclusive Salon Experience for the Modern You
            </h1>
            <a
              href="/services"
              className={cn(
                buttonVariants({ size: "lg" }),
                "mt-9 h-12 rounded-sm bg-brand px-6 text-sm font-semibold tracking-wide text-white shadow-lg shadow-black/40 hover:bg-brand-hover"
              )}
            >
              Explore Services
              <ArrowUpRight className="size-4" />
            </a>
          </div>
        </div>

        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex items-end gap-3">
            {thumbnails.map((thumb, index) => (
              <button
                key={thumb.src}
                type="button"
                onClick={() => setActiveThumb(index)}
                aria-label={thumb.alt}
                aria-pressed={activeThumb === index}
                className={cn(
                  "relative h-20 w-20 shrink-0 overflow-hidden border-2 transition sm:h-24 sm:w-24",
                  activeThumb === index
                    ? "border-brand p-1"
                    : "border-transparent opacity-60 hover:border-brand/60 hover:opacity-100"
                )}
              >
                <span className="relative block h-full w-full overflow-hidden">
                  <Image
                    src={thumb.src}
                    alt={thumb.alt}
                    fill
                    sizes="96px"
                    className="object-cover"
                  />
                </span>
              </button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:max-w-[660px]">
            <InfoCard icon={Clock} title="Opening Hours">
              <InfoRow label="MON - FRI" value="9:30 AM - 7:30 PM" />
              <InfoRow label="SAT - SUN" value="7:30 AM - 9:30 PM" />
            </InfoCard>
            <InfoCard icon={Phone} title="Contact For Booking">
              <InfoRow
                label="CALL"
                value="+1 56556 56521"
                href="tel:+15655656521"
              />
              <InfoRow
                label="TEXT"
                value="+1 56445 45454"
                href="tel:+15644545454"
              />
            </InfoCard>
          </div>
        </div>
      </div>

      <span className="absolute top-1/2 left-4 hidden -translate-y-1/2 rotate-180 text-[0.7rem] font-medium tracking-[0.25em] text-white/50 uppercase [writing-mode:vertical-rl] xl:block">
        Limited Offer: 20% Off First Booking
      </span>

      <SocialRail />
    </section>
  )
}
