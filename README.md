# Tadka Tales

*Big flavours. Bigger cravings.*

This is the ordering site and kitchen admin for a single Indian food-delivery kitchen serving North and South Indian dishes. It is built with Next.js 16 (App Router), TypeScript, Tailwind CSS 4, GSAP, Supabase (Postgres, Auth, Storage, RLS), Zod and Razorpay (test mode).

> **Sample content.** The 30 dishes, prices, coupons, delivery PIN codes, brand story and policies in `supabase/seed.sql` are placeholders. Replace them in the admin before launch. Have the legal pages reviewed by someone qualified.
> Dish pictures are original SVG illustrations. Upload your own photography through **Admin → Products** or **Media library** to replace them.

## What's included

**Customers**
- Home page with 9 CMS-driven sections:
  - interactive hero
  - category strip
  - signature dishes
  - scroll-driven masala-dosa "exploded view"
  - build-your-meal combo
  - offers
  - story
  - how it works
  - the Mirchi mascot
- Menu with search, category, cuisine, veg and spice filters, plus a page for each dish.
- Cart drawer and cart page, with customisations and a coupon field.
- Checkout:
  - delivery or pickup
  - guest checkout or saved addresses
  - cash on delivery or Razorpay
- Order confirmation and live tracking, which polls for updates. Guests use a secret link. There is also a lookup by order number and phone.
- Account pages: sign up, sign in, password reset, profile, addresses, order history and reorder.
- About, Contact (with spam protection), FAQ and legal pages, plus a sitemap, robots rules and JSON-LD.

**Kitchen admin (`/admin`)**

| Area | What it does |
| --- | --- |
| Dashboard | Live orders, today's figures and items needing attention |
| Orders | Kitchen board, searchable list, status changes, notes, prep and ETA, printable ticket, refunds, CSV export |
| Products | Create, duplicate, archive, mark available or featured, upload a photo, pick an illustration, link option groups |
| Categories / Customisations / Meal combos | Full CRUD, ordering, availability |
| Offers & coupons | Percent, fixed and free-delivery coupons; limits, dates, per-customer caps, dish restrictions |
| Customers | Search, suspend, CSV export, contact messages |
| Website content | Structured editor for every block, with draft, preview, publish, version history, and block order and visibility |
| Media library | Validated image uploads (type checked from file bytes, 5 MB cap), alt text; deletion is blocked while an image is in use |
| Delivery & hours | Zones, fees, minimum order, tax, payment options, pause switch, weekly hours |
| Analytics | Date ranges, revenue and orders by day, best sellers, categories, coupons, cancellations, CSV |
| Settings | Brand, contact, SEO, social, admin MFA policy (owner only) |
| Audit log | Read-only record of every administrative change |

Roles:
- **staff**: dashboard and orders only.
- **admin**: everything except security policy.
- **owner**: everything.

## Run it locally

Prerequisites:
- Node.js 20 or later (developed on 26).
- Docker Desktop, for the local Supabase stack. On Windows, Docker needs WSL 2: run `wsl --install` in an elevated terminal, reboot, then start Docker Desktop.

```bash
npm install
npx supabase start          # starts Postgres, Auth, Storage locally; prints the keys
npx supabase db reset       # applies migrations + loads the sample data
cp .env.example .env.local  # then fill in the values printed by `npx supabase status`
npm run dev                 # http://localhost:3000
```

