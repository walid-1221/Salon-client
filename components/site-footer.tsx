import Link from "next/link"
import { CalendarDays } from "lucide-react"
import { cn } from "cn"

import { Logo } from "@/components/logo"
import { buttonVariants } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"

const usefulLinks = [
  { label: "Overview", href: "/" },
  { label: "About Us", href: "/about" },
  { label: "Pricing", href: "/pricing" },
  { label: "Browse Services", href: "/services" },
  { label: "Features", href: "/services" },
  { label: "Blogs", href: "/pages" },
] as const

const pageLinks = [
  { label: "Waxing", href: "/services" },
  { label: "Body Treatments", href: "/services" },
  { label: "Bridal Makeup", href: "/services" },
  { label: "Event Makeup", href: "/services" },
  { label: "Makeup Lessons", href: "/services" },
  { label: "Waxing Services", href: "/services" },
] as const

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.9c0-.87.24-1.46 1.49-1.46H16.5V4.74A21 21 0 0 0 14.2 4.6c-2.28 0-3.84 1.39-3.84 3.95v2.95H8v3h2.36V21h3.14Z" />
    </svg>
  )
}

function LinkedinIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M6.94 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM7 8.48H3V21h4V8.48Zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.68-2.91V8.48Z" />
    </svg>
  )
}

function YoutubeIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M23.5 6.2a3 3 0 0 0-2.1-2.12C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.58A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.12C4.5 20.5 12 20.5 12 20.5s7.5 0 9.4-.58a3 3 0 0 0 2.1-2.12A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.2 3.6-6.2 3.6Z" />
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

const socialLinks = [
  { label: "Facebook", href: "https://www.facebook.com", Icon: FacebookIcon },
  { label: "LinkedIn", href: "https://www.linkedin.com", Icon: LinkedinIcon },
  { label: "YouTube", href: "https://www.youtube.com", Icon: YoutubeIcon },
  { label: "Instagram", href: "https://www.instagram.com", Icon: InstagramIcon },
] as const

function FooterColumn({
  title,
  links,
}: {
  title: string
  links: ReadonlyArray<{ label: string; href: string }>
}) {
  return (
    <div>
      <h3 className="font-heading text-xl font-semibold text-white">{title}</h3>
      <ul className="mt-5 space-y-3">
        {links.map((link) => (
          <li key={link.label}>
            <Link
              href={link.href}
              className="group inline-flex items-center gap-2 text-sm text-white/55 transition-colors hover:text-brand"
            >
              <span className="text-white/35 transition-colors group-hover:text-brand">
                –
              </span>
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden bg-[#1b1815] text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -left-28 size-80 rounded-full bg-brand/25 blur-[100px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 -right-24 size-72 rounded-full bg-brand/15 blur-[110px]"
      />

      <div className="relative mx-auto w-full max-w-[1400px] px-5 pt-16 pb-8 sm:px-8 lg:px-10">
        <div className="grid gap-10 lg:grid-cols-[1.5fr_0.8fr_0.8fr_1.1fr] lg:gap-12">
          <div className="max-w-sm">
            <Logo />
            <p className="mt-6 text-sm leading-relaxed text-white/55">
              Our salon is dedicated to delivering exceptional grooming and
              styling services designed for modern men who value confidence and
              personal care.
            </p>
            <Link
              href="/services"
              className={cn(
                buttonVariants({ size: "lg" }),
                "mt-7 h-11 rounded-sm bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover"
              )}
            >
              <CalendarDays className="size-4" />
              Book Appointment
            </Link>
          </div>

          <FooterColumn title="Useful Links" links={usefulLinks} />
          <FooterColumn title="Pages" links={pageLinks} />

          <div>
            <h3 className="font-heading text-xl font-semibold text-white">
              Our Location
            </h3>
            <p className="mt-5 max-w-[15rem] text-sm leading-relaxed text-white/55">
              123 Madison Street, New York, NY 10016, United States
            </p>

            <h3 className="mt-8 font-heading text-xl font-semibold text-white">
              Contact Address
            </h3>
            <div className="mt-5 flex flex-col gap-2 text-sm">
              <a
                href="tel:+15125421356"
                className="text-white/55 transition-colors hover:text-brand"
              >
                +1 51254 21356
              </a>
              <a
                href="mailto:info@example.com"
                className="text-white/55 transition-colors hover:text-brand"
              >
                info@example.com
              </a>
            </div>
          </div>
        </div>

        <Separator className="my-10 bg-white/10" />

        <div className="flex flex-col gap-3 text-sm lg:flex-row lg:items-center lg:justify-between">
          <p className="text-white/55">
            <span className="font-semibold text-white">Opening Hours :</span>{" "}
            MON - FRI 9:30 AM - 7:30 PM{" "}
            <span className="mx-1.5 text-white/25">/</span> SAT - SUN 7:30 AM -
            9:30 PM
          </p>
          <div className="flex items-center gap-3">
            <Link
              href="/privacy"
              className="text-white/55 transition-colors hover:text-brand"
            >
              Privacy Policy
            </Link>
            <span className="size-1 rounded-full bg-brand" />
            <Link
              href="/terms"
              className="text-white/55 transition-colors hover:text-brand"
            >
              Terms & Conditions
            </Link>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-5 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-white/40">
            © 2026 SalonBook. All rights reserved.
          </p>
          <div className="flex items-center gap-2">
            {socialLinks.map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                aria-label={label}
                className="grid size-8 place-items-center rounded-sm border border-white/20 text-white/75 transition-colors hover:border-brand hover:text-brand"
              >
                <Icon className="size-3.5" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}

