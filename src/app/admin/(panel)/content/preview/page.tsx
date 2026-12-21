import { requireStaffPage } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getBlocks, type Block } from "@/lib/data/site";
import { parseBlock } from "@/lib/content-schemas";
import { HomeSections } from "@/components/storefront/home/home-sections";
import { ProductSheetProvider } from "@/components/food/product-sheet";

export const metadata = { title: "Preview" };

/** Homepage rendered with unpublished drafts in place of live content. Admin only, never cached. */
export default async function PreviewPage() {
  await requireStaffPage("admin");
  const db = await createClient();
  const [blocks, { data: drafts }] = await Promise.all([getBlocks("home"), db.from("content_revisions").select("block_key, data, style").eq("status", "draft")]);
  const draftMap = new Map((drafts ?? []).map((d) => [d.block_key, d]));
  const merged: Block[] = blocks.map((b) => {
    const d = draftMap.get(b.key);
    const parsed = d ? parseBlock(b.key, d.data) : null;
    return parsed ? ({ ...b, data: parsed, style: d!.style } as Block) : b;
  });

  return (
    <div className="-mx-4 -my-6 lg:-mx-8 lg:-my-8">
      <p className="sticky top-0 z-50 bg-turmeric px-4 py-2 text-center text-sm font-semibold text-charcoal">
        Preview: {draftMap.size ? `showing ${draftMap.size} unpublished ${draftMap.size === 1 ? "draft" : "drafts"}` : "no drafts, this is the live homepage"}. Customers don&apos;t see this page.
      </p>
      <div className="bg-cream text-charcoal">
        <ProductSheetProvider>
          <HomeSections blocks={merged} />
        </ProductSheetProvider>
      </div>
    </div>
  );
}
