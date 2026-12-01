<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Sahalak — Agent Field Guide

## Project purpose and current status

Sahalak is a Next.js app for local market commerce and flexible work. The core product goal is to help shop owners find workers for short shifts or longer periods. Customers should be able to find shops by market location; ordinary users should be able to activate a worker profile when that feature is built.

**Implemented:** animated landing page; owner/user role selection; GitHub and email/password signup/login; email OTP verification and request throttling; protected-route redirects and database-backed role checks; owner shop setup with an owner-reported location (pasted or GPS), an optional road name, and two photos (public shop front, private owner-at-shop); Supabase public and private image storage with metadata-stripping photo processing; market/category schema with a service area per market and a seeded placeholder market; admin shop review (approve/reject with reasons, audit log) and market activation; owner shop-status dashboard; public market page with a Google Maps Navigate button.

**Not implemented yet:** interactive market map, in-market lane/landmark directions, owner edit page (the setup form is not pre-filled), owner catalog/open-status/offers dashboard, worker profile/shift/application/check-in/payment/rating features, local (Hindi/landmark) place names and survey data, and admin notifications or an audit log viewer. The Para Market layout (zones, lanes, stalls) is sample data and is not used by the current owner flow. **Next planned step:** confirm the location flow end to end, then the owner edit page.

`README.md` is the user-facing setup and feature guide. This file is the technical handoff: follow it before changing code, but verify details against source and the current Git diff when necessary.

## Stack and architecture

- Next.js **16.4.6** App Router; React **19.3**; Tailwind CSS **4**.
- Auth.js / NextAuth **v5 beta** with GitHub OAuth, credentials (email/password), and JWT sessions.
- Supabase-hosted PostgreSQL accessed with the `postgres` package. There is no ORM; queries are tagged and parameterized.
- Supabase Storage with two buckets: public `shop-images` (shop front photos) and private `shop-private` (owner-at-shop photos, admin only). Photos are re-encoded with `sharp` (npm dependency) before upload.
- Zod 4 for shared shop validation; Resend for verification emails; Node `crypto` for scrypt password hashing and HMAC OTP/rate-limit identifiers.
- Next config enables `cacheComponents`, partial prefetching, and React Compiler. It allows image qualities `[72, 75, 82]` and derives the remote image hostname from `SUPABASE_URL`.

App code is in `src/app`. Server-only utilities live in `src/app/lib`. Interactive React components use `"use client"`. Keep database access, provider keys, and privileged Supabase calls on the server.

## Feature map and important files

| Feature | Key files | Current responsibility |
|---|---|---|
| Landing page | `src/app/page.js`; `src/app/components/{Hero,MarketJourney,Header,Footer}.js` | Product landing page and animated scroll journey. |
| Role choice | `src/app/choose-role/{login,signup}/page.js`; `src/app/components/RoleChoice.js` | Choose owner or user account flow. |
| Signup/login UI | `src/app/signup/page.js`, `src/app/login/page.js`; `SignupForm.js`, `Loginform.js` | Client forms, OTP stages, GitHub/credentials sign-in. |
| Auth core | `src/app/lib/auth/{auth.js,auth.config.js,password.js,otp.js}` | Auth.js providers/callbacks, user mapping, password and OTP functions. |
| Signup API | `src/app/api/signup/{request-otp,verify-otp}/route.js` | Validate, throttle, stage, email, verify, and create signup accounts. |
| Roles/proxy | `src/app/lib/auth/{require-role.js,proxy.js}`; root `proxy.js` | Current DB role checks; sign-in redirects for protected paths. |
| Owner setup page | `src/app/owner/setup/page.js`; `src/app/components/OwnerSetupForm.js` | Server-loaded markets/categories; client form: market, phone, address, optional road name, location (paste or GPS with bilingual instructions), categories, public and private photos. |
| Owner setup API | `src/app/api/owner/shop/route.js` (`api/owner/shop/options/route.js` is legacy and unused by the form) | Validate, process and upload photos, save, clean up replaced or failed files. |
| Owner persistence | `src/app/lib/shops/owner-shop.js` | `assertShopSelection` (market, categories, pin inside the market area) and the atomic `saveOwnerShop` transaction. |
| Admin review | `src/app/admin/{layout,page}.js`, `admin/shops/page.js`, `admin/markets/page.js`; `src/app/components/admin/{ShopReviewActions,MarketStatusButtons}.js` | Review queue with tabs, approve/reject with reason, market status buttons. |
| Admin APIs and logic | `src/app/api/admin/shops/[shopId]/route.js`, `api/admin/markets/[marketId]/route.js`; `src/app/lib/admin/shops.js`; `src/app/lib/same-origin.js` | `PATCH` handlers (admin only, same-origin, Zod); `reviewShop` and `setMarketStatus` transactions with audit entries. |
| Dashboard and owner status | `src/app/dashboard/Home/page.js`; `src/app/components/ShopStatusCard.js`; `src/app/lib/shops/owner-status.js` | Role-aware dashboard; owner sees pending/approved/rejected state and reason. |
| Market queries | `src/app/lib/markets.js` | Server-only market, category, legacy stall, and public shop queries (`listMarketShops` never returns the phone number). |
| Public market page | `src/app/markets/[slug]/page.js`; `src/app/lib/maps.js` | Approved shops with search, category filter, pagination, and a Navigate link to Google Maps directions. |
| Validation | `src/app/lib/validation/shop.js` | Shared Zod schema, `parseCoordinates`, `MAX_GPS_ACCURACY_M`, `MAX_CATEGORIES`, `shopFormToObject`, issue-to-field-error mapping. |
| Database/storage/images | `src/app/lib/db/index.js`; `src/app/lib/storage/{shop-images,private-photos}.js`; `src/app/lib/images/process-photo.js` | Postgres connection; public and private Supabase Storage helpers (private signed links); photo re-encoding. |
| Schema and data | `db/schema.sql`, numbered `db/*.sql`, `db/seed/para-market.sql` | Base tables, migrations, RLS changes and placeholder market data. |
| Setup utilities | `script/test-db.mjs`, `script/ensure-shop-image-bucket.mjs`, `script/migrate-shop-images.mjs`, `script/make-admin.mjs`, `script/set-market-area.mjs` | Check Postgres, provision/verify both buckets, backfill old images, promote/revoke admins, set a market's service area. |

