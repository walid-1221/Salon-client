import type { Metadata } from "next"

import { AuthForm } from "@/components/auth-form"

export const metadata: Metadata = {
  title: "Sign In — SalonBook",
  description: "Sign in to manage your SalonBook bookings and appointments.",
}

export default function SignInPage() {
  return (
    <div className="flex flex-col gap-7">
      <header className="space-y-2">
        <p className="text-[0.7rem] font-semibold tracking-[0.22em] text-brand uppercase">
          Member access
        </p>
        <h1 className="font-heading text-4xl font-semibold tracking-tight sm:text-5xl">
          Welcome back
        </h1>
        <p className="text-sm leading-relaxed text-white/45">
          Sign in to view and manage your appointments.
        </p>
      </header>

      <AuthForm mode="signin" />
    </div>
  )
}
