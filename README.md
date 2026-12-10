# Sahalak

Sahalak is a Next.js application for local-market shop discovery and flexible work. Its product goal is to help businesses find people for short shifts or longer periods, while customers find shops in their market. Account flows, shop setup and review, worker activation, admin review, worker preferences, a matching inbox, worker applications and owner decisions, and a public market detail page are implemented. Internal market directions remain future work. Customer and worker dashboard redesigns are planned from the supplied HTML mockups after the worker application flow is in place.

## What we have built and why

- **Animated landing page (`/`)**: a scroll-driven market journey presents the market-discovery concept with a moving person, route, and illuminated stalls.
- **Role-based account entry**: `/choose-role/signup` and `/choose-role/login` route people to owner or regular-user flows. A regular user becomes an owner through shop setup. Admin is an operational role, not public signup.
- **Authentication**: Auth.js / NextAuth v5 beta with GitHub OAuth and email/password credentials, using JWT sessions. GitHub email must be verified; credentials accounts must complete OTP email verification.
- **OTP signup**: Resend sends a time-limited 8-digit code. Passwords use scrypt hashes; pending signup records contain an HMAC OTP digest rather than plaintext secrets.
- **Owner shop setup/edit (`/owner/setup`)**: captures name, market, phone, address, optional road name, coordinates, up to three categories, a public shop-front photo, and a private owner-at-shop photo. Existing shop values are loaded back into the form.
- **Admin review (`/admin/shops`)**: admins approve, reject with a reason, or revoke approval. Shop status changes and audit records share a transaction; stale review pages are rejected.
- **Admin market management (`/admin/markets`)**: admins can create a draft market by entering its city, area/locality and name. The area, market and `market.created` audit row are saved atomically; generated URLs use the area and market names. Add zones, lanes and stalls before making a market live. Market creation is available through the admin-only `POST /api/admin/markets` endpoint.
- **Market activation and public discovery**: markets have draft/active/archived states; customers see compact shop cards with a storefront photo, name, and categories at `/markets/[slug]`, with search, category filters, and pagination. Selecting a card opens `/markets/[slug]/shops/[shopId]` with the shop gallery, details, customer reviews, and Google Maps directions.
- **Customer shop galleries**: public market shop listings include approved shop gallery photos and videos, ordered by the owner’s gallery order. The separate owner verification photo remains private; the main storefront image continues to display separately.
- **Customer shop reviews**: on `/markets/[slug]`, every verified shop has a review button with its public review count and average rating. Opening it loads paginated customer reviews. Signed-in customer accounts can add one 1–5-star review per shop and delete their own review; owners and signed-out visitors can read reviews but cannot submit or delete them. Review create/delete actions write audit rows. Apply `db/024-shop-customer-reviews.sql` before deploying this feature.
- **Role-specific dashboards**: customers use `/dashboard/Home` to browse markets; owners use `/owner/dashboard` to manage shop status, gallery media, staffing requests, profile details and activity history. Customer accounts no longer land on owner setup content.
- **Worker activation and review**: verified customer accounts can apply at `/worker/activate`; worker applications do not change `users.role`, and owners/admins cannot apply. Applications have pending, approved, rejected, and suspended states. `/admin/workers` server-renders the selected queue; admins can view a private document using a 24-hour signed URL, approve, reject with a reason, and suspend approved workers after an explicit warning/confirmation. Review decisions are audited. Suspended workers have no reinstatement action.
- **Worker preferences and matching inbox**: approved workers can choose active markets and the same four work types offered by owner staffing requests, and save an alert pause setting. New owner requests notify matching, approved workers with alerts enabled; the matching request appears in `/worker/inbox` with a tap-to-call owner number. The number is returned only to the approved worker inbox page/API, not the worker dashboard summary or public market pages. Matching email alerts are bundled for 10 minutes and use the same pause setting. Approved workers can opt individual devices into browser push; push delivery is not implemented yet. Preference APIs recheck the signed-in database role and approved worker status and require at least one market and one work type.
- **Worker applications and owner decisions**: matching workers can apply or withdraw from `/worker/inbox` and review their status at `/worker/applications`. An accepted worker may withdraw until the scheduled shift end; a filled request stays filled, while its accepted count reflects only active acceptances. The owner gets a post-commit email attempt and sees the withdrawal in the refreshed applicant list. The owning shop can accept or decline applicants from its owner dashboard. Acceptance is serialized against request capacity; once enough workers are accepted, pending applications are marked not selected and inbox notifications are removed. Only that request's owner can see an accepted worker's phone number. Worker profile-photo upload, self-view, and owner photo viewing are implemented in code; migration 021 and private bucket provisioning are still required. Owners can view a worker photo before acceptance through a five-minute signed link; admins cannot access it. Worker shift completion and private owner reviews are implemented in code; apply migration 022 before deployment. Every owner decision and worker withdrawal is written to `audit_log`; cross-owner, stale, duplicate, suspended-worker, and over-capacity actions are rejected.
- **Data and image protection**: Supabase-hosted PostgreSQL is accessed using parameterized SQL. Supabase Storage has public shop-front images and private owner verification photos. `sharp` rotates, resizes, re-encodes and strips image metadata before upload.

### Not implemented

