import Link from "next/link";
import { requireStaffPage } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatPaise } from "@/lib/money";
import { fmtDate } from "@/lib/admin/format";
import { Badge, PageHeader, Panel } from "@/components/admin/ui";
import { InlineAction } from "@/components/admin/form-bits";
import { CouponForm, type CouponValues } from "./coupon-form";
import { toggleCoupon } from "./actions";

export const metadata = { title: "Offers & coupons" };

// Rendered per request (this page reads the session), so comparing with the current time is intended.
const isPast = (iso: string) => new Date(iso).getTime() < Date.now();

function summary(c: CouponValues) {
  const what = c.discount_type === "percent" ? `${c.discount_value}% off` : c.discount_type === "fixed" ? `${formatPaise(c.discount_value)} off` : "Free delivery";
  const min = c.min_order_paise ? ` over ${formatPaise(c.min_order_paise)}` : "";
  return what + min;
}

export default async function OffersPage() {
  await requireStaffPage("admin");
  const db = await createClient();
  const [{ data: coupons }, { data: products }] = await Promise.all([
    db.from("coupons").select("*").order("created_at", { ascending: false }),
    db.from("products").select("id, name").is("archived_at", null).order("name"),
  ]);
  return (
    <>
      <PageHeader title="Offers & coupons" description="Discount codes customers enter in the cart. To change the offer cards on the homepage, edit the Offers block in Website content." actions={<Link href="/admin/content/home.offers" className="text-sm underline">Edit homepage offers</Link>} />
      <div className="space-y-4">
        {(coupons ?? []).map((c: CouponValues & { used_count: number }) => {
          const expired = c.ends_at && isPast(c.ends_at);
          const exhausted = c.usage_limit != null && c.used_count >= c.usage_limit;
          return (
            <Panel
              key={c.id}
              title={`${c.code} · ${summary(c)}`}
              actions={
                <div className="flex items-center gap-2">
                  {expired ? <Badge tone="neutral">Expired</Badge> : exhausted ? <Badge tone="neutral">Used up</Badge> : c.is_active ? <Badge tone="green">Live</Badge> : <Badge>Paused</Badge>}
                  <span className="text-xs text-neutral-600">
                    Used {c.used_count}
                    {c.usage_limit ? ` of ${c.usage_limit}` : ""} times{c.ends_at ? ` · ends ${fmtDate(new Date(new Date(c.ends_at).getTime() - 1).toISOString())}` : ""}
                  </span>
                  <InlineAction action={toggleCoupon} fields={{ id: c.id, value: String(!c.is_active) }} label={c.is_active ? "Pause" : "Activate"} />
                </div>
              }
            >
              <details>
                <summary className="cursor-pointer text-sm font-medium">Edit</summary>
                <div className="mt-3">
                  <CouponForm initial={c} products={products ?? []} />
                </div>
              </details>
            </Panel>
          );
        })}
        <Panel title="New coupon">
          <CouponForm products={products ?? []} />
        </Panel>
      </div>
    </>
  );
}
