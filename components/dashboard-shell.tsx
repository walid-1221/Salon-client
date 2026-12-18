"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarDays,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Scissors,
  Shield,
  UserRound,
  Users,
} from "lucide-react";

import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

export type DashboardRole = "admin" | "customer";

type NavItem = { href: string; label: string; icon: React.ComponentType<{ className?: string }> };

const customerNav: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/appointments", label: "My Appointments", icon: CalendarDays },
  { href: "/dashboard/profile", label: "My Profile", icon: UserRound },
];

const adminNav: NavItem[] = [
  { href: "/admin/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/manage-services", label: "Manage Services", icon: Scissors },
  { href: "/admin/manage-appointments", label: "Manage Appointments", icon: CalendarDays },
  { href: "/admin/manage-users", label: "Manage Users", icon: Users },
  { href: "/admin/transactions", label: "Transactions", icon: CreditCard },
  { href: "/admin/profile", label: "My Profile", icon: UserRound },
];

function initials(name?: string | null) {
  if (!name) return "U";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "U";
}

export function DashboardShell({
  role,
  user,
  children,
}: {
  role: DashboardRole;
  user: { name?: string | null; email?: string | null; image?: string | null };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = React.useState(false);

  const nav = role === "admin" ? adminNav : customerNav;
  const homeHref = role === "admin" ? "/admin/dashboard" : "/dashboard";

  async function handleLogout() {
    await authClient.signOut();
    router.push("/signin");
    router.refresh();
  }

  const NavLinks = ({ onNavigate }: { onNavigate?: () => void }) => (
    <nav className="flex flex-col gap-1">
      {nav.map((item) => {
        const active =
          item.href === homeHref ? pathname === item.href : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-orange-500/15 text-orange-400"
                : "text-white/60 hover:bg-white/5 hover:text-white"
            )}
          >
            <Icon className="size-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-svh bg-[#0a0a0a] text-white">
      <div className="mx-auto flex w-full max-w-[1600px]">
        <aside className="sticky top-0 hidden h-svh w-64 shrink-0 border-r border-white/10 bg-[#0f0f0f] lg:flex lg:flex-col">
          <div className="flex h-16 items-center gap-2 border-b border-white/10 px-5">
            <div className="grid size-8 place-items-center rounded-lg bg-orange-500/15 text-orange-400">
              <Scissors className="size-4" />
            </div>
            <div>
              <p className="font-heading text-lg font-semibold leading-none">SalonBook</p>
              <p className="mt-0.5 text-[10px] uppercase tracking-[0.18em] text-white/35">
                {role} panel
              </p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-4">
            <NavLinks />
          </div>

          <div className="border-t border-white/10 p-3">
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-white/60 transition-colors hover:bg-white/5 hover:text-white"
            >
              <LogOut className="size-4" />
              Logout
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-white/10 bg-[#0a0a0a]/90 px-4 backdrop-blur sm:px-6">
            <div className="flex items-center gap-3">
              <Sheet open={open} onOpenChange={setOpen}>
                <SheetTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
                      aria-label="Open menu"
                    />
                  }
                >
                  <Menu className="size-5" />
                </SheetTrigger>
                <SheetContent side="left" className="w-72 border-white/10 bg-[#0f0f0f] p-0 text-white">
                  <SheetHeader className="border-b border-white/10 px-5 py-4">
                    <SheetTitle className="flex items-center gap-2 text-white">
                      <Scissors className="size-4 text-orange-400" />
                      SalonBook
                    </SheetTitle>
                  </SheetHeader>
                  <div className="px-3 py-4">
                    <NavLinks onNavigate={() => setOpen(false)} />
                    <div className="mt-4 border-t border-white/10 pt-4">
                      <button
                        onClick={handleLogout}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-white/60 hover:bg-white/5 hover:text-white"
                      >
                        <LogOut className="size-4" />
                        Logout
                      </button>
                    </div>
                  </div>
                </SheetContent>
              </Sheet>

              <div className="hidden sm:block">
                <p className="text-sm text-white/40">Welcome back,</p>
                <p className="text-sm font-medium text-white">{user.name || "User"}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href="/"
                className="hidden rounded-lg px-3 py-2 text-sm text-white/55 hover:bg-white/5 hover:text-white sm:inline-flex"
              >
                Home
              </Link>

              <DropdownMenu>
                <DropdownMenuTrigger className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 p-1 pr-3 outline-none transition hover:bg-white/10">
                  <Avatar className="size-8">
                    {user.image ? <AvatarImage src={user.image} alt={user.name || "User"} /> : null}
                    <AvatarFallback className="bg-orange-500/20 text-xs text-orange-300">
                      {initials(user.name)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden max-w-[120px] truncate text-sm text-white/80 sm:block">
                    {user.name || "Account"}
                  </span>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 border-white/10 bg-[#151515] text-white">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="font-normal">
                      <p className="text-sm font-medium">{user.name || "User"}</p>
                      <p className="truncate text-xs text-white/45">{user.email}</p>
                    </DropdownMenuLabel>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator className="bg-white/10" />
                  <DropdownMenuItem
                    className="cursor-pointer focus:bg-white/10 focus:text-white"
                    onClick={() => router.push(homeHref)}
                  >
                    <LayoutDashboard className="size-4" />
                    Dashboard
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="cursor-pointer focus:bg-white/10 focus:text-white"
                    onClick={() => router.push(role === "admin" ? "/admin/profile" : "/dashboard/profile")}
                  >
                    <UserRound className="size-4" />
                    Profile
                  </DropdownMenuItem>
                  {role === "admin" && (
                    <DropdownMenuItem
                      className="cursor-pointer focus:bg-white/10 focus:text-white"
                      onClick={() => router.push("/admin/manage-services")}
                    >
                      <Shield className="size-4" />
                      Admin Panel
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator className="bg-white/10" />
                  <DropdownMenuItem
                    onClick={handleLogout}
                    className="cursor-pointer text-red-300 focus:bg-red-500/10 focus:text-red-300"
                  >
                    <LogOut className="size-4" />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
