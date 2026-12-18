"use client"

// SiteHeader Component
// Role-aware, responsive navigation bar with desktop/mobile menus, auth links, and profile dropdown.

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { CalendarDays, LayoutDashboard, LogOut, Menu, Shield, User } from "lucide-react"
import { cn } from "cn"

import { authClient, useSession } from "@/lib/auth-client"
import { Logo } from "@/components/logo"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"

// Public navigation links shown for all users
const navItems = [
  { label: "Home", href: "/" },
  { label: "Browse Services", href: "/services" },
  { label: "Review Us", href: "/review" },
] as const

// Reusable styling classes for dropdown surfaces and items
const menuSurface =
  "w-auto min-w-52 rounded-md border border-white/10 bg-[#121110] p-1.5 text-white shadow-2xl shadow-black/60 ring-0"

const menuItem =
  "rounded-sm px-2.5 py-2 text-[0.82rem] text-white/70 focus:bg-brand/15 focus:text-white data-highlighted:bg-brand/15 data-highlighted:text-white"

// Returns the role-appropriate dashboard URL
function dashboardHref(role?: string) {
  return role === "admin" ? "/admin/dashboard" : "/dashboard"
}

// Checks whether the current pathname matches or is nested under the given href
function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/"
  return pathname === href || pathname.startsWith(href + "/")
}

