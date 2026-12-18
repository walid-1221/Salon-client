import type { ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowLeft, Check, Clock, Phone } from "lucide-react"

import { Logo } from "@/components/logo"

const benefits = [
  "Expert barbers and stylists",
  "Premium grooming products",
  "Flexible scheduling, easy booking",
]

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-svh bg-[#0b0a09] text-white lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden lg:block">
        <Image
          src="/images/hero-barber.jpg"
          alt="Barber shaping a client's hair at SalonBook"
          fill
          priority
          sizes="(min-width: 1024px) 55vw, 0px"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-black/30" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/40 to-transparent" />

        <div className="relative flex h-full flex-col justify-between p-10 xl:p-14">
          <Logo />

          <div className="max-w-lg">
            <p className="inline-block border-b-2 border-brand pb-1 text-sm font-semibold tracking-wide text-white">
              Crafted with Perfection
            </p>
            <h2 className="mt-6 text-balance font-heading text-5xl leading-[0.98] font-semibold tracking-tight xl:text-6xl">
              An Exclusive Salon Experience for the Modern You
            </h2>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/55">
              Reserve your chair, track your visits, and unlock member-only
              offers — all in one place.
            </p>
            <ul className="mt-8 space-y-3">
              {benefits.map((benefit) => (
                <li
                  key={benefit}
                  className="flex items-center gap-2.5 text-sm text-white/70"
                >
                  <span className="grid size-5 place-items-center rounded-full border border-brand/30 bg-brand/10">
                    <Check className="size-3 text-brand" />
                  </span>
                  {benefit}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-white/45">
            <span className="flex items-center gap-2">
              <Clock className="size-3.5 text-brand" />
              Mon – Sun · 9:30 AM – 9:30 PM
            </span>
            <a
              href="tel:+15655656521"
              className="flex items-center gap-2 transition-colors hover:text-white"
            >
              <Phone className="size-3.5 text-brand" />
              +1 56556 56521
            </a>
          </div>
        </div>
      </aside>

      <main className="relative flex min-h-svh flex-col overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_5%,rgba(222,91,21,0.14),transparent_55%)]" />

        <div className="relative flex items-center justify-between px-5 pt-5 sm:px-8">
          <div className="lg:hidden">
            <Logo />
          </div>
          <Link
            href="/"
            className="ml-auto inline-flex items-center gap-1.5 text-xs font-medium text-white/45 transition-colors hover:text-white"
          >
            <ArrowLeft className="size-3.5" />
            Back to home
          </Link>
        </div>

        <div className="relative flex flex-1 items-center justify-center px-5 py-10 sm:px-8 lg:py-14">
          <div className="w-full max-w-md">{children}</div>
        </div>

        <p className="relative px-5 pb-5 text-center text-xs text-white/25 sm:px-8">
          © SalonBook. All rights reserved.
        </p>
      </main>
    </div>
  )
}