No interactive market map, indoor lane directions, shop catalog/public open-status display/offers UI, check-in, payments, a full owner profile/settings page, or personalized customer dashboard features. Worker reinstatement and web push delivery remain outstanding. Worker-document cleanup code is implemented but requires its configured Supabase Cron job to run. Worker email digests are implemented but require migration 018 and scheduler configuration before live delivery. The user reports testing worker submission and admin approval/rejection/suspension; those checks were not independently repeated in this session. Admin notifications and a general audit viewer are also absent. Para Market seed data is placeholder data, not a surveyed market layout.

### Adding a market as an admin

Open `/admin/markets` and use **Add a market**. Enter the city, area/locality and market name. The system creates a draft market and creates the area if it does not already exist for that city. Its URL slug is generated from the area and market names; if that slug is already taken, choose a more specific market name. Draft markets are available for owner registration, but customers cannot see them. Add the real zone/lane/stall layout through the database setup process, then use **Make live**. Placeholder stall layouts must not be treated as surveyed data.

Market creation verification: ESLint passed for the changed market-management files, and `npm run build -- --webpack` passed. The build initially found a missing shared `PublicShell` import used by the business page; that shared component is now present. A live database write was not tested in this environment.

Customer gallery verification: public shop cards render gallery photos and controllable videos from `shop_media`. Customers can select storefront/gallery photos to open a larger viewer with zoom in, zoom out and reset controls; videos remain playable in the listing. Shop-name search, category filters and pagination are unchanged. Verify the live media URLs with an approved shop in an active market before deployment.

### Worker flow verification status (December 7, 2026)

Local verification passed: `node --test script/test-worker-push-sw.mjs` (5 tests), `node --test script/test-worker-push-subscriptions.mjs` (3 tests), `node --test script/test-owner-help-request-lifecycle.mjs` (4 tests), `npm run lint`, and `npm run build -- --webpack`. The production build includes the worker document cleanup and request expiry cron routes.

Live verification remains incomplete. A normal sandbox run of `node --env-file=.env.local script/test-db.mjs` failed DNS resolution, but the same connectivity check succeeded with network access enabled. The database already contains `worker_request_completions` and `worker_reviews`, and `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --env-file=.env.local script/test-worker-review-schema.mjs` passed 8 service and database checks using synthetic rows inside a transaction that rolled back. This verified completion timing/ownership/status rules, duplicate prevention, review create/edit/audit, worker and owner history queries, and phone-number scoping. HTTP-session role enforcement and the full browser flow with separate real worker/owner/admin accounts are still unverified, as are matching/capacity behavior, email failures, private Storage, hosted cron schedules, and authenticated mobile/keyboard behavior. The intended staging database already has migration 022 tables; do not reapply it unless its constraints are intentionally being reset. Do not treat helper tests or build success as proof of authenticated browser and accessibility checks. Before enabling scheduled cleanup or declaring step 11 complete, use separate worker, owner and admin accounts against the intended staging database and private Storage bucket; verify role boundaries, ownership/isolation, request and upload limits, matching exclusions/preferences, notification failure handling, expired push endpoint removal, document privacy/retention, and mobile viewport plus keyboard focus/order. Record staging/deployment results here after those checks.

### Accepted-worker withdrawal staging check

Attempted the read-only database connectivity check with the configured `.env.local` on December 7, 2026. DNS resolution failed (`ENOTFOUND`), so the configured database target could not be confirmed as staging and the email provider could not be reached. No application was withdrawn and no email was sent. Code-path inspection confirms that an accepted application may be withdrawn before its scheduled end even when the request is filled; the request remains filled, the accepted count excludes the withdrawn row, and the owner applicant list fetches current statuses when opened. Still verify with separate staging worker and owner accounts: accepted count decreases, request stays filled, audit row is written, worker sees confirmation, owner sees withdrawn status, and owner email delivery succeeds or safely reports failure. Do not perform this check against a real request unless it is designated as test data.

### Planned customer and worker dashboard UI

The supplied customer and worker dashboard HTML mockups are visual/product references; their preview-only sample data and interactions are not implemented behavior. Start these redesigns after worker applications and owner decisions (step 7) are implemented, so the worker dashboard can show real inbox, application, and preference states. Build the customer dashboard redesign first or in parallel with the worker UI once step 7 is complete; it can use existing market discovery and account data. Finish the worker dashboard after steps 7–9, integrating the matching inbox, applications, email/push settings, and their real empty/error states. During final verification (step 11), check both designs against real data, role access, mobile layouts, and keyboard behavior. Retention cleanup (step 10) is independent and does not block either dashboard.

Mockup mapping:
- **Customer dashboard** (`sahalak-customer-dashboard.html`): overview, market search/browse, saved shops, account details, and entry to worker activation. Connect each element to existing data/routes; omit or label nearby availability and sample-shop content until supported by real data.
- **Worker dashboard** (`sahalak-worker-dashboard.html`): overview, inbox, preferences, application statuses, request details, and alert controls. Implement after the corresponding steps 6–9 data/APIs are available; do not use preview storage or sample requests as application state.

The original mockups were supplied in the Codex attachments for this conversation.

## Technology

| Area | Technology |
|---|---|
| Framework | Next.js 16.4.6 App Router, React 19 |
| UI | Tailwind CSS 4, CSS/SVG animations, reduced-motion support |
| Auth | Auth.js / NextAuth v5 beta, GitHub OAuth, credentials, JWT sessions |
| Database | Supabase-hosted PostgreSQL, `postgres` tagged SQL client (no ORM) |
| Validation | Zod 4, shared browser/server shop schemas |
| Email and security | Resend; Node `crypto` scrypt and HMAC |
| Images | `sharp`; Supabase public/private Storage buckets |
| Location | PostGIS geography, market service radius, Google Maps URL (no Maps API key) |

