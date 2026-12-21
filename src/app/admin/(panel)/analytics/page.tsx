import Link from "next/link";
import { requireStaffPage } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatPaise } from "@/lib/money";
import { addDays, istDayStart, todayIst } from "@/lib/admin/format";
import { PageHeader, Panel, Stat, Table, btnSecondary, inputCls, td } from "@/components/admin/ui";
import { BarList, DailyColumns } from "@/components/admin/charts";

export const metadata = { title: "Analytics" };

interface Report {
  total_orders: number;
  active_orders: number;
  completed_orders: number;
  cancelled_orders: number;
  revenue_paise: number;
  avg_order_paise: number;
  daily: { day: string; orders: number; revenue_paise: number }[];
  top_products: { name: string; quantity: number; revenue_paise: number }[];
  by_category: { category: string; revenue_paise: number }[];
  payment_methods: { method: string; orders: number }[];
  coupons: { code: string; uses: number; discount_paise: number }[];
  cancellations: { reason: string; orders: number }[];
}

const isDay = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** Fills days with no orders so the chart shows gaps honestly. */
function fillDays(from: string, to: string, rows: Report["daily"]) {
  const map = new Map(rows.map((r) => [r.day, r]));
  const out: Report["daily"] = [];
  for (let d = from; d <= to && out.length < 400; d = addDays(d, 1)) out.push(map.get(d) ?? { day: d, orders: 0, revenue_paise: 0 });
  return out;
}

export default async function AnalyticsPage({ searchParams }: PageProps<"/admin/analytics">) {
  await requireStaffPage("admin");
  const sp = await searchParams;
  const today = todayIst();
  const range = typeof sp.range === "string" ? sp.range : "30";
  let from = addDays(today, -29);
  let to = today;
  if (["7", "30", "90"].includes(range)) from = addDays(today, -(Number(range) - 1));
  if (range === "custom" && isDay(sp.from) && isDay(sp.to) && sp.from <= sp.to) {
    from = sp.from;
    to = sp.to;
  }
  const db = await createClient();
  const { data, error } = await db.rpc("admin_report", { p_from: istDayStart(from), p_to: istDayStart(addDays(to, 1)) });
  const r = data as Report | null;
  const days = r ? fillDays(from, to, r.daily) : [];
  const completionRate = r && r.total_orders ? Math.round((r.completed_orders / r.total_orders) * 100) : 0;

  return (
    <>
      <PageHeader
        title="Analytics"
        description={`${from} to ${to} (India time). Revenue counts paid orders that were delivered or collected.`}
        actions={
          <a href={`/admin/analytics/export?from=${from}&to=${to}`} className={btnSecondary}>
            Export CSV
          </a>
        }
      />
      <form className="mb-4 flex flex-wrap items-end gap-2 rounded-lg border border-neutral-200 bg-white p-3">
        {(["7", "30", "90"] as const).map((d) => (
          <Link key={d} href={`/admin/analytics?range=${d}`} className={btnSecondary} aria-current={range === d ? "page" : undefined}>
            Last {d} days
          </Link>
        ))}
        <input type="hidden" name="range" value="custom" />
        <label className="text-xs font-medium">
          From
          <input type="date" name="from" defaultValue={from} className={`${inputCls} mt-1`} />
        </label>
        <label className="text-xs font-medium">
          To
          <input type="date" name="to" defaultValue={to} max={today} className={`${inputCls} mt-1`} />
        </label>
        <button className={btnSecondary}>Apply</button>
      </form>

      {error || !r ? (
        <p className="text-sm text-red-700">Couldn&apos;t load the report.</p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Revenue" value={formatPaise(r.revenue_paise)} />
            <Stat label="Orders" value={r.total_orders} hint={`${r.completed_orders} completed · ${r.cancelled_orders} cancelled`} />
            <Stat label="Average order" value={r.avg_order_paise ? formatPaise(r.avg_order_paise) : "—"} />
            <Stat label="Completion rate" value={`${completionRate}%`} hint={`${r.active_orders} still in progress`} />
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <Panel title="Revenue by day">
              <DailyColumns days={days.map((d) => ({ day: d.day, value: d.revenue_paise }))} format={formatPaise} />
            </Panel>
            <Panel title="Orders by day">
              <DailyColumns days={days.map((d) => ({ day: d.day, value: d.orders }))} format={(v) => `${v} orders`} />
            </Panel>
            <Panel title="Best-selling dishes">
              {r.top_products.length ? <BarList items={r.top_products.map((p) => ({ label: p.name, value: p.quantity, display: `${p.quantity} sold · ${formatPaise(p.revenue_paise)}` }))} /> : <p className="text-sm text-neutral-500">No completed orders.</p>}
            </Panel>
            <Panel title="Revenue by category">
              {r.by_category.length ? <BarList items={r.by_category.map((c) => ({ label: c.category, value: c.revenue_paise, display: formatPaise(c.revenue_paise) }))} /> : <p className="text-sm text-neutral-500">No completed orders.</p>}
            </Panel>
            <Panel title="Payment methods">
              <BarList items={r.payment_methods.map((p) => ({ label: p.method === "cod" ? "Cash on delivery" : "Online", value: p.orders, display: `${p.orders} orders` }))} />
            </Panel>
            <Panel title="Coupons">
              <Table head={["Code", "Uses", "Discount given"]} empty={!r.coupons.length}>
                {r.coupons.map((c) => (
                  <tr key={c.code}>
                    <td className={td}>{c.code}</td>
                    <td className={`${td} tabular-nums`}>{c.uses}</td>
                    <td className={`${td} tabular-nums`}>{formatPaise(c.discount_paise)}</td>
                  </tr>
                ))}
              </Table>
            </Panel>
            <Panel title="Cancellation reasons" className="lg:col-span-2">
              {r.cancellations.length ? <BarList items={r.cancellations.map((c) => ({ label: c.reason, value: c.orders, display: `${c.orders}` }))} /> : <p className="text-sm text-neutral-500">No cancellations in this period.</p>}
            </Panel>
          </div>
        </>
      )}
    </>
  );
}
