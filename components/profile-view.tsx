"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  CalendarDays,
  Clock,
  LogOut,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react"
import { cn } from "cn"

import { authClient, useSession } from "@/lib/auth-client"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button, buttonVariants } from "@/components/ui/button"

function getInitials(name: string) {
  return (
    name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "D"
  )
}

export function ProfileView() {
  const { data: session, isPending } = useSession()
  const router = useRouter()

  React.useEffect(() => {
    if (!isPending && !session) {
      router.replace("/signin")
    }
  }, [isPending, session, router])

  async function handleLogout() {
    await authClient.signOut()
    router.replace("/")
    router.refresh()
  }

  if (isPending) {
    return (
      <div className="space-y-6" aria-label="Loading profile" aria-busy="true">
        <div className="h-40 animate-pulse rounded-3xl border border-white/10 bg-white/[0.03]" />
        <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
          <div className="h-64 animate-pulse rounded-2xl border border-white/10 bg-white/[0.02]" />
          <div className="h-64 animate-pulse rounded-2xl border border-white/10 bg-white/[0.02]" />
        </div>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center">
        <p className="text-sm text-white/60">Redirecting you to sign inâ€¦</p>
      </div>
    )
  }

  const name = session.user.name?.trim() || session.user.email
  const initials = getInitials(name)
  const createdAt = new Date(session.user.createdAt)
  const memberSince = Number.isNaN(createdAt.getTime())
    ? "â€”"
    : createdAt.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      })

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] p-6 sm:p-8">
        <div className="pointer-events-none absolute -top-24 right-0 size-72 rounded-full bg-brand/15 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <Avatar
            size="lg"
            className="size-20 border-2 border-brand/40 shadow-2xl shadow-black/40"
          >
            {session.user.image ? (
              <AvatarImage src={session.user.image} alt={name} />
            ) : null}
            <AvatarFallback className="bg-brand text-2xl font-bold text-white uppercase">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="truncate font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
                {name}
              </h1>
              <span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-1 text-[0.65rem] font-semibold tracking-[0.16em] text-emerald-300 uppercase">
                Active
              </span>
            </div>
            <p className="mt-2 flex items-center gap-2 text-sm text-white/55">
              <Mail className="size-4 text-brand" />
              {session.user.email}
            </p>
            <p className="mt-1 text-xs text-white/35">
              Member since {memberSince}
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-6">
          <div className="flex items-center gap-2">
            <UserRound className="size-4 text-brand" />
            <h2 className="font-heading text-xl font-semibold">
              Profile details
            </h2>
          </div>
          <dl className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <dt className="text-[0.65rem] font-semibold tracking-[0.16em] text-white/35 uppercase">
                Full name
              </dt>
              <dd className="mt-1.5 text-sm text-white/80">{name}</dd>
            </div>
            <div>
              <dt className="text-[0.65rem] font-semibold tracking-[0.16em] text-white/35 uppercase">
                Email
              </dt>
              <dd className="mt-1.5 break-all text-sm text-white/80">
                {session.user.email}
              </dd>
            </div>
            <div>
              <dt className="text-[0.65rem] font-semibold tracking-[0.16em] text-white/35 uppercase">
                Account status
              </dt>
              <dd className="mt-1.5 flex items-center gap-1.5 text-sm text-white/80">
                <ShieldCheck className="size-4 text-emerald-400" />
                Active member
              </dd>
            </div>
            <div>
              <dt className="text-[0.65rem] font-semibold tracking-[0.16em] text-white/35 uppercase">
                Member since
              </dt>
              <dd className="mt-1.5 flex items-center gap-1.5 text-sm text-white/80">
                <Clock className="size-4 text-brand" />
                {memberSince}
              </dd>
            </div>
          </dl>
        </section>

        <aside className="rounded-2xl border border-white/10 bg-white/[0.02] p-6">
          <h2 className="font-heading text-xl font-semibold">Quick actions</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-white/45">
            Book your next visit or manage your account.
          </p>
          <div className="mt-5 flex flex-col gap-2.5">
            <Link
              href="/services"
              className={cn(
                buttonVariants({ size: "lg" }),
                "h-11 w-full rounded-sm bg-brand font-semibold text-white hover:bg-brand-hover"
              )}
            >
              <CalendarDays className="size-4" />
              Book appointment
            </Link>
            <Button
              variant="outline"
              className="h-11 w-full rounded-sm border-white/15 bg-transparent font-semibold text-white hover:bg-white/10 hover:text-white"
              onClick={handleLogout}
            >
              <LogOut className="size-4" />
              Logout
            </Button>
            <Link
              href="/"
              className={cn(
                buttonVariants({ variant: "ghost" }),
                "h-11 w-full rounded-sm font-semibold text-white/55 hover:bg-white/5 hover:text-white"
              )}
            >
              Back to home
            </Link>
          </div>
        </aside>
      </div>
    </div>
  )
}