## Roles, sessions, and authorization

- Normal roles are `user` and `owner`. Signup role is user/owner; a user can activate owner status through shop setup. The `admin` role exists only after `db/002-admin-role.sql`. Create admins only with `node --env-file=.env.local script/make-admin.mjs <email>` (or manual SQL); never through a public API or UI. There is no separate admin login: admins use `/login`, and the database role decides access.
- Auth.js uses JWT sessions. GitHub sign-in requires a verified GitHub email and upserts/links a `users` row in the JWT callback. Credentials sign-in requires an existing, email-verified user and checks the stored scrypt password hash. The session carries the database user ID and role.
- Owner setup refreshes the JWT role after the database promotion with `unstable_update`.
- Root `proxy.js` redirects signed-out requests for `/owner/setup`, `/dashboard/*`, `/owner/dashboard/*`, `/worker/dashboard/*`, and `/admin/*`. Proxy is only a navigation guard; it is not authorization for APIs.
- Use `requireRole()` for protected server pages and `withRole()` for route handlers from `src/app/lib/auth/require-role.js`. They load the user's current record and role from PostgreSQL (so current DB role wins over stale JWT role). Pages redirect on access failure; `withRole` returns JSON 401 or 403.
- Owner shop and options APIs accept `user` and `owner`; the endpoint must not overwrite an `admin` account's role. An admin therefore cannot use owner setup; test admin and owner flows with two accounts (two browser contexts).
- Admin pages call `requireRole(ROLES.ADMIN, { callbackUrl })` inside a `Suspense` child after `connection()`; admin APIs are `withRole(ROLES.ADMIN, handler)`. `src/app/admin/layout.js` is a static shell with no private data.
- Known quirk: `RoleChoice` links to `/login?role=...` without forwarding `callbackUrl`, so a signed-out visit to an admin URL ends on the dashboard after login. `/login?callbackUrl=%2Fadmin%2Fshops` works directly.

## Signup and OTP flow

1. `SignupForm` posts name, normalized email, password and requested role to `POST /api/signup/request-otp`. Password must be at least 10 characters; the UI checks confirmation.
2. The API verifies same-origin, validates fields, and applies database-backed fixed-window limits: 10 requests/IP/10 minutes, 5/email/hour, and a global daily email cap from optional `OTP_DAILY_EMAIL_LIMIT` (default 100). IP/email keys are HMACed with `AUTH_SECRET`; raw IP/email values are not written to `rate_limits`.
3. It hashes the password with scrypt, stores a pending signup row with an HMAC OTP digest, and sends an 8-digit OTP using Resend. Code expiry is 10 minutes; resend cooldown is 60 seconds.
4. `POST /api/signup/verify-otp` checks the OTP digest, expiry, and maximum 5 failed attempts. A transaction inserts the verified user and removes the pending row. OTP plaintext is never stored.
5. Credentials sign-in only accepts verified users. GitHub OAuth is a separate sign-in path.

