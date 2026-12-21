# Implementation plan and status

Status as of 16 Dec 2026.

| Phase | Scope | Status |
| --- | --- | --- |
| 1. Discovery | Workspace check, skill review, reference-site analysis (see SKILLS_USED.md) | Done |
| 2. Foundation | Next.js 16 scaffold, Supabase schema and functions, RLS, seed, env and security headers, proxy and CSP | Done |
| 3. Domain logic | Pricing engine, coupons, combos, hours, order state machine, tokens, rate limiting, Razorpay REST client | Done, unit tested |
| 4. Storefront | Home (9 sections), menu, dish pages, cart, checkout, confirmation and tracking, lookup, auth, account, content pages, 404 and error pages, sitemap, robots | Done |
| 5. Admin | Login, MFA, dashboard, orders, products, categories, customisations, combos, offers, customers, CMS, media, delivery, analytics, settings, audit log, CSV exports | Done |
| 6. Provisioning | `scripts/provision-admin.mjs` (grant, revoke, list) | Done |
| 7. Verification | Lint, type check, unit tests, production build | Done (results below) |
| 7b. Verification | Playwright e2e and HTTP security suite against a running stack | Written, **not yet run** (needs Docker and WSL 2) |
| 8. Docs | README, ARCHITECTURE, this plan, SKILLS_USED, .env.example | Done |

## Verification results (local, 16 Dec 2026)

- `eslint src`: 0 problems.
- `tsc --noEmit` (after `next typegen`): 0 errors.
- `vitest run`: 3 files, 39 tests, all passing.
- `next build`: succeeds. It was run with placeholder public env values; all routes are dynamic and the proxy is active.
- The migrations and seed have **not** been applied to a database yet. Docker Desktop is installed, but WSL 2 isn't, so `supabase start` can't run on this machine yet. Expect to fix small SQL issues on the first `supabase db reset`.
- The Playwright suite has not been run, for the same reason.

## Known gaps and next steps

1. **Run the database locally:**
   - run `wsl --install` (admin rights), reboot, and start Docker Desktop;
   - run `npx supabase start` and `npx supabase db reset`;
   - fix any migration errors;
   - run `npm run test:e2e`.
2. **Do a real test-mode payment** with Razorpay test keys: pay, verify, receive the webhook, cancel and refund.
3. **Email:** order emails go through Resend when `RESEND_API_KEY` is set. Auth emails need SMTP set up in Supabase for production.
4. **Photography:** dishes use original SVG illustrations. Upload real photos through the admin.
5. **Content and legal:** all seed copy is sample text. The legal pages need review.
6. **Live updates:** the kitchen board refreshes every 20 seconds and customer tracking polls every 15 seconds. Supabase Realtime could replace polling for staff later. Guests aren't authenticated, so their tracking stays on polling.
7. **Admin forms** use native inputs. There is no rich-text editor (by design: no HTML in the CMS).
8. **Database types:** consider generating them (`supabase gen types`) to type query results end to end. Today they are typed at the domain layer.
