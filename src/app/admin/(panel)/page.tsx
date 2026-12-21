import Link from "next/link";
import { requireStaffPage } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getSettings } from "@/lib/data/site";
import { kitchenState } from "@/lib/hours";
import { formatPaise } from "@/lib/money";
import { STATUS_LABEL } from "@/lib/order-status";
import { addDays, istDayStart, minutesAgo, STATUS_TONE, todayIst } from "@/lib/admin/format";
import { Badge, PageHeader, Panel, Stat } from "@/components/admin/ui";
import { AutoRefresh } from "@/components/admin/order-controls";
import { BarList } from "@/components/admin/charts";
import type { OrderStatus } from "@/types/domain";

export const metadata = { title: "Dashboard" };

interface Report {
  total_orders: number;
  active_orders: number;
  completed_orders: number;
  cancelled_orders: number;
  revenue_paise: number;
  avg_order_paise: number;
  top_products: { name: string; quantity: number; revenue_paise: number }[];
}

export default async function Dashboard() {
  const user = await requireStaffPage();
  const db = await createClient();
  const today = todayIst();
  const isAdmin = user.role !== "staff";

  const [{ data: live }, report, settings, { count: lowStock }, { count: enquiries }] = await Promise.all([
    db
      .from("orders")
      .select("id, order_number, status, customer_name, total_paise, created_at, fulfilment")
      .in("status", ["placed", "confirmed", "preparing", "ready", "out_for_delivery"])
      .order("created_at")
      .limit(50),
    isAdmin ? db.rpc("admin_report", { p_from: istDayStart(today), p_to: istDayStart(addDays(today, 1)) }) : Promise.resolve({ data: null }),
    getSettings(),
    db.from("products").select("id", { count: "exact", head: true }).eq("is_available", false).is("archived_at", null),
    db.from("contact_enquiries").select("id", { count: "exact", head: true }).eq("status", "new"),
  ]);
  const r = report.data as Report | null;
  const orders = live ?? [];
  const waiting = orders.filter((o) => o.status === "placed");
  const kitchen = kitchenState(settings.hours, settings.ordering, new Date());

  return (
    <>
      <AutoRefresh seconds={30} />
      <PageHeader
        title="Today"
        description={kitchen.open ? `The kitchen is taking orders. ${kitchen.message}` : `Not taking orders right now. ${kitchen.message}`}
      />

      {waiting.length > 0 && (
        <Link href="/admin/orders" className="mb-4 flex items-center justify-between rounded-lg border-2 border-amber-400 bg-amber-50 px-4 py-3 font-semibold text-amber-950">
          {waiting.length} new {waiting.length === 1 ? "order is" : "orders are"} waiting to be accepted
          <span className="underline">Open kitchen board</span>
        </Link>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Live orders" value={orders.length} hint={`${waiting.length} waiting`} />
        {r ? (
          <>
            <Stat label="Orders today" value={r.total_orders} hint={`${r.completed_orders} completed, ${r.cancelled_orders} cancelled`} />
            <Stat label="Revenue today" value={formatPaise(r.revenue_paise)} hint="Paid and delivered or collected" />
            <Stat label="Average order" value={r.avg_order_paise ? formatPaise(r.avg_order_paise) : "—"} />
          </>
        ) : (
          <>
            <Stat label="Dishes switched off" value={lowStock ?? 0} />
            <Stat label="New enquiries" value={enquiries ?? 0} />
          </>
        )}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel title="In the kitchen" className="lg:col-span-2" actions={<Link href="/admin/orders" className="text-sm underline">All live orders</Link>}>
          {orders.length ? (
            <ul className="divide-y divide-neutral-100">
              {orders.slice(0, 12).map((o) => (
                <li key={o.id} className="flex items-center gap-3 py-2 text-sm">
                  <Link href={`/admin/orders/${o.id}`} className="w-20 font-semibold underline-offset-2 hover:underline">
                    {o.order_number}
                  </Link>
                  <span className="flex-1 truncate">
                    {o.customer_name} · {o.fulfilment === "delivery" ? "Delivery" : "Pickup"}
                  </span>
                  <span className="text-xs text-neutral-500">{minutesAgo(o.created_at)}</span>
                  <Badge tone={STATUS_TONE[o.status as OrderStatus]}>{STATUS_LABEL[o.status as OrderStatus]}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm text-neutral-500">No live orders. New orders appear here automatically.</p>
          )}
        </Panel>
        <div className="space-y-4">
          {r && (
            <Panel title="Best sellers today">
              {r.top_products.length ? (
                <BarList items={r.top_products.slice(0, 5).map((p) => ({ label: p.name, value: p.quantity, display: `${p.quantity}` }))} />
              ) : (
                <p className="text-sm text-neutral-500">Nothing completed yet today.</p>
              )}
            </Panel>
          )}
          <Panel title="Needs attention">
            <ul className="space-y-2 text-sm">
              <li>
                <Link href={isAdmin ? "/admin/products?filter=unavailable" : "/admin/orders"} className="underline">
                  {lowStock ?? 0} dishes switched off
                </Link>
              </li>
              <li>{enquiries ?? 0} unanswered contact messages</li>
              {settings.ordering.temporarily_closed && <li className="font-semibold text-red-700">Ordering is paused in Delivery &amp; hours.</li>}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}