`db/005-rate-limit.sql` must be applied before using OTP signup against a database; without its `rate_limits` table the API returns a temporary-unavailable response. Rate-limit cleanup is best effort and removes expired rows periodically.

## Owner setup request and persistence flow

1. `/owner/setup` is a server page. Its auth-dependent content is inside `Suspense`; it calls `connection()` before `auth()` and loads draft/active markets and categories from `src/app/lib/markets.js`, then passes `markets` and `categories` to `OwnerSetupForm`.
2. `OwnerSetupForm` collects shop name, market, phone, address or landmark, optional road name, location, up to 3 categories, a public shop photo, and a private owner photo. There is no lane or stall picker. The location field accepts pasted coordinates or the **Use my current location** button (browser geolocation with `enableHighAccuracy`; readings worse than 30 m are refused). Typing after a GPS reading resets the source to "pasted". The bilingual (English/Hindi) instructions are JS constants, so text may contain apostrophes and quotes. The form is not pre-filled for editing.
3. `src/app/lib/validation/shop.js` is shared by browser and server: `parseCoordinates()` (latitude first), a rough India bounding box, `MAX_GPS_ACCURACY_M = 30`, both photo fields, and `shopFormToObject()` (`getAll("categoryIds")`). Server validation is authoritative.
4. `POST /api/owner/shop` (`withRole([USER, OWNER])`): same-origin check; Zod; for each photo, check the real file signature then `processPhoto()` (sharp: apply rotation, strip all metadata, max 1600 px, WebP, at most 2 MB); `assertShopSelection(sql, ...)` **before any upload**; upload the shop photo to `shop-images` and the owner photo to `shop-private`; `saveOwnerShop()`; delete replaced files; refresh the JWT role.
5. `saveOwnerShop()` runs one transaction: it re-runs `assertShopSelection` (market exists and is draft/active; categories exist; the pin is within `markets.radius_m` of `markets.center`, measured with `st_distance` on `geography`, skipped when no centre is set), locks the owner's shop row, promotes the user to `owner`, deletes any legacy `shop_stalls` claim (a claim ties the shop to its market, so it must go before the market can change), upserts the shop (location, `location_source`, `location_accuracy_m` for GPS only, road name, both photo records) with `status = 'pending'` on **every** save, and replaces category links.
6. On any failure the route deletes the newly uploaded files. `ShopFormError` carries a safe status and field messages; `ShopImageStorageError` maps to 503/502; missing columns return a migration hint (003, 006, 007, 008).

## Admin review flow

1. An owner saves a shop; `saveOwnerShop()` stores it as `pending`. Every owner save returns the shop to `pending`.
2. `/admin/shops` lists shops by status (`listShopsForReview`, pending oldest first, pagination by fetching `limit + 1`). The page passes each shop's `updatedAt` (ISO string) and a `canApprove` flag (has a market, a location, a public photo, and an owner photo) to `ShopReviewActions`. The page also shows both photos (the private one through `signOwnerPhotoUrls`, valid for 5 minutes), the coordinates and how they were entered, a warning when another shop is within 10 m (`NEARBY_METERS`), and Navigate / View on map links from `src/app/lib/maps.js`.
3. `ShopReviewActions` sends `PATCH /api/admin/shops/[shopId]` with `decision`, optional `reason`, `expectedStatus`, and `expectedUpdatedAt`, then calls `router.refresh()`.
4. The route runs `withRole(ROLES.ADMIN)`, the same-origin check, UUID check, and a Zod body check, then calls `reviewShop()`.
5. `reviewShop()` runs one transaction: it locks the shop row (`for update`), rejects stale input (409 if the status differs or `updated_at` differs; the comparison truncates to milliseconds because Postgres keeps microseconds and JavaScript dates do not), enforces rules (approval needs a market, a location, and both photos; rejection needs a reason of at least 5 characters; no repeat of the current status), updates `status`, `reviewed_by`, `reviewed_at`, `rejection_reason`, and inserts an `audit_log` row. `AdminActionError` carries safe messages and statuses.
6. `/admin/markets` uses `setMarketStatus()` with the same pattern (locks the market, refuses `active` with zero stalls, audits `market.status`).
7. Owners see the result via `getOwnerShopSummary()` and `ShopStatusCard`; the rejection reason is shown only while the shop is `rejected`.

