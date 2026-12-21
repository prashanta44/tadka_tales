import Link from "next/link";
import Image from "next/image";
import { requireStaffPage } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtDate } from "@/lib/admin/format";
import { PageHeader, Panel } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/form-bits";
import { AltForm, CopyUrl, UploadForm } from "./media-forms";
import { deleteMedia } from "./actions";

export const metadata = { title: "Media library" };

export default async function MediaPage({ searchParams }: PageProps<"/admin/media">) {
  await requireStaffPage("admin");
  const { kind } = await searchParams;
  const db = await createClient();
  let q = db.from("media_assets").select("*").order("created_at", { ascending: false }).limit(200);
  if (typeof kind === "string" && kind) q = q.eq("kind", kind);
  const { data } = await q;
  const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`);

  return (
    <>
      <PageHeader
        title="Media library"
        description="Your own photos and artwork. Only upload images you have the rights to use. Dishes without a photo show their illustration."
      />
      <Panel title="Upload an image" className="mb-4">
        <UploadForm />
      </Panel>
      <nav aria-label="Filter by type" className="mb-3 flex flex-wrap gap-2 text-sm">
        {["", "product", "ingredient", "banner", "mascot", "logo", "general"].map((k) => (
          <Link key={k} href={k ? `/admin/media?kind=${k}` : "/admin/media"} className={`rounded-full border px-3 py-1 ${(kind ?? "") === k ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-300 bg-white"}`}>
            {k || "All"}
          </Link>
        ))}
      </nav>
      {data?.length ? (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {data.map((m) => (
            <li key={m.id} className="overflow-hidden rounded-lg border border-neutral-200 bg-white">
              <div className="relative aspect-[4/3] bg-neutral-100">
                <Image src={m.url} alt={m.alt} fill sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw" className="object-contain" />
              </div>
              <div className="space-y-2 p-3">
                <AltForm id={m.id} alt={m.alt} />
                <p className="text-xs text-neutral-500">
                  {m.kind} · {m.width && m.height ? `${m.width}×${m.height} · ` : ""}
                  {kb(m.size_bytes)} · {fmtDate(m.created_at)}
                </p>
                <div className="flex items-center justify-between">
                  <CopyUrl url={m.url} />
                  <ConfirmButton action={deleteMedia} fields={{ id: m.id }} label="Delete" confirm="Delete this image? This can't be undone." />
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-lg border border-dashed border-neutral-300 p-10 text-center text-sm text-neutral-500">No images yet. Upload your first one above.</p>
      )}
    </>
  );
}