// Desktop navigation links (includes Dashboard only when authenticated)
function DesktopNav({ isAuthed, role, pathname }: { isAuthed: boolean; role?: string; pathname: string }) {
  const items = [
    ...navItems,
    ...(isAuthed ? [{ label: "Dashboard", href: dashboardHref(role) }] : []),
  ]

  return (
    <nav aria-label="Main navigation" className="hidden items-center gap-5 lg:flex">
      {items.map((item) => {
        const active = isActive(pathname, item.href)
        return (
          <Link
            key={item.label}
            href={item.href}
            className={cn(
              "rounded-sm py-2 text-[0.9rem] font-medium text-white/85 outline-none transition-colors hover:text-white",
              active && "text-brand hover:text-brand-hover"
            )}
          >
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}

// Sign In / Sign Up buttons shown to unauthenticated users
function AuthLinks() {
  return (
    <>
      <Link
        href="/signin"
        className={cn(
          buttonVariants({ variant: "ghost" }),
          "h-9 rounded-sm border border-white/15 px-2.5 text-xs font-semibold text-white transition-colors hover:border-white/40 hover:bg-white/10 hover:text-white sm:h-10 sm:px-4 sm:text-sm"
        )}
      >
        Sign In
      </Link>
      <Link
        href="/signup"
        className={cn(
          buttonVariants(),
          "h-9 rounded-sm bg-brand px-2.5 text-xs font-semibold text-white hover:bg-brand-hover sm:h-10 sm:px-4 sm:text-sm"
        )}
      >
        Sign Up
      </Link>
    </>
  )
}

// Right-side account area: loading skeleton, auth links, or profile dropdown
function AccountButtons() {
  const { data: session, isPending } = useSession()
  const router = useRouter()

  // Show loading skeleton while session is resolving
  if (isPending) {
    return (
      <div className="h-9 w-[118px] animate-pulse rounded-sm bg-white/10 sm:h-10" />
    )
  }

  // Show Sign In / Sign Up links if not authenticated
  if (!session) {
    return <AuthLinks />
  }

  // Derive display name and initials for the avatar
  const name = session.user.name?.trim() || session.user.email
  const initials =
    name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "D"
  const role = (session.user as { role?: string }).role || "customer"
  const dashHref = dashboardHref(role)

  // Sign out and redirect to home, then refresh to update navbar state
  async function handleSignOut() {
    await authClient.signOut()
    router.replace("/")
    router.refresh()
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="group flex items-center gap-2 rounded-sm p-1 text-sm text-white/80 outline-none transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-white/30">
        <span className="grid size-8 place-items-center rounded-full bg-brand text-xs font-bold text-white uppercase">
          {initials}
        </span>
        <span className="hidden max-w-24 truncate sm:inline">{name}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={menuSurface}>
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-2.5 text-[0.65rem] font-semibold tracking-[0.18em] text-white/35 uppercase">
            Account
          </DropdownMenuLabel>
          {/* User name and email summary */}
          <div className="px-2.5 pb-1.5">
            <p className="truncate text-sm font-medium text-white/90">{name}</p>
            <p className="truncate text-xs text-white/45">{session.user.email}</p>
          </div>
          <DropdownMenuSeparator className="bg-white/10" />
          
          {/* Role-based Dashboard link */}
          <DropdownMenuItem render={<Link href={dashHref} />} className={cn(menuItem, "cursor-pointer")}>
            <LayoutDashboard className="size-3.5" />
            Dashboard
          </DropdownMenuItem>
          
          {/* Profile link */}
          <DropdownMenuItem render={<Link href="/dashboard/profile" />} className={cn(menuItem, "cursor-pointer")}>
            <User className="size-3.5" />
            Profile
          </DropdownMenuItem>
          
          {/* Admin Dashboard link shown only to admin users */}
          {role === "admin" && (
            <DropdownMenuItem render={<Link href="/admin/dashboard" />} className={cn(menuItem, "cursor-pointer")}>
              <Shield className="size-3.5" />
              Admin Dashboard
            </DropdownMenuItem>
          )}
          
          <DropdownMenuSeparator className="bg-white/10" />
          
          {/* Logout action */}
          <DropdownMenuItem onClick={handleSignOut} className={cn(menuItem, "cursor-pointer text-red-300 focus:text-red-200 data-highlighted:text-red-200")}>
            <LogOut className="size-3.5" />
            Logout
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

// Mobile slide-out navigation menu using Sheet
function MobileMenu({ isAuthed, role, pathname }: { isAuthed: boolean; role?: string; pathname: string }) {
  const items = [
    ...navItems,
    ...(isAuthed ? [{ label: "Dashboard", href: dashboardHref(role) }] : []),
  ]

  return (
    <Sheet>
      <SheetTrigger
        render={
          <Button
            variant="ghost"
            size="icon-lg"
            aria-label="Open menu"
            className="size-10 text-white/85 hover:bg-white/10 hover:text-white lg:hidden"
          />
        }
      >
        <Menu className="size-5" />
      </SheetTrigger>
      <SheetContent
        side="left"
        className="w-[85%] border-white/10 bg-[#0d0c0b] text-white sm:max-w-sm"
      >
        <SheetHeader className="pb-4">
          <SheetTitle className="sr-only">Main menu</SheetTitle>
          <Logo />
        </SheetHeader>
        <nav aria-label="Mobile navigation" className="flex flex-col gap-1 px-3">
          {/* Primary navigation links */}
          {items.map((item) => {
            const active = isActive(pathname, item.href)
            return (
              <SheetClose
                key={item.label + item.href}
                render={
                  <Link
                    href={item.href}
                    className={cn(
                      "flex items-center justify-between rounded-sm border-b border-white/5 px-2 py-3.5 font-heading text-lg font-medium text-white/85 transition-colors hover:text-white",
                      active && "text-brand hover:text-brand-hover"
                    )}
                  />
                }
              >
                {item.label}
              </SheetClose>
            )
          })}
          {/* Auth links inside mobile menu for unauthenticated users */}
          {!isAuthed && (
            <>
              <SheetClose
                render={
                  <Link
                    href="/signin"
                    className="flex items-center justify-between rounded-sm border-b border-white/5 px-2 py-3.5 font-heading text-lg font-medium text-white/85 transition-colors hover:text-white"
                  />
                }
              >
                Sign In
              </SheetClose>
              <SheetClose
                render={
                  <Link
                    href="/signup"
                    className="flex items-center justify-between rounded-sm border-b border-white/5 px-2 py-3.5 font-heading text-lg font-medium text-white/85 transition-colors hover:text-white"
                  />
                }
              >
                Sign Up
              </SheetClose>
            </>
          )}
        </nav>
        {/* Mobile menu footer: opening hours and booking CTA */}
        <div className="mt-auto border-t border-white/10 p-4">
          <p className="mb-3 text-xs tracking-[0.18em] text-white/35 uppercase">
            Mon - Sun · 9:30 AM - 9:30 PM
          </p>
          <SheetClose
            render={
              <Link
                href="/services"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "h-11 w-full rounded-sm bg-brand font-semibold text-white hover:bg-brand-hover"
                )}
              />
            }
          >
            <CalendarDays className="size-4" />
            Book Appointment
          </SheetClose>
        </div>
      </SheetContent>
    </Sheet>
  )
}

// Main exported sticky header component
export function SiteHeader() {
  const { data: session } = useSession()
  const pathname = usePathname() || "/"
  const role = (session?.user as { role?: string } | undefined)?.role || "customer"
  const isAuthed = !!session?.user

  return (
    <header className="sticky inset-x-0 top-0 z-40 border-b border-white/5 bg-[#0a0a0a]/90 backdrop-blur-md">
      <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/25 to-transparent" />
      <div className="relative mx-auto flex h-20 w-full max-w-[1440px] items-center px-5 sm:px-8 lg:px-10">
        <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-3">
          
          {/* Left section: Mobile and Desktop navigation */}
          <div className="flex items-center">
            <MobileMenu isAuthed={isAuthed} role={role} pathname={pathname} />
            <DesktopNav isAuthed={isAuthed} role={role} pathname={pathname} />
          </div>
          
          {/* Center section: Brand Logo */}
          <Logo />
          
          {/* Right section: Auth links / Profile dropdown */}
          <div className="flex items-center justify-end gap-1.5 sm:gap-2">
            <AccountButtons />
          </div>
        </div>
      </div>
    </header>
  )
}