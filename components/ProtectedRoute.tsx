"use client";

// ProtectedRoute Component & useAuthUser Hook
// Enforces role-based access control and redirects unauthorized, unauthenticated, or blocked users.

import * as React from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";

// Supported user roles
type Role = "admin" | "customer";

// Wrapper component that guards its children based on the current user's role and block status
export function ProtectedRoute({
  allowedRoles,
  children,
}: {
  allowedRoles: Role[];
  children: React.ReactNode;
}) {
  const { data: session, isPending } = useSession();
  const router = useRouter();

  // Extract user role (defaults to "customer") and block status from session
  const role = ((session?.user as { role?: string } | undefined)?.role || "customer") as Role;
  const isBlocked = (session?.user as { isBlocked?: boolean } | undefined)?.isBlocked === true;

  // Redirect users based on auth state, block status, and allowed roles
  React.useEffect(() => {
    if (isPending) return;
    
    // Redirect to signin if not authenticated
    if (!session) {
      router.replace("/signin");
      return;
    }
    
    // Redirect with blocked flag if user is blocked
    if (isBlocked) {
      router.replace("/signin?blocked=1");
      return;
    }
    
    // Redirect to home if user role is not permitted
    if (!allowedRoles.includes(role)) {
      router.replace("/");
    }
  }, [isPending, session, isBlocked, role, allowedRoles, router]);

  // Show loading spinner while session is being checked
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

  // Show redirecting spinner while redirecting unauthorized/blocked users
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

  // Render children only when access is granted
  return <>{children}</>;
}

// Custom hook to expose the current authenticated user, session, pending state, and refetch method
export function useAuthUser() {
  const { data: session, isPending, refetch } = useSession();
  // Typed user object extracted from the session
  const user = session?.user as
    | { id: string; name?: string | null; email?: string | null; image?: string | null; role?: string; isBlocked?: boolean; phone?: string }
    | undefined;
  return { user, session, isPending, refetch };
}