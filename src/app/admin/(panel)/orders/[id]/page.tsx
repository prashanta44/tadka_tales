import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireStaffPage } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatPaise } from "@/lib/money";
import { isDemoId } from "@/lib/payments/razorpay";
import { PAYMENT_LABEL, STATUS_LABEL } from "@/lib/order-status";
import { fmtDateTime, fmtTime, PAYMENT_TONE, STATUS_TONE } from "@/lib/admin/format";
import { Badge, PageHeader, Panel } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/form-bits";
import { AutoRefresh, OrderStatusButtons, PrintButton } from "@/components/admin/order-controls";
import { OrderNotesForm } from "@/components/admin/order-notes-form";
import { refundOrder } from "../actions";
import type { Fulfilment, OrderStatus, PaymentStatus } from "@/types/domain";

export const metadata = { title: "Order" };

type Address = { line1?: string; line2?: string; landmark?: string; city?: string; pincode?: string };

export default async function OrderDetail({ params }: PageProps<"/admin/orders/[id]">) {
  const user = await requireStaffPage();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const db = await createClient();
  const [{ data: o }, { data: history }, { data: payments }] = await Promise.all([
    db
      .from("orders")
      // Explicit columns: staff may not read the guest token hash, so "*" would be refused.
      .select(
        "id, order_number, user_id, status, payment_method, payment_status, fulfilment, customer_name, customer_phone, customer_email, address, delivery_instructions, subtotal_paise, discount_paise, delivery_fee_paise, tax_paise, total_paise, coupon_code, prep_minutes, eta_minutes, internal_notes, cancel_reason, created_at, order_items(name, quantity, is_veg, unit_price_paise, line_total_paise, modifiers, notes)",
      )
      .eq("id", id)
      .maybeSingle(),
    db.from("order_status_history").select("from_status, to_status, note, created_at").eq("order_id", id).order("created_at"),
    db.from("payments").select("provider, provider_order_id, provider_payment_id, provider_refund_id, amount_paise, status, failure_reason, created_at").eq("order_id", id),
  ]);
  if (!o) notFound();
  const status = o.status as OrderStatus;
  const paymentStatus = o.payment_status as PaymentStatus;
  const addr = (o.address ?? null) as Address | null;
  const canRefund = user.role !== "staff" && o.payment_method === "online" && paymentStatus === "paid" && status === "cancelled";

  return (
    <>
      <AutoRefresh seconds={30} />
      <div className="print:hidden">
        <Link href="/admin/orders" className="text-sm underline">
          ← Orders
        </Link>
        <PageHeader
          title={`Order ${o.order_number}`}
          description={`Placed ${fmtDateTime(o.created_at)}`}
          actions={<PrintButton />}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3 print:hidden">
        <div className="space-y-4 lg:col-span-2">
          <Panel title="Status">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>
              <Badge tone={PAYMENT_TONE[paymentStatus]}>{PAYMENT_LABEL[paymentStatus]}</Badge>
              <span className="text-sm text-neutral-600">
                {o.payment_method === "cod" ? "Cash on delivery" : "Paid online"} · {o.fulfilment === "delivery" ? "Delivery" : "Pickup"}
              </span>
            </div>
            {o.payment_method === "online" && paymentStatus === "pending" && status === "placed" && (
              <p className="mb-3 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">Waiting for online payment. You can accept the order once it&apos;s paid.</p>
            )}
            <OrderStatusButtons orderId={o.id} status={status} fulfilment={o.fulfilment as Fulfilment} />
            {o.cancel_reason && <p className="mt-3 text-sm">Cancel reason: {o.cancel_reason}</p>}
            {canRefund && (
              <div className="mt-4 border-t border-neutral-200 pt-4">
                <p className="mb-2 text-sm">This cancelled order was paid online. Refund the full {formatPaise(o.total_paise)} to the customer.</p>
                <ConfirmButton action={refundOrder} fields={{ orderId: o.id }} label="Refund in full" confirm={`Refund ${formatPaise(o.total_paise)} for ${o.order_number}?`} />
              </div>
            )}
          </Panel>

          <Panel title="Items">
            <ul className="divide-y divide-neutral-100">
              {o.order_items.map((i: { name: string; quantity: number; is_veg: boolean; line_total_paise: number; modifiers: { group: string; name: string }[]; notes: string | null }, n: number) => (
                <li key={n} className="flex gap-3 py-2 text-sm">
                  <span className={`mt-1 h-3 w-3 shrink-0 border-2 ${i.is_veg ? "border-emerald-700" : "border-red-700"}`} aria-label={i.is_veg ? "Veg" : "Non-veg"} />
                  <div className="flex-1">
                    <p className="font-semibold">
                      {i.quantity} × {i.name}
                    </p>
                    {i.modifiers.length > 0 && <p className="text-neutral-600">{i.modifiers.map((m) => `${m.group}: ${m.name}`).join(" · ")}</p>}
                    {i.notes && <p className="text-amber-800">Note: {i.notes}</p>}
                  </div>
                  <span className="tabular-nums">{formatPaise(i.line_total_paise)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1 border-t border-neutral-200 pt-3 text-sm">
              {[
                ["Subtotal", formatPaise(o.subtotal_paise)],
                ...(o.discount_paise ? [[`Discount${o.coupon_code ? ` (${o.coupon_code})` : ""}`, `−${formatPaise(o.discount_paise)}`]] : []),
                ["Delivery", formatPaise(o.delivery_fee_paise)],
                ["Tax", formatPaise(o.tax_paise)],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between">
                  <dt className="text-neutral-600">{k}</dt>
                  <dd className="tabular-nums">{v}</dd>
                </div>
              ))}
              <div className="flex justify-between text-base font-bold">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatPaise(o.total_paise)}</dd>
              </div>
            </dl>
          </Panel>

          <Panel title="Kitchen notes">
            <OrderNotesForm orderId={o.id} notes={o.internal_notes ?? ""} prep={o.prep_minutes} eta={o.eta_minutes} />
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title="Customer">
            <p className="font-semibold">{o.customer_name}</p>
            <p className="text-sm">
              <a href={`tel:+91${o.customer_phone}`} className="underline">
                +91 {o.customer_phone}
              </a>
            </p>
            {o.customer_email && <p className="text-sm text-neutral-600">{o.customer_email}</p>}
            {addr && (
              <p className="mt-2 text-sm">
                {[addr.line1, addr.line2, addr.landmark, addr.city, addr.pincode].filter(Boolean).join(", ")}
              </p>
            )}
            {o.delivery_instructions && <p className="mt-2 rounded bg-amber-50 p-2 text-sm">“{o.delivery_instructions}”</p>}
            {!o.user_id && <p className="mt-2 text-xs text-neutral-500">Guest checkout</p>}
          </Panel>

          <Panel title="History">
            <ol className="space-y-2 text-sm">
              {(history ?? []).map((h, n) => (
                <li key={n}>
                  <span className="font-semibold">{STATUS_LABEL[h.to_status as OrderStatus]}</span> <span className="text-neutral-500">{fmtTime(h.created_at)}</span>
                  {h.note && <span className="block text-neutral-600">{h.note}</span>}
                </li>
              ))}
            </ol>
          </Panel>

          <Panel title="Payments">
            {(payments ?? []).map((p, n) => (
              <div key={n} className="text-sm">
                <p>
                  {p.provider === "cod" ? "Cash" : isDemoId(p.provider_order_id) ? "Demo payment (no real money)" : "Razorpay"} · {formatPaise(p.amount_paise)} · <Badge tone={PAYMENT_TONE[p.status as PaymentStatus]}>{PAYMENT_LABEL[p.status as PaymentStatus]}</Badge>
                </p>
                {p.provider_payment_id && <p className="break-all text-xs text-neutral-500">Payment {p.provider_payment_id}</p>}
                {p.provider_refund_id && <p className="break-all text-xs text-neutral-500">Refund {p.provider_refund_id}</p>}
                {p.failure_reason && <p className="text-xs text-red-700">{p.failure_reason}</p>}
              </div>
            ))}
          </Panel>
        </div>
      </div>

      {/* Kitchen ticket, printed on a narrow thermal printer or A4. */}
      <div className="hidden font-mono text-[13px] text-black print:block">
        <p className="text-lg font-bold">{o.order_number}</p>
        <p>{fmtDateTime(o.created_at)}</p>
        <p>
          {o.fulfilment === "delivery" ? "DELIVERY" : "PICKUP"} · {o.payment_method === "cod" ? `CASH DUE ${formatPaise(o.total_paise)}` : "PAID ONLINE"}
        </p>
        <hr className="my-2 border-black" />
        {o.order_items.map((i: { name: string; quantity: number; modifiers: { name: string }[]; notes: string | null }, n: number) => (
          <div key={n} className="mb-1">
            <p className="font-bold">
              {i.quantity} x {i.name}
            </p>
            {i.modifiers.map((m, k) => (
              <p key={k}>  - {m.name}</p>
            ))}
            {i.notes && <p>  NOTE: {i.notes}</p>}
          </div>
        ))}
        <hr className="my-2 border-black" />
        <p>{o.customer_name} · {o.customer_phone}</p>
        {addr && <p>{[addr.line1, addr.line2, addr.landmark, addr.pincode].filter(Boolean).join(", ")}</p>}
        {o.delivery_instructions && <p>“{o.delivery_instructions}”</p>}
      </div>
    </>
  );
}