`next.config.mjs` enables `cacheComponents`, React Compiler, partial prefetching, Supabase remote images, and qualities `[72, 75, 82]`. See the generated Next.js rules and technical handoff in `AGENTS.md` before editing framework behavior.

## Routes

| Route | Purpose |
|---|---|
| `/` | Landing page |
| `/choose-role/signup`, `/choose-role/login` | Role selection |
| `/signup`, `/login` | Account forms |
| `/owner/setup` | Create or edit owner's shop |
| `/owner/dashboard` | Owner shop workspace and query-selected panels |
| /dashboard/Home | Customer dashboard and public market discovery link |
| `/admin/shops` | Admin shop review |
| `/markets` | Public index of active markets |
| `/markets/[slug]` | Public active-market shop list |
| `/markets/[slug]/shops/[shopId]` | Public shop details, gallery, reviews, and directions |
| `/api/shops/[shopId]/reviews` | Public review list; customer-only review create/delete |
| `/admin/markets` | Admin market status management |
| `/api/signup/request-otp`, `/api/signup/verify-otp` | OTP signup endpoints |
| `/api/owner/shop` | Create/update shop |
| `/api/owner/shop/media`, `/api/owner/shop/media/*` | Owner gallery photo/video upload and removal |
| `/api/owner/shop/open` | Change the current open/closed state |
| `/api/owner/help-requests` | Create and manage saved staffing requests |
| `/api/public/shop-events` | Rate-limited Navigate tap counter |
| `/api/admin/shops/[shopId]` | Admin review endpoint |
| `/api/admin/markets/[marketId]` | Admin market status endpoint |

The market route mismatch is fixed: public market discovery is at `/markets`, admin controls are at `/admin/markets`, and the market status API uses `/api/admin/markets/[marketId]` consistently with its client caller.

## How the main flows work

### Signup and OTP

1. `SignupForm` posts name, email, password and role to `POST /api/signup/request-otp`.
2. The route validates same-origin and fields; limits requests to 10/IP/10 minutes, 5/email/hour, and a global daily cap (`OTP_DAILY_EMAIL_LIMIT`, default 100). Identifiers are HMACed for rate-limit storage.
3. The password is scrypt-hashed. A pending signup stores that hash plus an HMAC OTP digest. Resend delivers an 8-digit code.
4. The code expires in 10 minutes, resend cooldown is 60 seconds, and verification allows at most five failed attempts. Verification creates the user and removes the pending record transactionally.
5. Credentials login only accepts verified accounts. GitHub sign-in is a separate provider flow.

`db/005-rate-limit.sql` is required for OTP throttling.

### Owner shop setup/edit

1. `/owner/setup` streams request-bound content under `Suspense` and calls `connection()` before `auth()` because `cacheComponents` is enabled.
2. The server loads markets, categories and any existing shop; `OwnerSetupForm` receives `initialShop` for prefilling.
3. Shared Zod schemas validate both in the browser and API. `shopFormToObject()` uses `FormData.getAll("categoryIds")` so multiple category selections survive. Server validation is authoritative.
4. The API checks role, same-origin, market/category selections, coordinate bounds, market radius (if configured), and GPS accuracy. Uploaded images are signature-checked and processed with `sharp`.
5. Shop-front images go to public `shop-images`; owner verification photos go to private `shop-private`. Failed saves clean up new uploads; successful replacements clean up old files.
6. `saveOwnerShop()` promotes the user and writes shop/location/category state transactionally.

When editing an existing shop, unchanged photos are retained. A verified shop returns to review when market, categories, or location (over 10 m) changes; pending/rejected records remain pending.

### Authorization

Roles are `user`, `owner`, `admin`. Root `proxy.js` provides navigation redirects only. Protected pages must use `requireRole()` and APIs `withRole()` from `src/app/lib/auth/require-role.js`; these look up the current DB role. Admin accounts are granted using `script/make-admin.mjs`, not signup/UI/API.

## Database and migrations

Postgres connection and query conventions are centralized in `src/app/lib/db/index.js`. Use parameterized tagged SQL. A migration file in the repo does not prove that the hosted database has applied it.