Admin actions must keep going through `reviewShop` / `setMarketStatus` so that the status change and its audit entry stay atomic.

## Market model and status

`db/006-market.sql` creates this hierarchy:

```text
areas → markets → zones → lanes → stalls
             └── shared categories
shops ↔ shop_stalls ↔ stalls
shops ↔ shop_categories ↔ categories
```

- Market states: `draft`, `active`, `archived`. Owner setup allows draft/active markets; public list query allows active markets only.
- Shop review states: `pending`, `verified`, `rejected`, changed only by admin review. Public shop query returns only verified shops in a selected market.
- A stall is unique to one shop and the DB composite FKs require shop, stall, and link to share a market. Owners no longer choose stalls: the zone, lane, stall, and `shop_stalls` tables are kept for the future lane graph and survey data, but the current flow does not write to them (legacy claims are released on resave).
- Each market has a service area: `center` (PostGIS `geography` point) and `radius_m` (default 1500). Set it with `script/set-market-area.mjs <slug> <lat> <lng> [radius]`; until a centre is set the pin-in-area check is skipped. A shop's `location` is `geography(Point, 4326)`; `location_source` is `owner_gps`, `owner_pasted`, or `admin`.
- Category selection is capped at three in the Zod schema and UI; DB category IDs are validated server-side.
- `db/seed/para-market.sql` is idempotent placeholder data for Rajajipuram/Para Market: 2 zones × 2 lanes each × 12 numbered stalls = 48. It creates a draft market. Replace with surveyed real layout before any real public launch.
- `src/app/lib/markets.js` has queries for active/draft markets, categories, a legacy stall list, and `listMarketShops` (public: approved shops that have a location, with coordinates and categories, never the phone number; name search with `pg_trgm`, category filter, pagination). Owner setup uses `getMarkets` and `getCategories`; the public page `/markets/[slug]` uses `getMarketBySlug` (active markets only), `getCategories`, and `listMarketShops`.
- Current configured database read check returned 1 draft/active market, 8 categories, and 48 stalls. This is only the last inspected environment snapshot; do not assume another environment has the same data.

## Database, migrations, and RLS

`src/app/lib/db/index.js` reads `DATABASE_URL`, uses TLS, disables prepared statements, limits pool size to 5, and sets `transform: postgres.camel`. Result names become camelCase; SQL names are snake_case. Use parameterized tagged SQL for all values.

| SQL file | Effect and operational caution |
|---|---|
| `db/schema.sql` | Base `users`, `pending_signups`, `shops`; extensions and initial category/shop constraints. Start here. |
| `db/002-admin-role.sql` | Optional: widens users role check for manual admin assignment. |
| `db/003-shop-image-storage.sql` | Required for image storage: adds `image_url`/`image_path`; makes legacy `image_data` nullable. |
| `db/004-drop-shop-image-data.sql` | Destructive: drops `image_data`. **Only after** `script/migrate-shop-images.mjs` copied existing files and was verified. |
| `db/005-rate-limit.sql` | Required by OTP request rate limiting; creates `rate_limits` and enables RLS on it. |
| `db/006-market.sql` | Required by current owner setup; needs base schema + 003; creates market/category/stall relations and enables RLS on new tables. |
| `db/seed/para-market.sql` | Optional sample market; run after 006. |
| `db/007-shop-review.sql` | Required for admin review; needs 006. Adds `reviewed_by`, `reviewed_at`, `rejection_reason` to `shops`; creates RLS-protected append-only `audit_log` (actor, action, entity, entity_id, details jsonb). |
| `db/008-shop-location.sql` | Required by current owner setup; needs 006, 007 and PostGIS. Adds `shops.location`, `location_source`, `location_accuracy_m`, `location_recorded_at`, `road_name`, private owner-photo columns, a GiST index, and `markets.center` / `radius_m`. Guards that PostGIS functions are visible (`to_regprocedure` with an exact signature, because `to_regproc` returns NULL for overloaded functions). |
| `db/enable-rls.sql` | Separate guarded RLS enablement for `users`, `pending_signups`, `shops`. It checks that the executing role bypasses RLS/superuser before modifying them. Do not remove guard or use a role that could lock the app out. |

