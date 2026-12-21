import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaffPage } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { BLOCK_LABELS, BLOCK_STYLES, isBlockKey } from "@/lib/content-schemas";
import { fmtDateTime } from "@/lib/admin/format";
import { PageHeader, Panel } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/form-bits";
import { ContentEditor } from "@/components/admin/content-editor";
import { discardDraft, restoreRevision } from "../actions";

export const metadata = { title: "Edit content" };

export default async function EditBlock({ params }: PageProps<"/admin/content/[key]">) {
  await requireStaffPage("admin");
  const { key } = await params;
  if (!isBlockKey(key)) notFound();
  const db = await createClient();
  const [{ data: block }, { data: revisions }, { data: products }, { data: combos }, { data: media }] = await Promise.all([
    db.from("content_blocks").select("data, style, published_at").eq("key", key).maybeSingle(),
    db.from("content_revisions").select("id, status, data, style, created_at").eq("block_key", key).order("created_at", { ascending: false }).limit(15),
    db.from("products").select("slug, name").is("archived_at", null).order("name"),
    db.from("meal_combos").select("slug, name").order("sort_order"),
    db.from("media_assets").select("url, alt").order("created_at", { ascending: false }).limit(200),
  ]);
  if (!block) notFound();
  const draft = (revisions ?? []).find((r) => r.status === "draft");
  const history = (revisions ?? []).filter((r) => r.status !== "draft");
  const source = draft ?? block;

  return (
    <>
      <Link href="/admin/content" className="text-sm underline">
        ← Website content
      </Link>
      <PageHeader
        title={BLOCK_LABELS[key]}
        description={draft ? `Editing a draft saved ${fmtDateTime(draft.created_at)}. The live site still shows the published version.` : `Showing the live version, published ${fmtDateTime(block.published_at)}.`}
        actions={draft ? <ConfirmButton action={discardDraft} fields={{ key }} label="Discard draft" confirm="Throw away this draft and go back to the published version?" /> : undefined}
      />
      <div className="grid gap-4 xl:grid-cols-[1fr_18rem]">
        <ContentEditor
          key={draft?.id ?? "live"}
          blockKey={key}
          initial={source.data}
          initialStyle={source.style ?? "default"}
          choices={{ dishes: products ?? [], combos: combos ?? [], media: media ?? [], styles: BLOCK_STYLES }}
        />
        <Panel title="Earlier versions">
          {history.length ? (
            <ul className="space-y-2 text-sm">
              {history.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-2">
                  <span>
                    {fmtDateTime(r.created_at)}
                    {r.status === "published" && <span className="block text-xs text-emerald-700">Live</span>}
                  </span>
                  {r.status !== "published" && <ConfirmButton action={restoreRevision} fields={{ key, id: r.id }} label="Restore" confirm="Load this version as a draft? Your current draft will be replaced." variant="secondary" />}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-neutral-500">No earlier versions yet. Each publish is kept here.</p>
          )}
        </Panel>
      </div>
    </>
  );
}
