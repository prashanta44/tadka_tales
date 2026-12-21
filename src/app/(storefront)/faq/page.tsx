import type { Metadata } from "next";
import Link from "next/link";
import { getBlock } from "@/lib/data/site";
import { PageHero } from "@/components/storefront/page-hero";

export const metadata: Metadata = { title: "FAQ", alternates: { canonical: "/faq" } };

export default async function FaqPage() {
  const block = await getBlock("faq.main");
  const items = block?.data.items ?? [];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <PageHero title="Questions, answered" tone="turmeric" />
      <div className="mx-auto max-w-3xl px-4 py-14 md:py-20">
        <div className="divide-y-2 divide-charcoal border-y-2 border-charcoal">
          {items.map((item, i) => (
            <details key={i} className="group py-1" open={i === 0}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-display text-2xl font-bold [&::-webkit-details-marker]:hidden">
                {item.q}
                <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-charcoal text-xl transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="prose-serif pb-5 pr-12">{item.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-10">
          Still stuck?{" "}
          <Link href="/contact" className="font-bold underline underline-offset-4">
            Send us a message
          </Link>
          .
        </p>
      </div>
    </>
  );
}
