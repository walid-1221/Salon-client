# SalonBook Client

SalonBook is a role-based salon booking application. Customers browse services, request appointments, and pay confirmed appointments with Stripe. Admins manage services, confirm or cancel appointments, review transactions, and block customers.

## Features

- Next.js App Router with TypeScript, Tailwind CSS, and shadcn/ui components
- Better Auth email/password plus Google OAuth against the Express backend
- Full name, email, password, and profile image sign-up
- Password rule: at least 6 characters with uppercase and lowercase letters
- Role-based redirects: admins to `/admin/dashboard`, customers to `/dashboard`
- Customer browsing, service details, appointment requests, cancellation, and checkout
- Admin dashboards for services, appointments, users, and transactions
- File-only service images uploaded through the backend to ImgBB
- Toast notifications, loading states, error states, and responsive dark/orange UI

## Stack

- Next.js 16 (App Router, Server Components, Suspense)
- React 19 and TypeScript
- Tailwind CSS and shadcn/ui
- Better Auth React client
- Express/MongoDB backend (separate repository)

## Install

```bash
npm install
```

## Environment

Create `.env.local` from `.env.example` and set these variable names:

- `NEXT_PUBLIC_SERVER_URL`
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`

## Run locally

```bash
npm run dev
```

Open http://localhost:3000.

## Verification

```bash
npx tsc --noEmit
npm run build
```

## Links

- Live demo: `[add live frontend link here]`
- Client repository: `[add client repository link here]`
- Server repository: `[add server repository link here]`
