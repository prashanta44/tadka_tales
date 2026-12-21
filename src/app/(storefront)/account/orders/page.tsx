import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { formatPaise } from "@/lib/money";
import { STATUS_LABEL } from "@/lib/order-status";
import type { OrderStatus } from "@/types/domain";
import { ReorderButton, type ReorderItem } from "./reorder-button";

export const metadata: Metadata = { title: "Your orders", robots: { index: false } };

export default async function OrdersPage() {
  const user = (await getSessionUser())!;
  const db = await createClient();
  const { data: orders } = await db
    .from("orders")
    .select("order_number, status, total_paise, created_at, fulfilment, order_items(name, quantity, product_id, combo_id, is_veg, modifiers, notes)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (!orders?.length) {
    return (
      <div className="py-16 text-center">
        <p className="font-display text-3xl font-bold">No orders yet</p>
        <Link href="/menu" className="btn btn-turmeric mt-6">
          Order something
        </Link>
      </div>
    );
  }
  return (
    <ul className="mt-6 divide-y-2 divide-charcoal/15">
      {orders.map((o) => (
        <li key={o.order_number} className="flex flex-wrap items-center gap-4 py-5">
          <div className="min-w-0 flex-1">
            <p className="font-display text-xl font-bold">
              <Link href={`/orders/${o.order_number}`} className="hover:text-chilli">
                {o.order_number}
              </Link>
              <span className="ml-3 rounded-full bg-cream-deep px-2.5 py-0.5 font-sans text-sm font-semibold">{STATUS_LABEL[o.status as OrderStatus]}</span>
            </p>
            <p className="text-sm text-ink-soft">
              {new Date(o.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })} ·{" "}
              {o.order_items.map((i) => `${i.quantity} × ${i.name}`).join(", ")}
            </p>
          </div>
          <span className="font-bold">{formatPaise(o.total_paise)}</span>
          <ReorderButton items={o.order_items as ReorderItem[]} />
        </li>
      ))}
    </ul>
  );
}
