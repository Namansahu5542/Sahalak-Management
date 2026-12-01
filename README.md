# Sahalak

Sahalak is being built to connect local market businesses with people who can work short or longer periods. Shops will be discoverable by market location, and regular users can activate a worker profile as that feature is developed.

> **Current status:** The animated landing page, role choice, GitHub and email/password authentication, OTP signup verification, owner business setup with a verified shop location and two photos, market/category data model, Supabase image storage (public shop photos, private owner photos), admin shop review, market activation, an owner shop-status dashboard, and a public market page with a Google Maps **Navigate** button are implemented. The interactive map, in-market lane directions, owner catalog/edit pages, worker shifts, and complete owner/worker dashboards are not implemented yet.

## Technology

| Area | Technology |
|---|---|
| Web framework | Next.js 16.4.6 App Router, React 19 |
| Styling and animation | Tailwind CSS 4, CSS/SVG animations, reduced-motion support |
| Authentication | Auth.js / NextAuth v5 beta, GitHub OAuth, email/password credentials, JWT sessions |
| Relational data | Supabase-hosted PostgreSQL, `postgres` tagged SQL client |
| Shop photos | Supabase Storage: public bucket `shop-images` (shop front) and private bucket `shop-private` (owner photo, admin only); `sharp` re-encodes uploads and removes metadata |
| Location and navigation | PostGIS `geography` points on shops and market service areas; Google Maps links (no API key) for directions |
| Validation | Zod 4, shared shop form schema on browser and server |
| Verification email | Resend API |
| Password and OTP security | Node `crypto`, scrypt password hashes, HMAC OTP digests |

Next.js `cacheComponents` is enabled. Request-dependent authentication/data must follow the existing streaming and `Suspense` patterns. Before using an unfamiliar Next.js API, read the relevant guide in `node_modules/next/dist/docs/`; the generated rules in `AGENTS.md` also require this.

## What is implemented

### Landing page

- Responsive Sahalak landing page centered on helping local businesses find workers for short and longer periods.
- Scroll-driven market journey: route draws, nearby stalls light up, and an animated person follows the path.
- Reduced-motion handling for people who prefer less animation.
- Header, calls to action, and footer.

### Signup and login

- Users choose one of two account experiences: **owner** or **user**. A regular user may become an owner by completing shop setup.
- Signup routes: `/signup?role=user` and `/signup?role=owner`.
- GitHub OAuth and email/password credentials are supported. GitHub email must be verified. The first successful GitHub sign-in upserts/links a row in `users`; credentials sign-in looks up an already verified user. Auth.js sessions use JWTs with the database user ID.
- Email signup requests an 8-digit verification code through Resend. The pending signup stores the scrypt password hash and an HMAC OTP digest, not the plaintext code.
- Codes expire after 10 minutes, allow up to 5 verification attempts, and are subject to a 60-second resend cooldown.
- `POST /api/signup/request-otp` is rate-limited by IP (10 requests/10 minutes), email (5/hour), and a global daily cap (`OTP_DAILY_EMAIL_LIMIT`, default 100). IP/email keys are HMACed using `AUTH_SECRET`; raw identifiers are not stored in `rate_limits`.

### Owner shop setup

- `/owner/setup` has a responsive two-column form and information/animation panel with the market photo background.
- Fields: shop name, market, contact phone, address or landmark, optional road/gali name, **shop location (coordinates)**, up to 3 categories, a **shop front photo (public)**, and a **photo of the owner at the shop (private, admin only)**. There is no lane or stall picker: the pin is the exact location.
- **Location, two ways** (English and Hindi instructions are shown on the form): paste coordinates copied from Google Maps (`26.84670, 80.94620`, latitude first), or tap **Use my current location**, which uses browser geolocation (needs HTTPS or localhost; accuracy must be 30 m or better). A "Check on map" link opens Google Maps at the pin.
- Server checks: valid coordinates inside India, inside the market's service area (centre and radius set with `script/set-market-area.mjs`; the check is skipped until a centre is set), and that the market and category IDs exist. The location source (`owner_gps` or `owner_pasted`) and GPS accuracy are stored; both are self-reported, so the admin review is what makes a pin trustworthy.
- Both photos are checked by real file signature (JPG/PNG/WebP, 2 MB) and re-encoded with `sharp`: camera rotation applied, **all metadata removed**, at most 1600 px, WebP. The shop photo goes to the public `shop-images` bucket; the owner photo goes to the private `shop-private` bucket. Uploads happen before the database transaction. If the save fails the new files are deleted; after a successful save the replaced files are deleted.
- The transaction (`saveOwnerShop`) promotes the user to `owner`, upserts one shop per owner with its location, replaces category links, and releases any legacy stall claim. **Every save sets the shop to `pending`** for admin review. The form asks for both photos each time because a pre-filled edit page does not exist yet.
- Shared Zod validation (`src/app/lib/validation/shop.js`) runs in the browser and on the server. `shopFormToObject()` uses `FormData.getAll("categoryIds")` so multiple checked categories are not lost.

