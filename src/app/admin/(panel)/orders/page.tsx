import Link from "next/link";
import { requireStaffPage } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatPaise } from "@/lib/money";
import { PAYMENT_LABEL, STATUS_LABEL } from "@/lib/order-status";
import { fmtDateTime, istDayStart, addDays, minutesAgo, PAYMENT_TONE, STATUS_TONE } from "@/lib/admin/format";
import { Badge, PageHeader, Pager, Table, btnSecondary, inputCls, td } from "@/components/admin/ui";
import { AutoRefresh, OrderStatusButtons } from "@/components/admin/order-controls";
import type { Fulfilment, OrderStatus, PaymentStatus } from "@/types/domain";

export const metadata = { title: "Orders" };
const PAGE = 30;
const ACTIVE: OrderStatus[] = ["placed", "confirmed", "preparing", "ready", "out_for_delivery"];

type Row = {
  id: string;
  order_number: string;
  status: OrderStatus;
  payment_status: PaymentStatus;
  payment_method: string;
  fulfilment: Fulfilment;
  customer_name: string;
  customer_phone: string;
  total_paise: number;
  created_at: string;
  order_items: { name: string; quantity: number }[];
};

export default async function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  await requireStaffPage();
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const view = one("view") === "list" ? "list" : "board";
  const status = one("status");
  const payment = one("payment");
  const q = one("q").trim();
  const from = one("from");
  const to = one("to");
  const page = Math.max(1, Number(one("page")) || 1);

  const db = await createClient();
  let query = db
    .from("orders")
    .select("id, order_number, status, payment_status, payment_method, fulfilment, customer_name, customer_phone, total_paise, created_at, order_items(name, quantity)");

  if (view === "board") query = query.in("status", ACTIVE).order("created_at", { ascending: true }).limit(200);
  else {
    if (status) query = query.eq("status", status as OrderStatus);
    if (payment) query = query.eq("payment_status", payment as PaymentStatus);
    if (/^\d{4}-\d{2}-\d{2}$/.test(from)) query = query.gte("created_at", istDayStart(from));
    if (/^\d{4}-\d{2}-\d{2}$/.test(to)) query = query.lt("created_at", istDayStart(addDays(to, 1)));
    if (q) {
      const safe = q.replace(/[^A-Za-z0-9 ]/g, "").slice(0, 40);
      if (safe) query = query.or(`order_number.ilike.%${safe}%,customer_name.ilike.%${safe}%,customer_phone.ilike.%${safe}%`);
    }
    query = query.order("created_at", { ascending: false }).range((page - 1) * PAGE, page * PAGE);
  }
  const { data } = await query;
  const rows = (data ?? []) as Row[];
  const exportQs = new URLSearchParams(Object.entries({ status, payment, q, from, to }).filter(([, v]) => v)).toString();

  return (
    <>
      <AutoRefresh seconds={20} />
      <PageHeader
        title="Orders"
        description={view === "board" ? "Live orders, oldest first. Refreshes every 20 seconds." : "Search and filter all orders."}
        actions={
          <>
            <Link href="/admin/orders" className={btnSecondary} aria-current={view === "board" ? "page" : undefined}>
              Kitchen board
            </Link>
            <Link href="/admin/orders?view=list" className={btnSecondary} aria-current={view === "list" ? "page" : undefined}>
              All orders
            </Link>
            <a href={`/admin/orders/export?${exportQs}`} className={btnSecondary}>
              Export CSV
            </a>
          </>
        }
      />

      {view === "board" ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {ACTIVE.map((s) => {
            const col = rows.filter((r) => r.status === s);
            return (
              <section key={s} aria-labelledby={`col-${s}`} className="rounded-lg bg-neutral-200/60 p-2">
                <h2 id={`col-${s}`} className="flex items-center justify-between px-1 pb-2 font-sans text-sm font-bold tracking-normal [font-variation-settings:'wdth'_100]">
                  {STATUS_LABEL[s]} <span className="rounded bg-white px-1.5 text-xs">{col.length}</span>
                </h2>
                <ul className="space-y-2">
                  {col.map((o) => (
                    <li key={o.id} className={`rounded-md border bg-white p-3 text-sm ${s === "placed" ? "border-amber-400" : "border-neutral-200"}`}>
                      <div className="flex items-center justify-between gap-2">
                        <Link href={`/admin/orders/${o.id}`} className="font-bold underline-offset-2 hover:underline">
                          {o.order_number}
                        </Link>
                        <span className="text-xs text-neutral-500">{minutesAgo(o.created_at)}</span>
                      </div>
                      <p className="mt-1 text-neutral-700">
                        {o.customer_name} · {o.fulfilment === "delivery" ? "Delivery" : "Pickup"}
                      </p>
                      <ul className="mt-1 text-xs text-neutral-600">
                        {o.order_items.map((i, n) => (
                          <li key={n}>
                            {i.quantity} × {i.name}
                          </li>
                        ))}
                      </ul>
                      <div className="mt-2 flex items-center gap-2">
                        <span className="font-semibold">{formatPaise(o.total_paise)}</span>
                        <Badge tone={PAYMENT_TONE[o.payment_status]}>{o.payment_method === "cod" && o.payment_status === "pending" ? "Cash due" : PAYMENT_LABEL[o.payment_status]}</Badge>
                      </div>
                      <div className="mt-2">
                        <OrderStatusButtons orderId={o.id} status={o.status} fulfilment={o.fulfilment} compact />
                      </div>
                    </li>
                  ))}
                  {!col.length && <li className="px-1 py-4 text-center text-xs text-neutral-500">None</li>}
                </ul>
              </section>
            );
          })}
        </div>
      ) : (
        <>
          <form className="mb-4 grid gap-2 rounded-lg border border-neutral-200 bg-white p-3 sm:grid-cols-2 lg:grid-cols-6" role="search">
            <input type="hidden" name="view" value="list" />
            <input name="q" defaultValue={q} placeholder="Order no., name or phone" aria-label="Search orders" className={`${inputCls} lg:col-span-2`} />
            <select name="status" defaultValue={status} aria-label="Status" className={inputCls}>
              <option value="">Any status</option>
              {Object.entries(STATUS_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <select name="payment" defaultValue={payment} aria-label="Payment" className={inputCls}>
              <option value="">Any payment</option>
              {Object.entries(PAYMENT_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <input type="date" name="from" defaultValue={from} aria-label="From date" className={inputCls} />
            <div className="flex gap-2">
              <input type="date" name="to" defaultValue={to} aria-label="To date" className={inputCls} />
              <button className={btnSecondary}>Filter</button>
            </div>
          </form>
          <Table head={["Order", "Placed", "Customer", "Type", "Total", "Payment", "Status"]} empty={!rows.length}>
            {rows.slice(0, PAGE).map((o) => (
              <tr key={o.id} className="hover:bg-neutral-50">
                <td className={td}>
                  <Link href={`/admin/orders/${o.id}`} className="font-semibold underline-offset-2 hover:underline">
                    {o.order_number}
                  </Link>
                </td>
                <td className={td}>{fmtDateTime(o.created_at)}</td>
                <td className={td}>
                  {o.customer_name}
                  <span className="block text-xs text-neutral-500">{o.customer_phone}</span>
                </td>
                <td className={td}>{o.fulfilment === "delivery" ? "Delivery" : "Pickup"}</td>
                <td className={`${td} tabular-nums`}>{formatPaise(o.total_paise)}</td>
                <td className={td}>
                  <Badge tone={PAYMENT_TONE[o.payment_status]}>{PAYMENT_LABEL[o.payment_status]}</Badge>
                  <span className="ml-1 text-xs text-neutral-500">{o.payment_method === "cod" ? "COD" : "Online"}</span>
                </td>
                <td className={td}>
                  <Badge tone={STATUS_TONE[o.status]}>{STATUS_LABEL[o.status]}</Badge>
                </td>
              </tr>
            ))}
          </Table>
          <Pager page={page} hasNext={rows.length > PAGE} base={`/admin/orders?${new URLSearchParams({ view: "list", ...Object.fromEntries(Object.entries({ status, payment, q, from, to }).filter(([, v]) => v)) })}`} />
        </>
      )}
    </>
  );
}
