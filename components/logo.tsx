import Link from "next/link"
import { Scissors } from "lucide-react"
import { cn } from "cn"

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="SalonBook home"
      className={cn(
        "flex items-center gap-2.5 transition-opacity hover:opacity-90",
        className
      )}
    >
      <span className="relative grid size-9 place-items-center">
        <span className="absolute inset-0 rounded-full bg-brand/20 blur-md" />
        <Scissors
          className="relative size-6 -rotate-12 text-brand"
          strokeWidth={2.2}
          aria-hidden="true"
        />
      </span>
      <span className="font-heading text-lg leading-none font-semibold tracking-tight sm:text-2xl">
        <span className="text-brand">Dream</span>
        <span className="text-white">Salon</span>
      </span>
    </Link>
  )
}