| File | Purpose |
|---|---|
| `db/schema.sql` | Base users, pending signup and shops schema |
| `db/002-admin-role.sql` | Adds manually managed admin role |
| `db/003-shop-image-storage.sql` | Storage metadata columns and legacy image transition |
| `db/004-drop-shop-image-data.sql` | Destructive legacy image column removal, only after verified backfill |
| `db/005-rate-limit.sql` | OTP rate-limit storage |
| `db/006-market.sql` | Market, category, zone/lane/stall model |
| `db/seed/para-market.sql` | Optional placeholder market data |
| `db/007-shop-review.sql` | Review fields and audit log |
| `db/008-shop-location.sql` | PostGIS shop location, market radius, road and private-photo fields |
| `db/009-shop-edit-audit.sql` | Owner shop-edit audit trigger |
| `db/010-shop-media.sql` | Owner gallery metadata |
| `db/011-help-requests.sql` | Stored owner staffing requests |
| `db/012-shop-open-state.sql` | Independent shop open/closed flag |
| `db/013-shop-events.sql` | Aggregate events and privacy-preserving rate-limit keys |
| `db/014-worker-profiles.sql` | Worker activation application, review status and private document metadata |
| `db/015-worker-preferences.sql` | Approved worker markets, work types and alert pause setting |
| `db/016-worker-notifications.sql` | In-app matching inbox entries |
| `db/017-worker-applications.sql` | Per-request worker applications and owner decision state |
| `db/018-worker-email-digests.sql` | Transactional matching-email digest outbox and retry state |
| `db/019-worker-push.sql` | Private per-device worker push subscriptions; requires worker profiles |
| `db/020-help-request-expiry.sql` | Persisted help-request expiry status and India-time end predicate |
| `db/021-worker-profile-photos.sql` | Worker profile photo metadata; requires 014 and a private bucket |
| `db/022-worker-reviews.sql` | Owner-confirmed shift completion and private worker reviews; requires 017, 020, and `audit_log` from 007; apply after 021 |
| `db/024-shop-customer-reviews.sql` | Public customer shop reviews; one review per customer per shop, with rating and text |
| `db/enable-rls.sql` | Guarded RLS enablement for base tables |

Current owner setup requires base schema and migrations 003, 006, 007, 008; OTP limits require 005; admin assignment requires 002. Migration 004 is destructive and only follows a verified image backfill. The market model retains lanes/stalls for future directions, but owners currently submit coordinates rather than selecting a stall.

## Storage and image handling

- `shop-images` is public and stores shop-front photos.
- `shop-private` is private and stores owner-at-shop verification photos. Admin UI uses short-lived signed URLs (300 seconds).
- `shop-media` is public and stores owner gallery photos/videos (maximum 20 MB per object). Provision it with `script/ensure-shop-image-bucket.mjs` after deploying the dashboard migrations.
- `worker-profile-photos` is private and stores one reusable processed WebP photo per worker. Provision it with `script/ensure-worker-profile-photos-bucket.mjs`; never publish profile photo URLs.
- `src/app/lib/images/process-photo.js` applies image orientation, removes metadata, constrains dimensions and emits WebP.
- `script/ensure-shop-image-bucket.mjs` provisions/probes the buckets; `script/migrate-shop-images.mjs` handles legacy image backfill.

## Worker activation and admin review

Migration `db/014-worker-profiles.sql` adds one application row per user. Apply it to the target database and provision the private `worker-documents` bucket with `node --env-file=.env.local script/ensure-worker-documents-bucket.mjs`. The customer dashboard links to `/worker/activate`; only verified accounts whose database role is `user` may submit. Documents must be JPEG, PNG, WebP, or PDF and at most 5 MB; the server checks file signatures and applies a per-user daily submission limit. Rejected applicants may resubmit; pending, approved, and suspended applications cannot.

Migration `db/021-worker-profile-photos.sql` adds the current photo path, content type, size, and update time to `worker_profiles`. Apply it after 014 and provision the separate private `worker-profile-photos` bucket with `node --env-file=.env.local script/ensure-worker-profile-photos-bucket.mjs`. A worker can upload or replace one profile photo from `/worker/activate`; removal is not offered. JPEG, PNG, and WebP inputs are signature-checked, limited to 5 MB, processed to metadata-stripped WebP capped at 2 MB, and stored under a server-generated path. `GET`/`POST /api/worker/profile-photo` use the current database-role `user` check, and self-view signed links expire after 5 minutes. Owner photo access uses `GET /api/owner/workers/[workerId]/profile-photo`, which verifies the current owner role and returns a five-minute signed link; admins are denied. Migration `db/022-worker-reviews.sql` adds one owner-confirmed completion and one review per accepted worker/request. After the scheduled end, the owning request owner confirms completion, then submits or edits a 1–5 rating and optional feedback. Only the worker and owner accounts can read reviews; the worker sees their own review at `/worker/applications`, and owners see review history while evaluating applicants. Every completion and review create/edit is recorded in `audit_log`; no review delete or dispute action exists.

Admins review at `/admin/workers`. Approval requires a stored document; rejection requires a reason of at least five characters. Review actions lock the row, check expected state/version, and write an audit entry in the same transaction. Admins can view but cannot add, replace, or remove application documents. Document links are only generated after verifying the Storage bucket is private and expire after 24 hours. Suspending an approved worker requires a separate explicit warning and confirmation. Suspension is currently one-way in the UI/API. Review sets a 30-day `document_delete_after` timestamp. `POST /api/cron/worker-document-cleanup` uses `WORKER_DOCUMENT_CLEANUP_CRON_SECRET` to delete due objects from the private bucket and clear only `document_path`, content type, size, and retention deadline; status, decision reason, reviewer, review/submission timestamps, and audit history remain. It processes 25 rows per call, safely retries Storage/DB failures, and reports whether more work is due. The admin link endpoint stops issuing new links at the retention deadline; the existing signed-link lifetime remains 24 hours, and deleting the object invalidates any previously issued link. Configure the scheduled job as below before enabling cleanup. The user reports testing submission and approval/rejection/suspension; these checks were not independently repeated in this session.

For Supabase Cron, set `WORKER_DOCUMENT_CLEANUP_CRON_SECRET` in the app environment, ensure `pg_cron`, `pg_net`, and Vault are enabled, then store the deployed HTTPS origin and the same random secret in Vault. Run cleanup once per minute so batches drain promptly:

