import Link from "next/link";
import { requireStaffPage } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { BLOCK_LABELS, isBlockKey } from "@/lib/content-schemas";
import { fmtDateTime } from "@/lib/admin/format";
import { Badge, PageHeader, Panel } from "@/components/admin/ui";
import { InlineAction } from "@/components/admin/form-bits";
import { moveBlock, setBlockEnabled } from "./actions";

export const metadata = { title: "Website content" };

const PAGES: [string, string][] = [
  ["home", "Homepage"],
  ["about", "About"],
  ["faq", "FAQ"],
  ["contact", "Contact"],
  ["legal", "Policies"],
  ["global", "Every page"],
];

export default async function ContentPage() {
  await requireStaffPage("admin");
  const db = await createClient();
  const [{ data: blocks }, { data: drafts }] = await Promise.all([
    db.from("content_blocks").select("key, page, position, enabled, published_at").order("position"),
    db.from("content_revisions").select("block_key, created_at").eq("status", "draft"),
  ]);
  const draftFor = new Map((drafts ?? []).map((d) => [d.block_key, d.created_at]));

  return (
    <>
      <PageHeader
        title="Website content"
        description="Edit the words and images on the site. Changes are saved as drafts first; nothing goes live until you publish."
        actions={
          <a href="/admin/content/preview" target="_blank" className="text-sm underline">
            Preview homepage with drafts
          </a>
        }
      />
      <div className="space-y-4">
        {PAGES.map(([page, label]) => {
          const rows = (blocks ?? []).filter((b) => b.page === page && isBlockKey(b.key));
          if (!rows.length) return null;
          return (
            <Panel key={page} title={label}>
              <ul className="divide-y divide-neutral-100">
                {rows.map((b, i) => (
                  <li key={b.key} className="flex flex-wrap items-center gap-3 py-2 text-sm">
                    <Link href={`/admin/content/${b.key}`} className="min-w-48 flex-1 font-semibold underline-offset-2 hover:underline">
                      {isBlockKey(b.key) ? BLOCK_LABELS[b.key] : b.key}
                    </Link>
                    {draftFor.has(b.key) && <Badge tone="amber">Unpublished draft</Badge>}
                    {!b.enabled && <Badge>Hidden</Badge>}
                    <span className="text-xs text-neutral-500">Published {fmtDateTime(b.published_at)}</span>
                    {page === "home" && (
                      <span className="flex gap-1">
                        {i > 0 && <InlineAction action={moveBlock} fields={{ key: b.key, dir: "up" }} label="↑" />}
                        {i < rows.length - 1 && <InlineAction action={moveBlock} fields={{ key: b.key, dir: "down" }} label="↓" />}
                        <InlineAction action={setBlockEnabled} fields={{ key: b.key, value: String(!b.enabled) }} label={b.enabled ? "Hide" : "Show"} />
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </Panel>
          );
        })}
      </div>
    </>
  );
}
