"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";

type Role = "admin" | "customer";

export function ProtectedRoute({
  allowedRoles,
  children,
}: {
  allowedRoles: Role[];
  children: React.ReactNode;
}) {
  const { data: session, isPending } = useSession();
  const router = useRouter();

  const role = ((session?.user as { role?: string } | undefined)?.role || "customer") as Role;
  const isBlocked = (session?.user as { isBlocked?: boolean } | undefined)?.isBlocked === true;

  React.useEffect(() => {
    if (isPending) return;
    if (!session) {
      router.replace("/signin");
      return;
    }
    if (isBlocked) {
      router.replace("/signin?blocked=1");
      return;
    }
    if (!allowedRoles.includes(role)) {
      router.replace("/");
    }
  }, [isPending, session, isBlocked, role, allowedRoles, router]);

  if (isPending) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-white/60">
          <div className="size-8 animate-spin rounded-full border-2 border-white/15 border-t-orange-500" />
          <p className="text-sm">Checking access...</p>
        </div>
      </div>
    );
  }

  if (!session || isBlocked || !allowedRoles.includes(role)) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-white/60">
          <div className="size-8 animate-spin rounded-full border-2 border-white/15 border-t-orange-500" />
          <p className="text-sm">Redirecting...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

export function useAuthUser() {
  const { data: session, isPending, refetch } = useSession();
  const user = session?.user as
    | { id: string; name?: string | null; email?: string | null; image?: string | null; role?: string; isBlocked?: boolean; phone?: string }
    | undefined;
  return { user, session, isPending, refetch };
}
