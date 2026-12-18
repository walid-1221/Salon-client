"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";

export default function AdminRedirectPage() {
  const { data: session, isPending } = useSession();
  const router = useRouter();

  React.useEffect(() => {
    if (isPending) return;
    if (!session) { router.replace("/signin"); return; }
    const role = (session.user as { role?: string }).role;
    router.replace(role === "admin" ? "/admin/dashboard" : "/dashboard");
  }, [isPending, session, router]);

  return (
    <div className="flex min-h-svh items-center justify-center bg-[#0a0a0a] text-white">
      <div className="size-8 animate-spin rounded-full border-2 border-white/15 border-t-orange-500" />
    </div>
  );
}