### Admin review and market activation

- Admins review shops at `/admin/shops` (tabs: Pending, Approved, Rejected; the pending queue is oldest first). Each card shows the shop front photo, the private owner photo (through a signed link that expires in 5 minutes), owner, phone, market, road, address, categories, the coordinates and how they were entered, a warning when another shop is within 10 m of the pin, and **Navigate** / **View on map** links that open Google Maps so the admin can check the place.
- **Approve** requires a market, a location, and both photos. **Reject** and **Revoke approval** require a reason of at least 5 characters, which the owner sees on their dashboard.
- Every decision is written to the append-only `audit_log` table in the same transaction as the status change.
- Stale-screen guards: the request carries the status and `updated_at` the admin saw. If another admin already reviewed the shop, or the owner changed it afterwards, the API returns 409 and the page refreshes.
- `/admin/markets` moves a market between `draft`, `active`, and `archived`. A market needs at least one stall before it can go live.
- Admin pages use `requireRole(ROLES.ADMIN)`; admin APIs use `withRole(ROLES.ADMIN, ...)`. Both read the role from PostgreSQL.
- There is **no separate admin login**. Admins sign in on `/login` like everyone else and are promoted only with `script/make-admin.mjs` (never through the website).

### Dashboard

`/dashboard/Home` is shown to any signed-in user. Owners see a shop status card (Under review / Approved / Needs changes, with the rejection reason and an edit link). Admins see a link to the admin tools. Regular users see a prompt to set up a shop. After saving a shop the owner returns with `?shop=setup-complete`, which shows a confirmation banner.

### Public market page

`/markets/[slug]` is the customer page for an **active** market (draft and archived markets return 404). It lists **approved shops that have a location**: name, categories, address, road name, and a **Navigate** button that opens Google Maps directions to the shop's coordinates (`https://www.google.com/maps/dir/?api=1&destination=<lat>,<lng>`, no API key). Search by shop name and filter by category through URL parameters; results are paginated. The public query never returns the owner's phone number. A pin is approximate inside a dense market, so the card also shows the address and road name for the last stretch.

### Market data foundation

`db/006-market.sql` defines:

```text
areas → markets → zones → lanes → stalls
                       categories
shops ↔ shop_stalls ↔ stalls
shops ↔ shop_categories ↔ categories
```

- Markets have `draft`, `active`, or `archived` status. Shops have `pending`, `verified`, or `rejected` status.
- Categories form a parent/child tree. Existing category values are migrated into the `categories` and `shop_categories` tables.
- `src/app/lib/markets.js` contains server-only, parameterized queries for markets, categories, stalls (legacy), and verified-shop search. Owner setup uses `getMarkets` and `getCategories`; the public page uses `getMarketBySlug`, `getCategories`, and `listMarketShops`.
- Each market has a service area: `center` (PostGIS point) and `radius_m` (default 1500). Set it with `node --env-file=.env.local script/set-market-area.mjs <slug> <lat> <lng> [radius_m]`.
- Owners no longer choose zones, lanes, or stalls. Those tables and `shop_stalls` are kept for the future lane graph and survey data, but the current flow does not write to them.
- `db/seed/para-market.sql` is a **placeholder** Rajajipuram/Para Market layout: 2 zones, 4 lanes, and 12 numbered stalls per lane (48 total). It is draft data, not verified survey information.

