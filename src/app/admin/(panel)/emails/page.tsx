import Link from "next/link";
import { requireStaffPage } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtDateTime } from "@/lib/admin/format";
import { Badge, PageHeader, Pager, Table, td } from "@/components/admin/ui";

export const metadata = { title: "Emails" };
const PAGE = 50;

const STATUS: Record<string, { label: string; tone: "green" | "red" | "amber" }> = {
  sent: { label: "Sent", tone: "green" },
  failed: { label: "Failed", tone: "red" },
  not_sent: { label: "Not sent (demo)", tone: "amber" },
};

export default async function EmailsPage({ searchParams }: PageProps<"/admin/emails">) {
  await requireStaffPage("admin");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const db = await createClient();
  const { data } = await db
    .from("email_outbox")
    .select("id, order_id, kind, to_address, subject, body, status, error, created_at")
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE, page * PAGE);
  const rows = data ?? [];
  const unsent = rows.some((r) => r.status === "not_sent");

  return (
    <>
      <PageHeader title="Emails" description="Order confirmations to customers and new-order alerts to the kitchen. Open a row to read the message." />
      {unsent && (
        <p className="mb-4 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          No email provider is set up, so these messages were recorded here instead of being sent. Add <code>RESEND_API_KEY</code>, <code>ORDER_EMAIL_FROM</code> and{" "}
          <code>KITCHEN_ALERT_EMAIL</code> to the environment to deliver them.
        </p>
      )}
      <Table head={["When", "To", "Message", "Status"]} empty={!rows.length}>
        {rows.slice(0, PAGE).map((r) => {
          const s = STATUS[r.status] ?? STATUS.failed;
          return (
            <tr key={r.id} className="align-top">
              <td className={`${td} whitespace-nowrap`}>{fmtDateTime(r.created_at)}</td>
              <td className={`${td} max-w-[14rem] break-words`}>
                {r.to_address}
                <span className="block text-xs text-neutral-500">{r.kind === "kitchen" ? "Kitchen alert" : "Customer"}</span>
              </td>
              <td className={`${td} max-w-xl`}>
                <details>
                  <summary className="cursor-pointer font-medium">{r.subject}</summary>
                  <pre className="mt-2 whitespace-pre-wrap break-words rounded-md bg-neutral-50 p-3 font-sans text-xs text-neutral-800">{r.body}</pre>
                  {r.order_id && (
                    <Link href={`/admin/orders/${r.order_id}`} className="mt-2 inline-block text-xs underline">
                      Open the order
                    </Link>
                  )}
                </details>
              </td>
              <td className={td}>
                <Badge tone={s.tone}>{s.label}</Badge>
                {r.status === "failed" && r.error && <span className="mt-1 block text-xs text-red-700">{r.error}</span>}
              </td>
            </tr>
          );
        })}
      </Table>
      <Pager page={page} hasNext={rows.length > PAGE} base="/admin/emails" />
    </>
  );
}