Apply SQL in Supabase SQL Editor with the intended database role. Local migration files do **not** mean they were applied in a hosted environment. Current owner setup needs `schema.sql`, `003`, `005`, `006`, `007`, `008`, and at least one market (the seed or your own). `007` is needed for admin review; `002` is needed to create admins; `004` is only for verified legacy-image cleanup; `enable-rls.sql` is separate and optional after confirming the app's DB role still bypasses RLS. The app's `DATABASE_URL` role must be able to access tables protected by RLS (the intended setup uses the table-owner/bypass role).

## Image storage and Next Image

- Two buckets: `shop-images` (public, shop front photos) and `shop-private` (private, owner-at-shop photos for admin verification). Object paths are random per-owner names ending in `.webp`.
- `src/app/lib/images/process-photo.js` (`sharp`) re-encodes every upload: applies EXIF rotation, removes all metadata (phone photos can carry GPS), limits size to 1600 px, and saves WebP at or below 2 MiB. Every uploaded photo must pass through `processPhoto()`.
- `src/app/lib/storage/shop-images.js` provides public upload/delete, `ShopImageStorageError`, and `getStorageClient()`. `src/app/lib/storage/private-photos.js` provides private upload/delete and `signOwnerPhotoUrls(paths, 300)`. Private files have no public URL; admin pages create fresh signed links on each render.
- Service key: `SUPABASE_SECRET_KEY` or `SUPABASE_SERVICE_ROLE_KEY`; keep it server-only.
- `node --env-file=.env.local script/ensure-shop-image-bucket.mjs` configures both buckets, probes upload/delete, and for the private bucket verifies that the public address is blocked and a signed link works.
- `script/migrate-shop-images.mjs` is for old `image_data` rows; do not run migration 004 before backfill is complete.
- `next.config.mjs` builds `images.remotePatterns.hostname` from `SUPABASE_URL`. Never put `DATABASE_URL` or any credential string in Next config. Allowed quality values are `[72, 75, 82]`; update the allowlist if a component uses another value. Admin and market pages render Supabase images with `unoptimized`.

## Environment, setup, and commands

Required server env names: `DATABASE_URL`, `AUTH_SECRET`, `GITHUB_CLIENT_ID`, `GITHUB_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`, `SUPABASE_URL`, and one service-role key (`SUPABASE_SECRET_KEY` or `SUPABASE_SERVICE_ROLE_KEY`). `OTP_DAILY_EMAIL_LIMIT` is optional, default 100. Never read/print secret values unnecessarily, log them, expose them to client code, or commit `.env.local`. A blank `.env.example` lists the variable names; it belongs in the project root and `.gitignore` should ignore `.env*` except `.env.example`.

1. `npm install` (Node 20.6+ recommended for `--env-file`; this installs `sharp` for photo processing).
2. Create `.env.local` locally. Use a Supabase session-pooler URL for local DB access; transaction pooler is appropriate for serverless deployments. URL-encode special characters in DB password.
3. Apply base SQL and required migrations as described above.
4. Provision and probe both Storage buckets: `node --env-file=.env.local script/ensure-shop-image-bucket.mjs`.
5. Inspect DB connectivity/tables: `node --env-file=.env.local script/test-db.mjs`.
6. Run `npm run dev`; app serves at `http://localhost:3000`.
7. To use admin pages: sign up normally, then run `node --env-file=.env.local script/make-admin.mjs <email>` (it is a Node script, not an npm script).
8. Set each market's service area: `node --env-file=.env.local script/set-market-area.mjs <slug> <lat> <lng> [radius_m]`.
9. To show the public page, make a market `active` at `/admin/markets` and approve at least one shop that has a location.

Available package scripts: `npm run dev`, `npm run lint`, `npm run build`, `npm start`. There is no configured automated test framework. When asked to verify, lint/build are useful; a genuine owner form submission also requires an authenticated test session. A clean Next build downloads Geist via `next/font/google`, so build-time access to Google Fonts is required unless fonts are self-hosted.

## Known issues already diagnosed and fixed