## Authentication and route protection

- `src/app/lib/auth/auth.js` configures GitHub and credentials auth, links sessions to database user IDs, and refreshes role claims after owner activation.
- `src/app/lib/auth/password.js` and `otp.js` implement password hashing and OTP helpers.
- `src/app/lib/auth/require-role.js` checks the current role from PostgreSQL. Use `requireRole()` for protected server pages and `withRole()` for route handlers; the latter returns JSON 401/403 responses.
- Root `proxy.js` redirects signed-out users away from `/owner/setup`, `/dashboard/*`, `/owner/dashboard/*`, `/worker/dashboard/*`, and `/admin/*`. This is a navigation redirect; sensitive APIs and pages must still enforce authorization themselves.
- Normal roles are `user` and `owner`. The `admin` role is added by `db/002-admin-role.sql` and must only be assigned manually; no public signup/API grants it.
- Make an admin: sign up normally, then run `node --env-file=.env.local script/make-admin.mjs you@example.com` (add `--revoke` to remove admin). The script only promotes an existing, email-verified account and records the change in `audit_log`. The new role applies immediately because pages and APIs read it from the database.
- An admin account cannot use owner setup (`POST /api/owner/shop` accepts only `user` and `owner`, so the route can never overwrite an admin role). Use separate accounts to test admin and owner flows.

## Database migrations and data safety

Start with `db/schema.sql`, then apply migrations in order when their feature is needed:

| File | Purpose / requirement |
|---|---|
| `db/schema.sql` | Base `users`, `pending_signups`, and `shops` tables, extensions, and initial constraints. |
| `db/002-admin-role.sql` | Optional role constraint change for manually managed admins. |
| `db/003-shop-image-storage.sql` | Required for shop uploads: adds `image_url`/`image_path` and makes legacy `image_data` nullable. |
| `db/004-drop-shop-image-data.sql` | Destructive cleanup of legacy image bytes. Run only after `script/migrate-shop-images.mjs` has copied all existing images to Storage; it includes a guard but still drops the column. |
| `db/005-rate-limit.sql` | Required for OTP request throttling; creates the RLS-protected `rate_limits` table. |
| `db/006-market.sql` | Required for current market-based owner setup. Depends on base schema and migration 003; creates market/category/location tables and enables RLS on those tables. |
| `db/seed/para-market.sql` | Optional placeholder data; run after migration 006. |
| `db/007-shop-review.sql` | Required for admin review: adds `reviewed_by`, `reviewed_at`, `rejection_reason` to `shops` and creates the RLS-protected `audit_log` table. Depends on 006. |
| `db/008-shop-location.sql` | Required by current owner setup. Needs 006, 007, and PostGIS. Adds `shops.location` (geography point), `location_source`, `location_accuracy_m`, `location_recorded_at`, `road_name`, the private owner-photo columns, a GiST index, and `markets.center` / `radius_m`. It first checks that PostGIS functions are visible. |
| `db/enable-rls.sql` | Separate guarded step to enable RLS on base account/shop tables. Its guard requires the executing DB role to bypass RLS or be superuser. Do not bypass/remove that guard casually. |

The live development database was checked during this update: it contained the market tables, 1 available draft/active market, 8 categories, and 48 stalls. Local SQL files do not prove that another database or deployment has had the migrations applied.

The `postgres` client in `src/app/lib/db/index.js` uses TLS, disables prepared statements, and applies `postgres.camel` to result column names (`shop_name` becomes `shopName`). SQL identifiers remain snake_case. Always use parameterized tagged SQL.

## Supabase Storage

| Bucket | Visibility | Contents | Access |
|---|---|---|---|
| `shop-images` | Public | Shop front photos shown to customers | `getPublicUrl()` URLs |
| `shop-private` | **Private** | Owner-at-shop photos for admin verification | Server only. Admins see them through signed links that expire after 5 minutes, created when the admin page renders |