```sql
select vault.create_secret('https://YOUR_APP_HOST', 'worker_document_cleanup_app_base_url');
select vault.create_secret('YOUR_WORKER_DOCUMENT_CLEANUP_CRON_SECRET', 'worker_document_cleanup_cron_secret');

select cron.schedule(
  'worker-document-retention-cleanup',
  '* * * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'worker_document_cleanup_app_base_url') || '/api/cron/worker-document-cleanup',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'worker_document_cleanup_cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
  $$
);
```

Check `cron.job_run_details` and the endpoint's aggregate deleted/failed/skipped counts and `hasMore` result after deployment. Do not put the secret in source control or logs. Migration 014 and the private `worker-documents` bucket must already be installed/provisioned. The scheduler setup is manual.

Relevant code: `src/app/worker/activate/`, `src/app/admin/workers/`, `src/app/lib/worker/application.js`, `src/app/lib/admin/workers.js`, `src/app/lib/storage/worker-documents.js`, and `src/app/api/admin/workers/`.

Migration `db/015-worker-preferences.sql` adds worker preference settings and market/work-type selection tables. The approved-worker page loads preferences server-side. `GET` and `PATCH /api/worker/preferences` allow only signed-in accounts whose current database role is `user` and whose worker profile is approved. Saves require one or more active markets and supported work types, and atomically replace the worker's selections and alert-pause setting. The form appears only for approved applications. Pause state is saved for future matching; it does not pause any currently running notification system.

Migration `db/016-worker-notifications.sql` adds unique worker inbox entries per help request. Creating an owner request inserts notifications in the same transaction only for approved customer-role workers who selected the request's active market and work type and have not paused alerts. The request owner is explicitly excluded. `/worker/inbox` is server-rendered and shows that approved worker's open, future requests using public shop/market fields only. The owner sees the notified count or “No workers in this category yet.” Apply migration 016 manually after 015.

Migration `db/017-worker-applications.sql` adds one application per worker/request and requires migrations 007, 011, and 016. Workers apply or withdraw through `/api/worker/requests/[requestId]/application`; `/worker/applications` lists their statuses. Owners review only their own request applicants through `/api/owner/help-requests/[requestId]/applications` and the owner dashboard. Decisions lock the request and application, enforce remaining capacity, and add audit rows transactionally. Reaching capacity marks the request filled, marks remaining pending applicants declined/not selected, and removes inbox entries. A worker may withdraw an accepted application before the scheduled end; the request remains filled by product decision, but its accepted counter decreases. Owners can expand filled requests to refresh the applicant list and see withdrawn status; accepted worker phone is returned only in this owner-scoped response. Owner withdrawal email uses the shared `sendMail()` provider; the action remains committed if email delivery fails. When an owner accepts an application, an acceptance email is attempted to that worker's verified account email after the decision transaction commits. Rejected, repeated, withdrawn, stale, or expired decisions do not trigger it. Delivery failure is logged without undoing acceptance, and this notification has no persistent retry queue. The request owner cannot apply; only currently approved workers with matching saved market/work type can apply. Owner controls cannot act on stale decisions, requests owned by another account, or workers who are no longer approved. Apply migration 017 manually after 016.

### Agreed worker profile photo and review rules

- A worker has one reusable face photo on their profile, uploads it once, may replace it, and may not remove it. The photo is separate from worker identity documents, stored in a private bucket, and served through short-lived signed links.
- The worker can view/manage their photo. Any owner account can view worker photos, including before accepting a worker. Admin accounts have no photo access. Photo links must not be public URLs.
- The request owner can see the worker's phone only after accepting them for that request (implemented separately).
- A request owner can review an accepted worker only after the scheduled shift end and after the owner explicitly marks that shift completed. Withdrawn, declined, or never-accepted applications are not reviewable. Each completed worker/request assignment can receive one review.
- A review contains a 1–5 rating and optional written feedback. The request owner may edit it; it cannot be deleted or disputed by the worker.
- Every owner can view reviews from completed requests while evaluating applicants. A worker can view their own reviews. Reviews are private and never appear on public market pages; admins are not granted review access by this rule.

Worker self-service photo upload and owner photo viewing are implemented in code. Owners can request a short-lived signed link while reviewing applicants or from the owner-only worker photo endpoint; admins have no access. Applying migration 021 and provisioning the private bucket are still required. Worker review and completion code is implemented with migration 022 pending. Only owners of a request can confirm an accepted worker's shift after its scheduled end and create/edit its review. Reviews are private to workers and owners, cannot be removed or disputed, and are excluded from public pages and admin views. Do not infer profile photos from identity documents.

Migration `db/020-help-request-expiry.sql` adds the persisted `expired` request status and the database helper `help_request_has_ended(date, time)`. A request remains open until its scheduled end timestamp passes in `Asia/Kolkata`, unless it is filled at capacity or closed by its owner. Worker inbox and overview queries, application/withdrawal checks, digest construction, owner applicant decisions, the owner dashboard status, and the five-open-request limit use this same end-time rule. Apply migration 020 after 019 before deploying code that calls the helper. `POST /api/cron/expire-help-requests`, authorized with `HELP_REQUEST_EXPIRY_CRON_SECRET`, persists due open requests as expired in batches of 250 and removes their now-obsolete inbox notifications. Schedule it once per minute; it is safe to retry. Existing request and application history is retained. Expired requests show immediately in owner request rows, even between scheduled runs.

