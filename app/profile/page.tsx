import type { Metadata } from "next"

import { ProfileView } from "@/components/profile-view"
import { SiteHeader } from "@/components/site-header"

export const metadata: Metadata = {
  title: "Your Profile — SalonBook",
  description: "View and manage your SalonBook account details.",
}

export default function ProfilePage() {
  return (
    <main className="relative min-h-svh overflow-hidden bg-[#0b0a09] text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_0%,rgba(222,91,21,0.16),transparent_45%)]" />
      <SiteHeader />
      <div className="relative mx-auto w-full max-w-5xl px-5 pt-28 pb-16 sm:px-8 lg:pt-32">
        <ProfileView />
      </div>
    </main>
  )
}
