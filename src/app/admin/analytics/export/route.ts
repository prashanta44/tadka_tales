import { NextResponse } from "next/server";
import { checkStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { addDays, istDayStart, toCsv } from "@/lib/admin/format";

export async function GET(request: Request) {
  const auth = await checkStaff("admin");
  if (!auth.ok) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const sp = new URL(request.url).searchParams;
  const from = sp.get("from") ?? "";
  const to = sp.get("to") ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) return NextResponse.json({ error: "Bad range" }, { status: 400 });
  const db = await createClient();
  const { data, error } = await db.rpc("admin_report", { p_from: istDayStart(from), p_to: istDayStart(addDays(to, 1)) });
  if (error) return NextResponse.json({ error: "Export failed" }, { status: 500 });
  const r = data as { daily: { day: string; orders: number; revenue_paise: number }[]; top_products: { name: string; quantity: number; revenue_paise: number }[] };
  const csv = toCsv([
    ["Day", "Orders (not cancelled)", "Revenue (INR)"],
    ...r.daily.map((d) => [d.day, d.orders, (d.revenue_paise / 100).toFixed(2)]),
    [],
    ["Dish", "Quantity sold", "Revenue (INR)"],
    ...r.top_products.map((p) => [p.name, p.quantity, (p.revenue_paise / 100).toFixed(2)]),
  ]);
  return new NextResponse(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="report-${from}-to-${to}.csv"`, "Cache-Control": "no-store" },
  });
}
