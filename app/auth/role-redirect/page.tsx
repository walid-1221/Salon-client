"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { useSession } from "@/lib/auth-client";

export default function RoleRedirectPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const redirected = React.useRef(false);

  React.useEffect(() => {
    if (isPending || redirected.current) return;

    redirected.current = true;
    if (!session) {
      router.replace("/signin");
      return;
    }

    router.replace("/");
    router.refresh();
  }, [isPending, session, router]);

  return (
    <main className="flex min-h-svh items-center justify-center bg-[#0a0a0a] text-white">
      <div className="flex flex-col items-center gap-3 text-white/60">
        <div className="size-8 animate-spin rounded-full border-2 border-white/15 border-t-orange-500" />
        <p className="text-sm">Redirecting to your dashboard...</p>
      </div>
    </main>
  );
}
