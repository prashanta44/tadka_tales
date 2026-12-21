import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBlock } from "@/lib/data/site";
import { PageHero } from "@/components/storefront/page-hero";

const KEYS = { privacy: "legal.privacy", terms: "legal.terms", refunds: "legal.refunds" } as const;
type Slug = keyof typeof KEYS;

async function load(slug: string) {
  if (!(slug in KEYS)) return null;
  return getBlock(KEYS[slug as Slug]);
}

export async function generateMetadata({ params }: PageProps<"/legal/[slug]">): Promise<Metadata> {
  const block = await load((await params).slug);
  return { title: block?.data.title ?? "Policy" };
}

export default async function LegalPage({ params }: PageProps<"/legal/[slug]">) {
  const block = await load((await params).slug);
  if (!block) notFound();
  return (
    <>
      <PageHero title={block.data.title} intro={`Last updated ${new Date(block.data.updated).toLocaleDateString("en-IN", { dateStyle: "long" })}`} tone="leaf" />
      <div className="mx-auto max-w-3xl px-4 py-14 md:py-20">
        {block.data.sections.map((s, i) => (
          <section key={i} className="mb-10">
            <h2 className="text-3xl">{s.heading}</h2>
            <div className="prose-serif mt-3 space-y-3">
              {s.body.split(/\n{2,}/).map((para, j) => (
                <p key={j}>{para}</p>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