- Accepted types are `image/jpeg`, `image/png`, and `image/webp`; limits are 2 MB. Every upload is re-encoded to WebP by `src/app/lib/images/process-photo.js` (`sharp`), so stored files contain no metadata (phone photos can carry GPS).
- Upload, delete, and signing use a server-side service key only (`SUPABASE_SECRET_KEY` or `SUPABASE_SERVICE_ROLE_KEY`). Helpers: `src/app/lib/storage/shop-images.js` (public) and `src/app/lib/storage/private-photos.js` (private).
- Provision and verify both buckets with `node --env-file=.env.local script/ensure-shop-image-bucket.mjs`. For the private bucket it also checks that the public address is blocked and a signed link works.
- Legacy images: run `node --env-file=.env.local script/migrate-shop-images.mjs`, verify, then consider migration 004.
- `next.config.mjs` derives the remote image hostname from `SUPABASE_URL` and allows Next Image qualities `[72, 75, 82]`. Add any newly used quality to `images.qualities` and restart the server after changing Next config. Admin and market pages render Supabase images with `unoptimized`.
- A retention period for private owner photos has not been decided: they are kept until the owner replaces them.

## Setup and environment

### Prerequisites

- Node.js 20.6 or later (`--env-file` is used by utility commands).
- Supabase project with PostgreSQL and Storage.
- Resend account and a verified sender address for signup email.
- GitHub OAuth app if GitHub sign-in is needed.

### Local setup

1. Install dependencies: `npm install` (this includes `sharp`, used for photo processing).
2. Create `.env.local` in the project root. Never commit it or print its values.
3. Apply `db/schema.sql` and the required migrations above using Supabase SQL Editor.
4. Configure both buckets with `node --env-file=.env.local script/ensure-shop-image-bucket.mjs`.
5. Check database connectivity with `node --env-file=.env.local script/test-db.mjs`.
6. Set each market's service area with `node --env-file=.env.local script/set-market-area.mjs <slug> <lat> <lng> [radius_m]`. Until it is set, owner pins are not checked against the market area.
7. Start the app with `npm run dev` and open `http://localhost:3000`.

### Environment variable names

| Name | Use |
|---|---|
| `DATABASE_URL` | PostgreSQL connection URL. Use a session pooler locally and a transaction pooler for serverless deployment; special password characters must be URL-encoded. |
| `AUTH_SECRET` | Auth.js signing secret and HMAC key for OTP/rate-limit identifiers. |
| `GITHUB_CLIENT_ID`, `GITHUB_SECRET` | GitHub OAuth credentials. Local callback example: `http://localhost:3000/api/auth/callback/github`. |
| `RESEND_API_KEY`, `EMAIL_FROM` | Signup verification email. |
| `SUPABASE_URL` | Supabase project URL; also supplies the remote image hostname. |
| `SUPABASE_SECRET_KEY` or `SUPABASE_SERVICE_ROLE_KEY` | Server-side Storage admin key. Never expose to the browser. |
| `OTP_DAILY_EMAIL_LIMIT` | Optional global signup email cap; defaults to 100/day. |

## Scripts and verification

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Next.js development server. |
| `npm run lint` | Run ESLint. |
| `npm run build` | Create a production build. Google Fonts referenced by `next/font` must be reachable during a clean build. |
| `npm start` | Run a production build. |
| `node --env-file=.env.local script/test-db.mjs` | Connect to PostgreSQL and list public tables. |
| `node --env-file=.env.local script/ensure-shop-image-bucket.mjs` | Create/align the public and private buckets; test upload/delete; verify the private bucket is not publicly readable and a signed link works. |
| `node --env-file=.env.local script/migrate-shop-images.mjs` | Backfill legacy shop images to Storage before dropping `image_data`. |
| `node --env-file=.env.local script/set-market-area.mjs <slug> <lat> <lng> [radius_m]` | Set a market's service-area centre and radius (100 to 20000 m); audited. |
| `node --env-file=.env.local script/make-admin.mjs <email> [--revoke]` | Promote an existing account to admin, or revoke it. Run with `node`, not `npm run`. |

The admin review flow was exercised end to end in the development environment (owner saves a shop, admin rejects and approves it, the owner sees each status, market go-live). There is no automated test framework configured. During the recent owner setup update, `npm run lint` passed with one existing warning in `src/app/lib/auth/auth.config.js`; `npm run build` passed after network access to Google Fonts was available. A database smoke check verified the market data tables/seed counts. The location and photo logic (coordinate parsing, area check, metadata stripping, owner save, admin approval rules, public shop query) was tested against a local PostgreSQL with PostGIS during development. Confirm the browser flow with a signed-in owner and a separate admin account. A full browser form submission requires a signed-in test account.

