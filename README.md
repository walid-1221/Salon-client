# SalonBook

SalonBook is a role-based salon booking application: customers browse services, request appointments, and pay confirmed appointments with Stripe; admins manage services, appointments, users, and transactions.

This is a **single Next.js application** (App Router + TypeScript). Authentication, the REST API, payments, and image uploads all run inside this repo — there is no separate backend service to run. (A legacy Express backend exists outside this repo in a sibling folder; it is intentionally left untouched for reference/rollback and must not be deleted until explicitly retired.)

## Features

- Email/password + Google OAuth (Better Auth on the MongoDB adapter)
- Server-side password policy: at least 6 characters with uppercase and lowercase
- Customers: browse/search/filter services, booking with duplicate-slot protection, appointment management, Stripe Checkout payment
- Admins: service CRUD with ImgBB images, appointment confirm/cancel, user block/unblock, dashboard stats, transactions
- Public reviews/testimonials
- Role and blocked-status checks always loaded fresh from MongoDB — never trusted from the client or the session snapshot

## Stack

- Next.js 16 (App Router, Route Handlers) + React 19 + TypeScript + Tailwind/shadcn-ui
- MongoDB native driver (collections: `users`, `sessions`, `accounts`, `verifications`, `services`, `appointments`, `transactions`, `reviews`)
- Better Auth (`mongodbAdapter`, `usePlural: true`)
- Stripe Checkout + webhooks (test keys validated server-side)
- ImgBB for image hosting (server-side key only)
- Zod validation utilities

## Project structure

```
app/                  pages (UI) and api/ Route Handlers (/api/auth, /api/services, ...)
src/lib/              canonical server code
  db.ts               MongoDB connection (global-cached client, indexes)
  auth.ts             Better Auth server configuration
  auth-client.ts      Better Auth browser client (same-origin)
  auth-guard.ts       session verification + requireRole/ownership guards
  api-response.ts     ok/error JSON shapes, HttpError, document serialization
  validation.ts       Zod helpers (body/query/pagination)
  services.ts         services + categories logic
  appointments.ts     booking rules, customer/admin appointment flows
  users.ts            profile whitelist updates, admin users/stats
  stripe.ts           checkout, verification, transactions, webhook finalization
  imgbb.ts            ImgBB upload + validation + per-IP rate limit
lib/                  compatibility re-exports (auth, auth-client, db) + client api helper
scripts/seed-admin.mjs  idempotent admin creation/promotion script
```

## Prerequisites

- Node.js 20.9+ and npm
- A MongoDB database (local or Atlas) — the app uses the database named by `MONGODB_DB`/`DB_NAME` (default `salonbook`) and preserves the existing collections/indexes
- Stripe test-mode keys (for payments) and an ImgBB API key (for uploads) — payments/image creation return 503 until these are set

## Installation

```bash
npm install
cp .env.example .env.local   # then fill in every required value below
```

## Environment variables

All secrets are **server-side only**. Never put a secret in a `NEXT_PUBLIC_` variable (a publishable `pk_...` key may be added later only if Stripe.js is used in the browser). `.env.local` is gitignored; only variable *names* belong in `.env.example`.

| Variable | Required | Purpose |
|---|---|---|
| `MONGODB_URI` | yes | MongoDB connection string |
| `MONGODB_DB` | no | Database name (takes precedence over `DB_NAME`; default `salonbook`) |
| `DB_NAME` | no | Database name fallback |
| `BETTER_AUTH_URL` | yes | Public origin of this app, e.g. `http://localhost:3000` (drives the Google callback URL) |
| `BETTER_AUTH_SECRET` | yes | Better Auth secret (long random string) |
| `CLIENT_ORIGIN` | no | Additional trusted origin(s), comma-separated (defaults to `http://localhost:3000`) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | for Google login | Google OAuth credentials; Google login is disabled when either is missing |
| `IMGBB_API_KEY` | for uploads | ImgBB API key |
| `STRIPE_SECRET_KEY` | for payments | Stripe secret key (`sk_test_...` in test mode) |
| `STRIPE_WEBHOOK_SECRET` | for webhooks | Webhook signing secret (`whsec_...`) |
| `BACKEND_URL` | production | Server-side fetch base for Server Components, e.g. `https://your-domain.example/api` (defaults to `http://localhost:3000/api`) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` | seed only | Used by `npm run seed:admin` |

## Create the first admin

Public registration always creates a **customer**. Create/promote an admin with the seed script (idempotent; never resets an existing password):

```bash
ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD='ChooseAPlusStrong1' npm run seed:admin
```

On Windows PowerShell, set `$env:ADMIN_EMAIL` / `$env:ADMIN_PASSWORD` first, or put them in `.env.local`.

## Local development

```bash
npm run dev        # http://localhost:3000
```

Google OAuth: in Google Cloud Console, add the authorized redirect URI
`http://localhost:3000/api/auth/callback/google` (and the production equivalent).

Stripe webhooks locally (Stripe CLI):

```bash
stripe listen --forward-to http://localhost:3000/api/webhooks/stripe \
  --events checkout.session.completed,checkout.session.expired,checkout.session.async_payment_failed,checkout.session.async_payment_succeeded
# copy the printed whsec_... into STRIPE_WEBHOOK_SECRET in .env.local, restart `next dev`, then:
stripe trigger checkout.session.completed
```

(Equivalently, signed test payloads can be posted directly — verification uses the raw request body, and only the webhook marks appointments paid.)

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build (type-checks the whole project) |
| `npm run start` | Production server |
| `npm run lint` | ESLint |
| `npm run seed:admin` | Create/promote the admin account from `ADMIN_*` env vars |

## Deployment

1. Set every required environment variable on the host (server-side only).
2. Set `BETTER_AUTH_URL=https://your-domain.example` and `BACKEND_URL=https://your-domain.example/api`.
3. Add `https://your-domain.example/api/auth/callback/google` as a Google OAuth redirect URI.
4. In the Stripe Dashboard, add a webhook endpoint pointing to `https://your-domain.example/api/webhooks/stripe` for `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, and `checkout.session.expired`; put its signing secret in `STRIPE_WEBHOOK_SECRET`.
5. Allow the host's egress to MongoDB and `api.stripe.com` / `api.imgbb.com`.
6. `npm run build && npm run start` (Route Handlers run on the Node.js runtime; the MongoDB driver does not support Edge).

## API overview

- Auth: `/api/auth/*` (Better Auth catch-all)
- Public: `/api/services` (?search, ?category, ?sort), `/api/services/categories`, `/api/services/[id]`, `/api/reviews`, `/api/health`
- Customer: `/api/appointments` (create/list/stats/detail/cancel), `/api/users/me`, `/api/payments/checkout`, `/api/payments/session/[sessionId]`, `/api/payments/mine`
- Admin: `/api/admin/services`, `/api/admin/appointments` (+confirm/cancel/status), `/api/admin/users` (+block/unblock), `/api/admin/stats`, `/api/admin/transactions`
- Uploads: `/api/uploads/image` (public, used by sign-up), `/api/uploads/avatar` (authenticated)
- Webhook: `/api/webhooks/stripe` (alias `/api/payments/webhook`)

Errors use a consistent shape: `{ "ok": false, "error": "..." }` with 401 unauthenticated, 403 blocked/unauthorized/not-yours, 404 missing, 409 duplicate active booking.

## Verification

```bash
npm run build
npm run lint
```
