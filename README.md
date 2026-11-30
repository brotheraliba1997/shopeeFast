# ShopeeFast

Online store + admin dashboard for ShopeeFast Print Solutions (Next.js 16, MongoDB).

- **Store:** home, collections (`/collections/<slug>`), product pages (`/products/<slug>`)
- **Admin:** `/login` → `/dashboard` — banners, products, collections, orders, bills/invoices (PDF), contact settings

## Setup

1. Install packages: `npm install`
2. Copy `.env.example` to `.env.local` and fill in:
   - `MONGODB_URI` — MongoDB Atlas connection string
   - `AUTH_SECRET` — long random string (see the command in `.env.example`)
   - `ADMIN_EMAIL` / `ADMIN_PASSWORD` — first admin login
3. Run `npm run dev` and open http://localhost:3000

On the first connection to an **empty** database the app automatically:
- fills it with the default products, collections, banners and contact details, and
- creates the admin user from `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

Existing data is never overwritten.

Without `MONGODB_URI` the store still works with the built-in default content, but
login and the dashboard need the database.

## Switching to another database (e.g. the client's)

Change `MONGODB_URI` (and `MONGODB_DB` if needed) in `.env.local` / the hosting
environment and restart. The new empty database is set up automatically as above.

## Code map

| Path | What |
|---|---|
| `app/(shop)/` | Public store pages |
| `app/dashboard/` | Admin dashboard (client side, talks to the admin API) |
| `app/api/auth/*` | Login / logout / current user |
| `app/api/admin/*` | Admin CRUD API (requires login) |
| `app/lib/server/` | Database connection, models, validation, cached store queries |
| `app/lib/session.ts` | Signed session cookie (JWT) |
| `proxy.ts` | Redirects `/dashboard` to `/login` when not signed in |
| `app/data/` | Default content used to fill a new database |