## Troubleshooting history

| Symptom | Root cause | Resolution |
|---|---|---|
| Owner setup showed a blocking-prerender warning at `auth()` | Request-bound session reads were mixed with a route being prerendered while `cacheComponents` was enabled. | Keep session reads in a streamed child under `Suspense`; call `connection()` before request-dependent work, as in `src/app/owner/setup/page.js`. |
| Next build rejected a route `runtime` setting | The project has `cacheComponents`, which is incompatible with that route-segment setting. | Remove the incompatible `runtime` export; keep the handler on the supported default Node runtime. |
| Shop submit returned generic 500 for storage failures | The API expected a `STORAGE_UPLOAD_FAILED` prefix but the helper threw a different message. | Use typed `ShopImageStorageError` instances and map configuration/upload errors to safe, actionable 503/502 responses. |
| Shop image save returned `Bucket not found` / 502 | The required `shop-images` bucket did not exist in Supabase. | Create/align it with the setup script; the script verifies a temporary upload and delete. |
| Next Image warned that quality 72 was not configured | `next/image` quality values must be allowlisted in config. | Configure `[72, 75, 82]` in `images.qualities`. |
| Shop save failed against an old DB schema | The shop-image and market flows depend on `image_url`, `image_path`, `market_id`, and market/category relation tables. | Apply migrations 003 and 006. The shop API responds with a schema hint for missing table/column errors. |
| Owner form dropped all but one selected category | `Object.fromEntries(FormData.entries())` keeps only one value for a repeated key. | Use `shopFormToObject()` and `formData.getAll("categoryIds")`; validate and save up to three category IDs. |
| Build failed fetching Geist fonts | `next/font/google` fetches Google Fonts at build time; restricted/offline network prevented the request. | Restore build-time access or self-host fonts if the deployment environment cannot access Google Fonts. |
| An image hostname in Next config contained a database connection string | The wrong value was used as `images.remotePatterns.hostname`. | Derive the host from `SUPABASE_URL`. If the connection string was shared or committed, rotate its database password. |
| `/admin/shops` redirects to the home page | The signed-in account is not `admin` in the database. | Run `select email, role from users;`, then `script/make-admin.mjs` for that exact email. GitHub sign-in can use a different verified email than the one used for email signup. |
| `npm run script/make-admin.mjs` says "Missing script" | It is a Node script, not an npm script. | Run `node --env-file=.env.local script/make-admin.mjs <email>`. |
| Lint error `react/no-unescaped-entities` | A raw apostrophe or quote in JSX text. | Reword or use `&apos;`. |
| Admin approve button disabled | The shop has no market, no location, or is missing a photo (for example it was saved before the location flow existed). | The owner saves the shop again with a location and both photos. |
| Owner save says the location is outside the market area | The pin is farther than the market's radius from its centre, latitude and longitude are swapped, or the wrong market is chosen. | Check the number order (latitude first), pick the right market, or adjust the area with `script/set-market-area.mjs`. |
| "Use my current location" does nothing or is rejected | Geolocation needs HTTPS (or localhost) and permission; accuracy worse than 30 m is refused. | Allow location access, move outdoors, wait a few seconds, or paste coordinates from Google Maps. |
| Admin sees "Photo link unavailable" | The private bucket is missing or the signed link failed or expired. | Run `script/ensure-shop-image-bucket.mjs`, then reload the admin page. |
| Migration 008 stops with a PostGIS message | PostGIS functions are not visible on the connection's search path. | Enable PostGIS in a schema on the search path (`create extension postgis`) and re-run. |

## Routes

