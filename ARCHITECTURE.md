# Architecture

## Overview

```
Browser ──► Next.js (Vercel)
             ├─ src/proxy.ts         per-request CSP nonce, session refresh, coarse /admin and /account redirects
             ├─ Server Components    read data with the visitor's session (RLS) or the anon client
             ├─ Server Actions       every admin mutation: requireStaff(role) → user-session client → RLS
             └─ Route Handlers       /api/quote, /api/orders, /api/payments/razorpay/{verify,webhook}, CSV exports
                     │
                     ▼
           Supabase Postgres (RLS on every table) · Auth (password + TOTP MFA) · Storage (media bucket)
                     ▲
           Razorpay (orders, checkout.js, webhooks, refunds)
```

All pages render per request (`dynamic = "force-dynamic"`, Cache Components off). Nearly every page depends on the session, live availability or CMS content, and the CSP nonce changes on each request. The catalogue is small, so this costs little.

## Data model

The tables are defined in `supabase/migrations/20261216000100_schema.sql`:
- Catalogue: `categories`, `products`, `modifier_groups`, `modifier_options` and `product_modifier_groups`.
- Combos: `meal_combos` and `meal_combo_items`, with one pick per slot.
- Offers and delivery: `coupons` and `delivery_zones`.
- Orders: `orders`, `order_items` (an immutable snapshot of names, prices and options), `order_status_history`, `payments`, `payment_events` (webhook de-duplication) and `coupon_redemptions`.
- Content: `content_blocks` (published) and `content_revisions` (draft, published or superseded history).
- Other: `media_assets`, `contact_enquiries`, `site_settings`, `profiles`, `addresses`, `user_roles`, `audit_logs` and `rate_limits`.

Money is stored as integer paise everywhere.

## Security model

| Concern | Control |
| --- | --- |
| Admin access | `user_roles` table (owner/admin/staff), written only by `scripts/provision-admin.mjs` using the service role. Every admin page calls `requireStaffPage()`, and every action and export calls `requireStaff()` / `checkStaff()` on the server. RLS policies call `is_staff()` / `is_admin()` / `is_owner()`, so the database enforces the same rule even if app code were bypassed. Hiding links is cosmetic only. |
| Role source | Roles are never read from `user_metadata` or JWT claims a user can edit. |
| MFA | TOTP via Supabase Auth (`/admin/mfa`). When `site_settings.security.require_admin_mfa` is on, `current_role_name()` returns null unless the session is `aal2`, so the database refuses admin data to an aal1 session. `ADMIN_REQUIRE_MFA=true` enforces it in the app too. |
| No admin sign-up | There is no admin registration route. `/admin/login` signs out any non-staff account that signs in there. |
| Pricing | The client sends only IDs, quantities and option IDs (`checkoutSchema` is strict, so extra fields such as prices are rejected). `src/lib/pricing.ts` re-prices from database rows, validates option groups, combo slots, coupons, zones and minimums, and `create_order()` stores that result. |
| Idempotency | Each checkout attempt has a client UUID tied to a fingerprint of the cart. `orders.idempotency_key` is unique, and `create_order()` returns the existing order on retry, including under concurrent requests. |
| Coupons | `create_order()` locks the coupon row (`FOR UPDATE`) and checks the total and per-phone usage before incrementing. Cancelling an order releases the use. |
| Guest order access | The token is HMAC(`ORDER_TOKEN_SECRET`, idempotency key): 256 bits, deterministic across retries, and never stored. Only HMAC(token) is stored, and the column is excluded from the API's column grants. Order lookup by number and phone returns status only. |
| Payments | The browser success callback is not trusted on its own. `/verify` checks the signature, then fetches the payment from Razorpay and compares the amount and order. Webhooks are verified against the raw body, de-duplicated by event ID, and `record_payment()` never downgrades a paid order. A payment that arrives after cancellation is flagged for refund. Card details never touch this server. |
| Order status | Changed only through `admin_set_order_status()`, which checks the role, the allowed transition (mirrored in `src/lib/order-status.ts`) and payment state, and writes history and audit rows. Column grants stop direct status updates. |
| Rate limiting | Postgres fixed-window counters with hashed keys, used for login, sign-up, reset, order creation, quotes, tracking lookups and the contact form. It fails closed. |
| CSRF | Server Actions use Next's Origin check. `/api/orders` checks the Origin explicitly. |
| CSP | `script-src 'self' 'nonce-…' 'strict-dynamic'` plus Razorpay checkout; `frame-ancestors 'none'`; HSTS, nosniff, a referrer policy and a permissions policy. |
| CMS | Content is structured JSON validated by Zod (`src/lib/content-schemas.ts`). It contains no HTML, and links must be `/path`, `#anchor` or `https://`. Malformed stored content is hidden, not rendered. Drafts are separate from published content, and only `admin_publish_block()` publishes. |
| Uploads | The file type is sniffed from its bytes (JPEG, PNG, WebP, AVIF only; no SVG), with a 5 MB limit in the app and in the bucket. Storage write policies are admin only. |
| Secrets | `SUPABASE_SECRET_KEY`, Razorpay secrets and the token secret are read only in `server-only` modules (`src/lib/env.ts`). Nothing secret has a `NEXT_PUBLIC_` prefix. |
| Audit | Database triggers log every insert, update and delete on catalogue, offer, content, settings, role and media tables. Order status changes and refunds are logged too. No API role can write to or delete from `audit_logs`. |
| Exports | CSV cells starting with `= + - @` are prefixed so spreadsheet apps don't run them as formulas. |

