import { NextResponse } from "next/server";
import { checkStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { addDays, fmtDateTime, istDayStart, toCsv, todayIst } from "@/lib/admin/format";
import type { OrderStatus, PaymentStatus } from "@/types/domain";

/** CSV export of orders. Admin only; runs with the user's session so RLS applies. */
export async function GET(request: Request) {
  const auth = await checkStaff("admin");
  if (!auth.ok) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const sp = new URL(request.url).searchParams;
  const db = await createClient();
  let q = db
    .from("orders")
    .select("order_number, created_at, status, payment_method, payment_status, fulfilment, customer_name, customer_phone, subtotal_paise, discount_paise, delivery_fee_paise, tax_paise, total_paise, coupon_code")
    .order("created_at", { ascending: false })
    .limit(5000);
  const status = sp.get("status");
  const payment = sp.get("payment");
  const from = sp.get("from") ?? "";
  const to = sp.get("to") ?? "";
  if (status) q = q.eq("status", status as OrderStatus);
  if (payment) q = q.eq("payment_status", payment as PaymentStatus);
  if (/^\d{4}-\d{2}-\d{2}$/.test(from)) q = q.gte("created_at", istDayStart(from));
  if (/^\d{4}-\d{2}-\d{2}$/.test(to)) q = q.lt("created_at", istDayStart(addDays(to, 1)));
  const { data, error } = await q;
  if (error) return NextResponse.json({ error: "Export failed" }, { status: 500 });

  const rupees = (p: number) => (p / 100).toFixed(2);
  const csv = toCsv([
    ["Order", "Placed (IST)", "Status", "Payment method", "Payment status", "Type", "Customer", "Phone", "Subtotal", "Discount", "Delivery", "Tax", "Total", "Coupon"],
    ...(data ?? []).map((o) => [
      o.order_number,
      fmtDateTime(o.created_at),
      o.status,
      o.payment_method,
      o.payment_status,
      o.fulfilment,
      o.customer_name,
      o.customer_phone,
      rupees(o.subtotal_paise),
      rupees(o.discount_paise),
      rupees(o.delivery_fee_paise),
      rupees(o.tax_paise),
      rupees(o.total_paise),
      o.coupon_code,
    ]),
  ]);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="orders-${todayIst()}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