| Route | Purpose |
|---|---|
| `/` | Animated landing page. |
| `/choose-role/signup`, `/choose-role/login` | Owner/user choice. |
| `/signup?role=user`, `/signup?role=owner` | Signup form. |
| `/login` | Login form. |
| `/owner/setup` | Authenticated business profile setup. |
| `/markets/[slug]` | Public market page: approved shops, search, category filter, Navigate button (active markets only). |
| `/dashboard/Home` | Signed-in dashboard: owner shop status, admin link, or shop prompt. |
| `/admin`, `/admin/shops`, `/admin/markets` | Admin-only shop review and market activation. |
| `POST /api/signup/request-otp` | Validate, rate-limit, stage signup, send OTP. |
| `POST /api/signup/verify-otp` | Verify OTP and create the account. |
| `POST /api/owner/shop` | Validate and save shop, location, two processed photos, categories, and owner role; the shop returns to `pending`. |
| `GET /api/owner/shop/options?marketId=...` | Legacy stall options. The current form no longer calls it; it can be removed. |
| `PATCH /api/admin/shops/[shopId]` | Admin only: approve or reject a shop (stale-screen guarded, audited). |
| `PATCH /api/admin/markets/[marketId]` | Admin only: change a market's status (audited). |
| `/api/auth/[...nextauth]` | Auth.js handlers. |

## Project layout

```text
db/                         Base schema and ordered SQL migrations
db/seed/                    Placeholder market seed data
script/                     Database/Storage setup, migration, and admin utilities
public/                     Market background and static assets
proxy.js                    Signed-out route redirects
src/app/
  api/auth/                  Auth.js route handler
  api/signup/                OTP request/verification endpoints
  api/owner/shop/            Shop save endpoint (and a legacy stall options endpoint)
  api/admin/                 Admin shop review and market status endpoints
  admin/                     Admin layout, shop review page, markets page
  choose-role/               Login/signup role selection pages
  components/                Landing, auth, owner form, status card, and animation components
  components/admin/          Admin review and market status buttons
  dashboard/Home/            Role-aware dashboard
  lib/admin/shops.js         Admin queries, shop review and market status transactions
  lib/auth/                  Auth.js config, OTP, password, and role helpers
  lib/db/                    PostgreSQL client
  lib/images/                Photo processing (sharp: rotate, strip metadata, WebP)
  lib/maps.js                Google Maps directions and view links
  lib/markets.js             Market/category/public-shop queries (stall query is legacy)
  lib/rate-limit.js          OTP rate limiting
  lib/same-origin.js         Same-origin check for state-changing routes
  lib/shops/owner-shop.js    Owner shop validation and transactional persistence
  lib/shops/owner-status.js  Owner's own shop status for the dashboard
  lib/storage/               Public and private Supabase Storage helpers
  lib/validation/            Shared shop form schema and FormData helpers
  markets/[slug]/            Public market page
  owner/setup/               Owner setup page
```

## Remaining work

Next steps, in order:

1. **Confirm the location flow end to end:** an owner registers with a pin and two photos, an admin reviews and approves, and a customer uses Navigate on `/markets/[slug]` after the market is made live. Set each market's service area first.
2. **Owner edit page:** a pre-filled form so small edits (phone, name) do not need new photos, with clear rules for which edits need a new review.
3. **Local names and real market data (optional hints):** gali/road names in Hindi and English, landmarks, and shop numbers from a field survey, to help the last stretch inside the market. Replace or retire the placeholder Para market layout.
4. **Interactive map** with pins (Leaflet and OpenStreetMap tiles; attribution required) and search highlighting. Later: a lane graph and step-by-step directions inside the market, using the retained zone/lane/stall tables.
5. Shop pages and owner dashboard: catalog, open/closed today, offers.
6. Module 2 (gig staffing): worker profile and 18+ verification, shift posting, matching and notifications, applications, check-in PIN, payments, ratings, reports and disputes.

Smaller items:

- Notify admins of new pending shops and owners of decisions (email); add an audit log viewer; record how the admin verified a shop (photo, map, visit).
- Decide how long private owner photos are kept.
- Make the role-choice screen forward `callbackUrl` so a signed-out visit to `/admin/shops` returns there after login.
- Remove unused legacy items: `shops.market_name`, `shops.category`, `api/owner/shop/options`, `getMarketStalls`, and old `shop_stalls` claims.
- Add automated tests for validation, role authorization, the area check, photo processing, image cleanup, OTP limits, and admin review.
- Make a market live only after its service area is set and its first shops are approved.