## Order flow

1. The cart lives in `localStorage` (`tt-cart-v1`). `/api/quote` prices it on every change.
2. `POST /api/orders` runs these checks: same origin, rate limit, Zod validation, kitchen open, payment method enabled, account not suspended, server re-price, then `create_order()`.
3. **Cash on delivery:** the order is placed and the kitchen is notified.
4. **Online:**
   - a Razorpay order is created (or reused) for the server total;
   - checkout.js opens;
   - `/verify` confirms the payment, and the webhook confirms it again.
5. Staff move the order along the board: placed → confirmed → preparing → ready or out for delivery → delivered or collected.
6. The customer's tracking page polls `/api/orders/[number]?t=…` every 15 seconds while the order is in progress.

## Motion and accessibility

- GSAP runs through `@gsap/react` (`useGSAP`, scoped and cleaned up). Plugins are registered once in `src/components/motion/gsap.ts`: ScrollTrigger, SplitText, Flip and DrawSVG.
- Home page scenes, all scrubbed so they reverse naturally:
  - the hero's entrance and its hand-off to the next section;
  - the signature-dish reel, pinned and scrolled sideways on large screens, a swipeable row elsewhere;
  - the masala-dosa sequence, pinned on large screens, scrubbed without a pin below 1024 px;
  - opt-in section effects set with data attributes and run by `motion/home-motion.tsx`: `data-curtain`, `data-speed`, `data-aperture`, `data-read`, `data-deal`, `data-route` and `data-roll`.
- Below-the-fold scenes are built only as they come within half a screen of the viewport (`whenNear`), in idle time. Endless loops (hero garnish, plate orbit, steam) are compositor animations on `translate`, `rotate` and `opacity`, and pause while the hero is off screen. This keeps the first tap after load fast.
- Interactions: fly-to-cart (the drawer opens as the dish lands), the product sheet morphing out of the dish that opened it, Flip-animated menu filtering, a shared-element `<ViewTransition>` from menu row to dish page, animated cart lines, magnetic buttons and a cursor label on fine pointers, and the mascot reacting to the pointer and to adds.
- All dish names, prices, ingredients and images in these scenes come from product data and CMS blocks; nothing is hard-coded.
- With reduced motion, the page shows its final state, and the ingredient story becomes a "Take it apart" toggle.
- An inline script with a nonce adds `.motion` before first paint. A CSS fallback reveals content after 1.6 s if JavaScript fails.
- Calls to action are never hidden behind an animation.
- Throughout: native `<dialog>` for sheets and drawers, visible focus styles, labelled controls, `aria-live` for counts and status, and screen-reader tables behind charts.