For Supabase Cron, set `HELP_REQUEST_EXPIRY_CRON_SECRET` in the app environment, enable `pg_cron`, `pg_net`, and Vault, then store the deployed HTTPS origin and the same random secret in Vault. Schedule the endpoint with a bearer header:

```sql
select vault.create_secret('https://YOUR_APP_HOST', 'help_request_expiry_app_base_url');
select vault.create_secret('YOUR_HELP_REQUEST_EXPIRY_CRON_SECRET', 'help_request_expiry_cron_secret');

select cron.schedule(
  'expire-help-requests',
  '* * * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'help_request_expiry_app_base_url') || '/api/cron/expire-help-requests',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'help_request_expiry_cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
  $$
);
```

Check `cron.job_run_details` and the endpoint's aggregate `expired` count after deployment. Do not put the secret in source control or SQL logs.

Before enabling the schedule in the intended environment, verify: an end time just before and exactly at the current India time is expired while a future end is not; zero-applicant and partially accepted requests expire after end; filled and owner-closed requests keep their states; a repeated job call is safe; expired requests are absent from worker inboxes and unsent digests; the five-open limit excludes them; existing worker application statuses and audit rows remain; owner decisions after expiry are rejected; and missing/invalid cron credentials return 503/401. Use separate owner, worker, and admin accounts for the account-level checks. This database-backed checklist has not been run in the current sandbox because the configured Supabase hostname did not resolve; keep the hosted schedule disabled until it passes.

### Worker email digests

Migration `db/018-worker-email-digests.sql` adds the transactional email outbox and digest items; apply it manually after migrations 016 and 017. Posting a request inserts unique in-app matches and queues digest items for those same eligible workers in the same database transaction. The owner's “workers notified” count means in-app match rows were created; it does not mean email was sent. Matching requests are bundled in 10-minute windows. The approved worker's `alerts_paused` setting controls both in-app matching and email. Delivery is capped at 10 digests per worker per UTC day and uses bounded retries with the exact message payload persisted before sending. Gmail/Nodemailer does not provide the Resend idempotency guarantee: if Gmail accepts a message but the app loses the response before marking the row sent, a later retry may deliver a duplicate. A `sent` digest means Gmail SMTP accepted the message; it is not a final inbox delivery receipt, so Gmail may place it in Spam. Email includes only public request/shop/market details and a link to `/worker/inbox`; up to 25 requests are listed per email. No provider call happens during the owner request transaction, so mail failure cannot undo request creation.

Before enabling delivery, deploy the code and configure `EMAIL_PROVIDER=gmail`, `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `APP_BASE_URL` (the canonical HTTPS origin), and a random `WORKER_DIGEST_CRON_SECRET` in the app environment. Store the Gmail app password as a hosting secret, never in source control. The app defaults to Gmail if `EMAIL_PROVIDER` is unset; set it explicitly to avoid provider ambiguity. Apply `db/018-worker-email-digests.sql` in the intended Supabase database. In Supabase Database → Extensions, enable `pg_cron` and `pg_net`. Create two Vault secrets, using the deployed app origin and the same random cron secret configured in the app:

```sql
select vault.create_secret('https://YOUR_APP_HOST', 'worker_digest_app_base_url');
select vault.create_secret('YOUR_WORKER_DIGEST_CRON_SECRET', 'worker_digest_cron_secret');
```

Then schedule the protected dispatcher once per minute:

```sql
select cron.schedule(
  'worker-email-digest-dispatch',
  '* * * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'worker_digest_app_base_url') || '/api/cron/worker-digests',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'worker_digest_cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
  $$
);
```

Keep the secret out of source control and logs. Check `cron.job_run_details` and `worker_email_digests` after a test request. A local app is not reachable by hosted Supabase Cron at `localhost`; while developing locally, start the app and manually POST to `/api/cron/worker-digests` after `send_after`, with `Authorization: Bearer <WORKER_DIGEST_CRON_SECRET>`. Confirm all matched workers are test accounts before dispatching. To improve Gmail inbox placement, recipients can mark a valid test message “Not spam” and add the sender to Contacts. For broad delivery across recipients, use a domain you control with SPF, DKIM, and DMARC configured; Gmail SMTP acceptance alone cannot guarantee inbox placement. Live email delivery is not verified until the hosted scheduler and intended recipient flow are tested.

### Worker push setup — subscription and display steps

`db/019-worker-push.sql` creates private per-device subscriptions keyed to `worker_profiles.user_id`. It permits multiple devices per worker, accepts supported HTTPS browser push endpoints, enables RLS without browser policies, and cascades subscription removal when the worker profile is deleted. The user reports applying this migration; database state was not independently inspected. Step 2 adds `POST`/`DELETE /api/worker/push-subscriptions` and an explicit enable/disable control on `/worker/activate`. The API checks the current database role, approved worker status when saving, same-origin requests, and subscription shape. The service worker is registered only after the user presses Enable. Step 3 displays persistent notifications, handles empty/malformed messages safely, and always opens the same-origin `/worker/inbox` on click. The planned Step 4 sender should publish `{ type: "worker_matches", count: number }`; delivery and bundling are still outstanding. Configure `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and `VAPID_SUBJECT` as server environment variables; only the public key is passed to the browser. `alerts_paused` remains the single global alert control, including future push delivery. Never commit the private key. Real push delivery testing requires the hosted HTTPS origin.

