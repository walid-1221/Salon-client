"use client";

import * as React from "react";

import { DashboardShell } from "@/components/dashboard-shell";
import { ProtectedRoute, useAuthUser } from "@/components/ProtectedRoute";

const ALLOWED_ROLES: ("admin" | "customer")[] = ["customer"];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuthUser();

  return (
    <ProtectedRoute allowedRoles={ALLOWED_ROLES}>
      <DashboardShell
        role="customer"
        user={{ name: user?.name, email: user?.email, image: user?.image }}
      >
        {children}
      </DashboardShell>
    </ProtectedRoute>
  );
}
