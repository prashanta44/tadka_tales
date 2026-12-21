import { requireStaffPage } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtDateTime } from "@/lib/admin/format";
import { PageHeader, Pager, Table, btnSecondary, inputCls, td } from "@/components/admin/ui";

export const metadata = { title: "Audit log" };
const PAGE = 50;

const ACTION_LABEL: Record<string, string> = {
  insert: "Created",
  update: "Changed",
  delete: "Deleted",
  status_change: "Order status",
  refund: "Refund",
  profile_status: "Account status",
};

/** Short, readable summary of a change record. Values are rendered as text only. */
function describe(changes: unknown): string {
  if (!changes || typeof changes !== "object") return "";
  const entries = Object.entries(changes as Record<string, unknown>).slice(0, 6);
  return entries
    .map(([k, v]) => {
      if (v && typeof v === "object" && "from" in v && "to" in v) {
        const { from, to } = v as { from: unknown; to: unknown };
        return `${k}: ${short(from)} → ${short(to)}`;
      }
      return `${k}: ${short(v)}`;
    })
    .join("; ");
}
const short = (v: unknown) => {
  const s = typeof v === "string" ? v : JSON.stringify(v);
  return s && s.length > 60 ? `${s.slice(0, 57)}…` : (s ?? "—");
};

export default async function AuditLogPage({ searchParams }: PageProps<"/admin/audit-logs">) {
  await requireStaffPage("admin");
  const sp = await searchParams;
  const entity = typeof sp.entity === "string" ? sp.entity.replace(/[^a-z_]/g, "") : "";
  const page = Math.max(1, Number(sp.page) || 1);
  const db = await createClient();
  let q = db
    .from("audit_logs")
    .select("id, actor_id, action, entity, entity_id, changes, created_at")
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE, page * PAGE);
  if (entity) q = q.eq("entity", entity);
  const { data } = await q;
  const rows = data ?? [];

  // Show actor names (profiles are readable by staff under RLS).
  const actorIds = [...new Set(rows.map((r) => r.actor_id).filter(Boolean))] as string[];
  const names = new Map<string, string>();
  if (actorIds.length) {
    const { data: people } = await db.from("profiles").select("id, full_name").in("id", actorIds);
    for (const p of people ?? []) names.set(p.id, p.full_name || p.id.slice(0, 8));
  }

  return (
    <>
      <PageHeader title="Audit log" description="Every change to the menu, prices, offers, content, settings, roles and order statuses. Entries can't be edited or deleted." />
      <form className="mb-4 flex gap-2">
        <select name="entity" defaultValue={entity} aria-label="Area" className={`${inputCls} max-w-xs`}>
          <option value="">Everything</option>
          {["orders", "products", "categories", "modifier_groups", "modifier_options", "meal_combos", "coupons", "delivery_zones", "site_settings", "content_blocks", "media_assets", "user_roles", "profiles"].map((e) => (
            <option key={e} value={e}>
              {e.replace(/_/g, " ")}
            </option>
          ))}
        </select>
        <button className={btnSecondary}>Filter</button>
      </form>
      <Table head={["When", "Who", "What", "Item", "Details"]} empty={!rows.length}>
        {rows.slice(0, PAGE).map((r) => (
          <tr key={r.id} className="align-top">
            <td className={`${td} whitespace-nowrap`}>{fmtDateTime(r.created_at)}</td>
            <td className={td}>{r.actor_id ? (names.get(r.actor_id) ?? r.actor_id.slice(0, 8)) : "System"}</td>
            <td className={td}>
              {ACTION_LABEL[r.action] ?? r.action} <span className="text-neutral-500">{r.entity.replace(/_/g, " ")}</span>
            </td>
            <td className={`${td} max-w-[10rem] truncate`}>{r.entity_id}</td>
            <td className={`${td} max-w-md break-words text-xs text-neutral-700`}>{describe(r.changes)}</td>
          </tr>
        ))}
      </Table>
      <Pager page={page} hasNext={rows.length > PAGE} base={`/admin/audit-logs${entity ? `?entity=${entity}` : ""}`} />
    </>
  );
}