### Customer and worker views

The customer dashboard at `/dashboard/Home` uses a responsive sidebar on desktop and bottom navigation on mobile. It loads the signed-in customer's worker status and the active market list on the server in parallel. Search covers market name, area, and city; city filters and market cards use the already-loaded list and add no per-keystroke requests. Market cards link to `/markets/[slug]`. The dashboard shows only real account and worker status; sample shops, nearby availability, toast messages, and notifications from the preview are not implemented. The attached mockup's Framer particle background is not present on this route, so it has not been added.

The customer and worker experiences use the same signed-in customer account; there is no separate worker login or role change. An approved worker can switch between `/dashboard/Home` and `/worker/dashboard` using the view links. The worker overview is server-rendered from current inbox, saved preferences, and application data, with short three-item summaries linking to the full `/worker/inbox` and `/worker/applications` pages. Access requires the current database role `user` and an approved worker profile; other application states return to `/worker/activate`. The view transition is a brief 180 ms CSS fade/shift and is disabled for reduced-motion preferences. No polling, new client-side data cache, or animation dependency is used.

On `/worker/inbox`, the request list and decorative illustration stay in separate columns at viewport widths of 900px and above. The illustration sticks in the right column as the list scrolls, centered vertically in the viewport and bounded by the grid section; narrower layouts keep the stacked arrangement. The illustration uses CSS-only floating paper/cards and twinkling stars, disabled when the user prefers reduced motion. This is presentation only; inbox data and actions are unchanged.

## Owner dashboard workspace

The owner view is `/owner/dashboard`; the customer view remains `/dashboard/Home`. The owner page is a streamed Server Component using `connection()` inside the `Suspense` child, then database-backed `requireRole(ROLES.OWNER)`. Owners without a saved shop are sent to `/owner/setup`. Step 8 refreshes the owner request panel with the owner-scoped `GET /api/owner/help-requests`; if applicant details are expanded, it also refetches that request’s applicant list. Local decisions refresh the same panel data. Refreshes run on visible-tab focus/return and after local actions, with duplicate focus/visibility events coalesced. There is no timer polling and no route-wide `router.refresh()` for these worker-matching updates. A cross-account change made while the tab stays focused appears on the next focus/return or panel action; immediate delivery would require a secure event channel or component polling.

### Step 8 selective component refresh

`useVisibleTabRefresh` listens for visible-tab focus/return, coalesces paired focus/visibility events, and makes no background requests. The worker inbox, dashboard summary, and application list use separate authenticated `no-store` endpoints; worker actions refetch their affected list. The owner help-request panel refreshes request counts and any expanded applicant list; review/completion and decision actions refetch that applicant data. The admin worker queue refreshes the current status list and counts after a review action and on tab return. Cross-account changes in a continuously focused tab are not pushed; they appear on focus/return or the next panel action. No realtime channel or polling was added. Lint/build verification is required; browser timing and role checks still need the authenticated staging pass.

The dashboard follows the approved `owner-dashboard-mockup.html`: a dark green animated background, translucent header and left rail, mint workspace, responsive 3:7 two-column layout, and query-selected panels (`gallery` default, `help`, `status`, `profile`, `reviews`, `preview`, `history`). The background uses four SVG ribbons and pointer-following light; reduced-motion disables both. The palette variables are declared once in the owner page: `--bg #0c3026`, `--g #4B5A50`, `--c #CBF2E4`, `--r #F21D24`, `--ink #06110d`.

Panels load real owner/shop data. The gallery accepts up to 10 photos and 2 videos. Photos are capped at 5 MB before server-side signature validation and WebP metadata-stripping. Videos are MP4/WebM, capped at 20 MB, uploaded through a signed Storage URL, then downloaded and signature-checked before a row is committed. Every media add/remove writes an `audit_log` entry; media never changes shop review status. Owners with pending/rejected shops can manage gallery items. Help requests support four worker roles, 1–10 workers, date/time/pay/note, and owner close/filled actions. Only verified shops can post, with a limit of five requests that have not yet passed their scheduled end time. The request panel has Open, Filled, and Closed and expired tabs; expired requests have a grey badge and a Post again action that copies the details into a new draft with tomorrow's date. Applicant decisions are available only while a request remains open. The open/closed toggle only updates `shops.is_open` and never changes review state. Reviews show the honest empty state. History is limited to the shop’s latest 20 allowlisted audit events and hides actor identity.

The 7-day Navigate number counts real taps on the public market page. A rate-limited endpoint stores only an HMAC digest for throttling, never a raw IP. Views and search are explicitly labelled “Not tracked yet”. Checklist items reflect saved shop data; opening hours remain marked “coming soon”. The share actions link to the market page.

**Deployment:** apply `db/010-shop-media.sql`, `db/011-help-requests.sql`, `db/012-shop-open-state.sql`, and `db/013-shop-events.sql` in order after `db/009-shop-edit-audit.sql`. Do not assume migrations ran just because files exist. Run `node --env-file=.env.local script/ensure-shop-image-bucket.mjs` to provision public `shop-media` with a 20 MB limit and allowed image/video types. Runtime routes require valid DB and Storage configuration. No new migration is run automatically.