Fill these in `.env.local`:
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: the anon or publishable key.
- `SUPABASE_SECRET_KEY`: the service-role or secret key. This is **server only**.
- `ORDER_TOKEN_SECRET`: any long random string, for example from `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
- Razorpay test keys (optional). Without them, `DEMO_PAYMENTS=true` turns on a **demo checkout**: customers who pick "Pay online" see a simulated payment sheet (UPI, card or net banking, plus a "simulate a failed payment" option), and no money moves. The order is marked paid with a `demo_` payment id, and admins can cancel and refund it like a real one. Once real keys are set, demo mode is ignored. With neither, online payment is hidden.
- Resend key (optional). Without it, order confirmations and kitchen alerts aren't sent, but every one is recorded in **Admin → Emails** so you can read what would have gone out.

Locally, auth emails (confirmations, password resets) aren't sent. They are caught by the local mail viewer, whose URL `npx supabase status` prints.

On a PC with 8 GB of RAM or less, start Supabase without the services the site doesn't use. The full stack can starve the machine and make pages very slow:

```bash
npx supabase start -x studio,logflare,vector,imgproxy,edge-runtime,postgres-meta
```

## Create the first admin

No one can sign up as an admin: there is no admin registration page, and roles are never read from user-editable metadata. Roles are granted only by this server-side script, which uses the service-role key:

```bash
npm run admin:grant -- --email you@yourdomain.com --role owner
npm run admin:grant -- --email cook@yourdomain.com --role staff
npm run admin:list
npm run admin:revoke -- --email cook@yourdomain.com
```

If the account doesn't exist, the script creates it and prints a temporary password **once**. Then:
1. Sign in at `/admin/login`.
2. Change the password with "Forgot password".
3. Set up an authenticator app at `/admin/mfa`.
4. Owners can require MFA for every staff account in **Settings → Admin security**. Setting `ADMIN_REQUIRE_MFA=true` also enforces it at the app layer.

## Tests

```bash
npm run lint
npm run typecheck
npm test            # Vitest unit + security tests (pricing, coupons, combos, hours, status rules, validation, CMS link safety, tokens, payment signatures, upload sniffing, CSV injection)
npm run test:e2e    # Playwright: storefront, demo checkout, admin and HTTP security checks (needs the local stack running)
```

Some e2e checks run only when you give them what they need:
- the database checks need `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the shell;
- the admin checks need an owner account in `E2E_ADMIN_EMAIL` and `E2E_ADMIN_PASSWORD`;
- the demo checkout tests place real orders, so the kitchen must be open.

The order-placing and admin tests run on the desktop project only, to stay inside the checkout and admin-login rate limits (10 orders and 5 admin sign-ins per IP per 10–15 minutes). For stable timings, test against `npm run build` and `npx next start` with `E2E_BASE_URL=http://localhost:3000`.

## Deploy (Vercel + Supabase)

1. Create a Supabase project for this site. Don't reuse an unrelated project.
2. Link it and push the schema with `npx supabase link --project-ref <ref>` then `npx supabase db push`. **Don't load `seed.sql` into production** unless you want the sample menu. If you do load it, edit it first.
3. In Supabase Auth:
   - set the Site URL and redirect URLs to your domain (`https://yourdomain/**`);
   - enable TOTP MFA;
   - configure SMTP for real emails.
4. In Vercel, import the repo and add every variable from `.env.example`. Mark these as **sensitive** and don't give them a `NEXT_PUBLIC_` prefix:
   - `SUPABASE_SECRET_KEY`
   - `RAZORPAY_KEY_SECRET`
   - `RAZORPAY_WEBHOOK_SECRET`
   - `ORDER_TOKEN_SECRET`
   - `RESEND_API_KEY`
5. In the Razorpay dashboard (test mode first), add the webhook `https://yourdomain/api/payments/razorpay/webhook` for `payment.captured`, `payment.failed` and `refund.processed`, using the same webhook secret.
6. Run `npm run admin:grant` against production from a trusted machine, with production env values in your shell. Don't commit them.
7. Before going live:
   - switch to live Razorpay keys only after an end-to-end test order and refund in test mode;
   - set `DEMO_PAYMENTS=false` (or remove it) if the site goes live without Razorpay keys. Otherwise anyone could "pay" with the demo checkout;
   - set `ADMIN_REQUIRE_MFA=true`;
   - replace all sample content.

See [ARCHITECTURE.md](ARCHITECTURE.md) for how security, pricing and payments work, and [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) for status and known gaps.
