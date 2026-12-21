import { NextResponse } from "next/server";
import { checkStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtDate, toCsv, todayIst } from "@/lib/admin/format";

export async function GET() {
  const auth = await checkStaff("admin");
  if (!auth.ok) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const db = await createClient();
  const rows: Record<string, unknown>[] = [];
  for (let offset = 0; offset < 10000; offset += 200) {
    const { data, error } = await db.rpc("admin_list_customers", { p_search: null, p_limit: 200, p_offset: offset });
    if (error) return NextResponse.json({ error: "Export failed" }, { status: 500 });
    rows.push(...(data ?? []));
    if (!data || data.length < 200) break;
  }
  const csv = toCsv([
    ["Name", "Email", "Phone", "Status", "Joined", "Orders", "Spent (INR)", "Last order"],
    ...rows.map((c) => [
      c.full_name as string,
      c.email as string,
      c.phone as string,
      c.status as string,
      fmtDate(c.created_at as string),
      Number(c.order_count),
      (Number(c.spent_paise) / 100).toFixed(2),
      c.last_order_at ? fmtDate(c.last_order_at as string) : "",
    ]),
  ]);
  return new NextResponse(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="customers-${todayIst()}.csv"`, "Cache-Control": "no-store" },
  });
}