| Symptom | Cause | Fix in current code |
|---|---|---|
| `auth()` caused blocking-prerender warning on owner setup | Request-bound read under `cacheComponents`. | Dynamic child uses `connection()` and is streamed within `Suspense`. |
| Next rejected route `runtime = "nodejs"` | That route config conflicted with `cacheComponents`. | Removed incompatible `runtime` declaration; use supported default runtime. |
| Image failure surfaced as generic 500 | Route checked a marker string different from storage helper's thrown error. | Typed `ShopImageStorageError`; safe status-specific error mapping. |
| `Bucket not found` on shop POST | `shop-images` did not exist in Supabase. | Provisioned with idempotent setup script; upload/delete probe passed. |
| Warning for `Image quality "72"` | Used quality was absent from config allowlist. | Added qualities `[72,75,82]`; restart Next after config change. |
| Shop save failed against old schema | Missing image/market columns or market relations. | Migrations 003 and 006; API now returns actionable schema hint. |
| Multiple category checkboxes collapsed to one | `Object.fromEntries(FormData.entries())` preserves only last duplicate. | Shared `shopFormToObject()` uses `getAll("categoryIds")`. |
| Production build could not fetch Geist | Offline/restricted Google Fonts access. | Build passed when network was available; self-host fonts if deployment cannot fetch them. |
| Lint error `react/no-unescaped-entities` in a component | Raw apostrophe in JSX text. | Reword or use `&apos;`. |
| `Module not found` for an admin component at build time | A new file was saved in the wrong folder or under a different name. | Check `dir src\app\components\admin`; names must match imports exactly. |
| Cannot open `/admin/shops` after running the admin script | The signed-in account is not the promoted one (GitHub can use a different verified email). | `select email, role from users;` then promote the right email. |
| Owner save says the location is outside the market area | Pin farther than `radius_m` from `center`, swapped latitude/longitude, or wrong market. | Check number order (latitude first), the chosen market, and `script/set-market-area.mjs`. |
| "Use my current location" does nothing or is refused | Geolocation needs HTTPS or localhost and permission; accuracy worse than 30 m is rejected. | Allow permission, move outdoors, or paste coordinates. |
| Admin approve disabled for a shop | Missing market, location, or a photo (for example a shop saved before the location flow). | The owner saves again with a location and both photos. |
| Admin sees "Photo link unavailable" | Private bucket missing, or the signed link failed or expired. | Run `script/ensure-shop-image-bucket.mjs`; reload the page. |
| Migration 008 raised a false "PostGIS functions were not found" | `to_regproc('st_makepoint')` returns NULL when the function is overloaded. | The migration now checks `to_regprocedure('st_makepoint(double precision,double precision)')`. |
| Wrong value used as image hostname | Database connection string had been put in `remotePatterns.hostname`. | Removed; derive hostname from `SUPABASE_URL`. Rotate DB credential if the config/repo was ever shared. |

Latest admin-review verification: the review flow (reject with reason, owner resubmission, approve, revoke, stale-screen conflicts, market go-live, audit rows) was exercised in the development environment; the review and market-status SQL logic was also tested against a local Postgres. Earlier owner-setup verification: `npm run lint` passed with one pre-existing anonymous-default-export warning in `auth.config.js`; `npm run build` passed; database table/data check passed. A previous SQL smoke save used a temporary account inside a rolled-back transaction and removed its probe image. No permanent test owner was created.

## Rules for future changes

- Read the relevant local Next.js doc in `node_modules/next/dist/docs/` before changing an App Router API, route config, image API, or cache behavior. The generated block above is part of this rule; do not remove it.
- Read code and `git status` before editing. Preserve uncommitted user work; never reset unrelated changes.
- Separate Server and Client Components intentionally. Do not import `server-only` modules into client code.
- Keep client validation for usability and repeat all security/data validation in the server API.
- Add schema changes as numbered SQL files, document dependencies and required manual application, and never assume migration state from the local file tree.
- Never trust `proxy.js` as an API authorization boundary. Use `requireRole`/`withRole` and validate ownership in the DB transaction.
- Use parameterized SQL. Do not expose provider/SQL internals to clients; log safe error categories/codes.
- Shops become `verified` and markets `active` only through admin review (`reviewShop`, `setMarketStatus`); never by direct SQL in app code, and never in a seed that runs automatically.
- Every admin action must write an `audit_log` row in the same transaction.
- Do not make an admin through any API or UI. Use `script/make-admin.mjs`.
- Pages that read `searchParams` or `params` treat them as promises and await them inside a `Suspense` child.
- Public queries must never return an owner's phone, email, or the private owner photo path. Private photos are shown only to admins through short-lived signed links.
- Owner-reported coordinates are untrusted: validate range, India box, market area, and GPS accuracy on the server, and keep every owner save going back to `pending` for admin review. Do not trust the client-reported location source.
- Every uploaded photo goes through `processPhoto()` (rotation applied, metadata removed) before storage.
- Keep animation accessible (`prefers-reduced-motion`) and UI responsive; prefer Tailwind classes for local styling rather than one-off global CSS.