Relevant code: `src/app/owner/dashboard/page.js`, its small client components in `src/app/owner/dashboard/`, `src/app/lib/shops/owner-dashboard.js`, `src/app/lib/storage/shop-media.js`, and `/api/owner/shop/media`, `/api/owner/help-requests`, `/api/owner/shop/open`, `/api/public/shop-events`.

## Local setup

Required environment variable names: `DATABASE_URL`, `AUTH_SECRET`, `GITHUB_CLIENT_ID`, `GITHUB_SECRET`, `SUPABASE_URL`, and either `SUPABASE_SECRET_KEY` or `SUPABASE_SERVICE_ROLE_KEY`. Gmail email uses `EMAIL_PROVIDER=gmail`, `GMAIL_USER`, and `GMAIL_APP_PASSWORD`; worker digests also need `APP_BASE_URL` and `WORKER_DIGEST_CRON_SECRET` plus migration 018 and the scheduled dispatcher. Resend is an optional provider using `EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, and `EMAIL_FROM`. `OTP_DAILY_EMAIL_LIMIT` is optional. Values belong in `.env.local`; never commit or print them. The checked-in sample is `src/app/lib/.env.example`.

1. Run `npm install`.
2. Configure local `.env.local`.
3. Apply required SQL migrations to the intended Supabase database.
4. Provision storage: `node --env-file=.env.local script/ensure-shop-image-bucket.mjs`.
5. Check DB: `node --env-file=.env.local script/test-db.mjs`.
6. Start with `npm run dev` and open `http://localhost:3000`.
7. Promote an existing verified admin account with `node --env-file=.env.local script/make-admin.mjs <email>`.
8. Configure a market service area with `node --env-file=.env.local script/set-market-area.mjs <slug> <lat> <lng> [radius_m]`.

Scripts: `npm run dev`, `npm run lint`, `npm run build`, `npm start`. No automated test framework is configured. A real owner save or worker flow requires auth, database, and storage configuration. Worker setup also requires `db/014-worker-profiles.sql` and `node --env-file=.env.local script/ensure-worker-documents-bucket.mjs`.

**Route verification on `continue`:** `npm run lint` passed. `npm run build -- --webpack` passed and generated the route manifest. A local HTTP smoke check exercised every page and API route: page shells returned 200 (protected pages contained Next's streamed login redirect marker); Auth.js providers/session returned 200; POST-only endpoints returned 405 for GET; unauthenticated signup POSTs returned 403; owner POST returned 401; the plural admin market API route was present and the old singular path returned 404. Market pages attempted PostgreSQL reads, but this environment could not resolve the configured Supabase database host, so market data rendering and DB-backed writes were not end-to-end verified. No account, email, or shop data was created.

## Technical problems faced and solutions

| Problem | Cause | Solution / guidance |
|---|---|---|
| `auth()` blocking-prerender warning | Request-bound cookie access with `cacheComponents`. | Stream request work inside `Suspense`, call `connection()` before auth/data reads. |
| `runtime = "nodejs"` rejected | Incompatible route config under `cacheComponents`. | Remove that runtime setting and use the supported default. |
| Shop save internal error | Database schema/storage configuration did not match current app fields; upload exceptions needed safe mapping. | Apply required migrations, provision buckets, validate selections before upload, classify errors, and clean up staged files. |
| Supabase `Bucket not found` | Bucket was not provisioned. | Create/probe exact `shop-images` and `shop-private` buckets using setup script. |
| Next Image quality warning for 72 | Used quality absent in config allowlist. | Configure used qualities `[72,75,82]` in `next.config.mjs`. |
| Only one category saved | `Object.fromEntries()` collapses repeated FormData keys. | Convert categories with `getAll("categoryIds")`. |
| Photo privacy/size risk | Original uploads can contain GPS metadata or excessive dimensions. | Verify signatures, process via `sharp`, strip metadata, resize, and store WebP. |
| Editing while retaining photos failed with upsert | PostgreSQL checks required photo columns before conflict handling. | Update existing shop and retain missing replacement-photo fields. |
| PostGIS migration reported missing overload | `to_regproc` does not reliably resolve overloaded functions. | Check exact overload using `to_regprocedure`. |
| Unused Geist font loaders caused build-time font fetching | `next/font/google` was imported but its generated font variables were never used. | Remove the loaders; the UI uses fonts declared in global CSS. |
| Windows Turbopack build could not create a Sharp junction in the sandbox | Turbopack needs filesystem junction permission for the native package. | Use the documented `npm run build -- --webpack` verification command in this environment; standard Turbopack builds work where junctions are permitted. |
| Admin markets link led to the wrong page and status control called a missing API path | Admin page was mounted at `/markets`, while the shell used `/admin/markets`; the button used plural API URL but the handler was singular. | Public index now uses `/markets`, admin controls use `/admin/markets`, and both client/handler use `/api/admin/markets/[marketId]`. |
| Unused market stall endpoint and helpers remained after the owner form stopped selecting stalls | No current component called the options endpoint; its query had no other consumer. | Removed the unused endpoint/query, duplicate image-storage helper, unused flower background, duplicate admin shops module, and consolidated Maps helpers into `lib/maps.js`. |

Product specs in this repository describe desired requirements, not implemented functionality. For code changes, read `AGENTS.md`, inspect current source and `git status`, and preserve unrelated user work.
