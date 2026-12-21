import Link from "next/link";
import { requireStaffPage } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatPaise } from "@/lib/money";
import { fmtDate, fmtDateTime } from "@/lib/admin/format";
import { Badge, PageHeader, Pager, Panel, Table, btnSecondary, inputCls, td } from "@/components/admin/ui";
import { ConfirmButton, InlineAction } from "@/components/admin/form-bits";
import { resolveEnquiry, setCustomerStatus } from "./actions";

export const metadata = { title: "Customers" };
const PAGE = 50;

interface CustomerRow {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  status: string;
  created_at: string;
  order_count: number;
  spent_paise: number;
  last_order_at: string | null;
}

export default async function CustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  await requireStaffPage("admin");
  const sp = await searchParams;
  const tab = sp.tab === "messages" ? "messages" : "accounts";
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 60) : "";
  const page = Math.max(1, Number(sp.page) || 1);
  const db = await createClient();

  const header = (
    <PageHeader
      title="Customers"
      description="Registered accounts and contact messages. Guest orders are listed under Orders."
      actions={
        <>
          <Link href="/admin/customers" className={btnSecondary} aria-current={tab === "accounts" ? "page" : undefined}>
            Accounts
          </Link>
          <Link href="/admin/customers?tab=messages" className={btnSecondary} aria-current={tab === "messages" ? "page" : undefined}>
            Messages
          </Link>
          {tab === "accounts" && (
            <a href="/admin/customers/export" className={btnSecondary}>
              Export CSV
            </a>
          )}
        </>
      }
    />
  );

  if (tab === "messages") {
    const { data } = await db.from("contact_enquiries").select("*").order("status").order("created_at", { ascending: false }).limit(100);
    return (
      <>
        {header}
        <div className="space-y-3">
          {(data ?? []).map((m) => (
            <Panel
              key={m.id}
              title={`${m.name} · ${fmtDateTime(m.created_at)}`}
              actions={
                <div className="flex items-center gap-2">
                  <Badge tone={m.status === "new" ? "amber" : "neutral"}>{m.status === "new" ? "New" : "Resolved"}</Badge>
                  <InlineAction action={resolveEnquiry} fields={{ id: m.id, status: m.status === "new" ? "resolved" : "new" }} label={m.status === "new" ? "Mark resolved" : "Reopen"} />
                </div>
              }
            >
              <p className="whitespace-pre-line text-sm">{m.message}</p>
              <p className="mt-2 text-sm text-neutral-600">
                <a href={`mailto:${m.email}`} className="underline">
                  {m.email}
                </a>
                {m.phone && ` · ${m.phone}`}
              </p>
            </Panel>
          ))}
          {!data?.length && <p className="text-sm text-neutral-500">No messages yet.</p>}
        </div>
      </>
    );
  }

  const { data } = await db.rpc("admin_list_customers", { p_search: q || null, p_limit: PAGE + 1, p_offset: (page - 1) * PAGE });
  const rows = (data ?? []) as CustomerRow[];
  return (
    <>
      {header}
      <form className="mb-4 flex gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="Search name, email or phone" aria-label="Search customers" className={`${inputCls} max-w-sm`} />
        <button className={btnSecondary}>Search</button>
      </form>
      <Table head={["Customer", "Phone", "Joined", "Orders", "Spent", "Last order", "Status"]} empty={!rows.length}>
        {rows.slice(0, PAGE).map((c) => (
          <tr key={c.id}>
            <td className={td}>
              <span className="font-semibold">{c.full_name || "—"}</span>
              <span className="block text-xs text-neutral-500">{c.email}</span>
            </td>
            <td className={td}>{c.phone ?? "—"}</td>
            <td className={td}>{fmtDate(c.created_at)}</td>
            <td className={`${td} tabular-nums`}>{c.order_count}</td>
            <td className={`${td} tabular-nums`}>{formatPaise(Number(c.spent_paise))}</td>
            <td className={td}>{c.last_order_at ? fmtDate(c.last_order_at) : "—"}</td>
            <td className={td}>
              {c.status === "suspended" ? (
                <InlineAction action={setCustomerStatus} fields={{ id: c.id, status: "active" }} label="Reactivate" />
              ) : (
                <ConfirmButton
                  action={setCustomerStatus}
                  fields={{ id: c.id, status: "suspended" }}
                  label="Suspend"
                  confirm={`Suspend ${c.email}? They won't be able to place orders while signed in.`}
                  variant="secondary"
                />
              )}
            </td>
          </tr>
        ))}
      </Table>
      <Pager page={page} hasNext={rows.length > PAGE} base={`/admin/customers${q ? `?q=${encodeURIComponent(q)}` : ""}`} />
    </>
  );
}
