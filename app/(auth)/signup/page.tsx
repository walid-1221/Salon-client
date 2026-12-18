import type { Metadata } from "next"

import { AuthForm } from "@/components/auth-form"

export const metadata: Metadata = {
  title: "Create Account — SalonBook",
  description:
    "Join SalonBook to book appointments faster and unlock member-only offers.",
}

export default function SignUpPage() {
  return (
    <div className="flex flex-col gap-7">
      <header className="space-y-2">
        <p className="text-[0.7rem] font-semibold tracking-[0.22em] text-brand uppercase">
          Join SalonBook
        </p>
        <h1 className="font-heading text-4xl font-semibold tracking-tight sm:text-5xl">
          Create your account
        </h1>
        <p className="text-sm leading-relaxed text-white/45">
          Book faster, track your visits, and unlock member-only offers.
        </p>
      </header>

      <AuthForm mode="signup" />
    </div>
  )
}
