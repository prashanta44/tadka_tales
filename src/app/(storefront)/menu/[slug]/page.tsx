import type { Metadata } from "next";
import { ViewTransition } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getMenu, getProductBySlug } from "@/lib/data/catalog";
import { DishImage, DietMark, SpiceMeter } from "@/components/food/dish-image";
import { AddToCart } from "@/components/food/add-to-cart";
import { formatPaise } from "@/lib/money";
import { publicEnv } from "@/lib/public-env";

export async function generateMetadata({ params }: PageProps<"/menu/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) return { title: "Dish not found" };
  return {
    title: p.name,
    description: p.short_description,
    alternates: { canonical: `/menu/${p.slug}` },
    openGraph: { title: p.name, description: p.short_description, images: p.image_url ? [p.image_url] : undefined },
  };
}

const CUISINE = { north_indian: "North Indian", south_indian: "South Indian", pan_indian: "Pan-Indian" };

export default async function ProductPage({ params }: PageProps<"/menu/[slug]">) {
  const { slug } = await params;
  const [p, menu] = await Promise.all([getProductBySlug(slug), getMenu()]);
  if (!p) notFound();
  const related = menu.filter((m) => m.category_id === p.category_id && m.id !== p.id).slice(0, 3);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "MenuItem",
    name: p.name,
    description: p.description || p.short_description,
    image: p.image_url ?? undefined,
    suitableForDiet: p.is_veg ? "https://schema.org/VegetarianDiet" : undefined,
    offers: {
      "@type": "Offer",
      price: (p.price_paise / 100).toFixed(2),
      priceCurrency: "INR",
      availability: p.is_available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: `${publicEnv.siteUrl}/menu/${p.slug}`,
    },
  };

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="bg-turmeric">
        <div className="mx-auto grid max-w-[1440px] items-center gap-8 px-4 pb-12 pt-8 md:grid-cols-12 md:px-8 md:pb-20">
          <div className="md:col-span-12">
            <Link href="/menu" className="inline-flex items-center gap-1.5 font-semibold hover:underline">
              <ArrowLeft className="h-4 w-4" aria-hidden /> Back to the menu
            </Link>
          </div>
          <div className="md:col-span-6">
            {/* Shares its name with the menu row's picture, so the plate morphs across the navigation. */}
            <ViewTransition name={`dish-${p.slug}`} share="morph" default="none">
              <DishImage imageUrl={p.image_url} art={p.art} alt={p.image_alt || p.name} className="mx-auto aspect-square w-full max-w-[560px]" sizes="(max-width: 768px) 100vw, 560px" priority />
            </ViewTransition>
          </div>
          <div className="md:col-span-6">
            <p className="flex flex-wrap items-center gap-2 font-semibold">
              <DietMark veg={p.is_veg} /> {p.is_veg ? "Vegetarian" : "Non-vegetarian"}
              <span aria-hidden>·</span> <SpiceMeter level={p.spice_level} />
              <span aria-hidden>·</span> {CUISINE[p.cuisine]}
            </p>
            <h1 className="mt-3 text-[length:var(--text-giant)] [font-variation-settings:'wdth'_75]">{p.name}</h1>
            <p className="prose-serif mt-4 max-w-[48ch] text-[1.2rem]">{p.description || p.short_description}</p>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <span className="font-display text-4xl font-extrabold">
                {formatPaise(p.price_paise)}
                {p.compare_at_paise && <s className="ml-2 font-sans text-lg font-semibold opacity-60">{formatPaise(p.compare_at_paise)}</s>}
              </span>
              <AddToCart product={p} className="btn btn-chilli text-lg" label={p.modifier_groups.length ? "Customise and add" : "Add to order"} />
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-[1440px] gap-10 px-4 py-14 md:grid-cols-3 md:px-8">
        <section aria-labelledby="ing">
          <h2 id="ing" className="text-3xl">What&apos;s in it</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {p.ingredients.map((i) => (
              <li key={i} className="rounded-full border-2 border-charcoal px-3 py-1 text-sm font-semibold">
                {i}
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="allergens">
          <h2 id="allergens" className="text-3xl">Allergens</h2>
          <p className="mt-3">{p.allergens.length ? p.allergens.join(", ") : "None of the common allergens are used in this dish."}</p>
          <p className="mt-2 text-sm text-ink-soft">Our kitchen handles nuts, dairy, gluten and sesame. We can&apos;t guarantee any dish is free from traces.</p>
        </section>
        <section aria-labelledby="details">
          <h2 id="details" className="text-3xl">Good to know</h2>
          <dl className="mt-3 space-y-1">
            <div className="flex gap-2">
              <dt className="font-bold">Serves</dt>
              <dd>{p.serving_size || "1"}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="font-bold">Cooked in</dt>
              <dd>about {p.prep_minutes} minutes</dd>
            </div>
          </dl>
        </section>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related" className="border-t-2 border-charcoal bg-cream-deep">
          <div className="mx-auto max-w-[1440px] px-4 py-14 md:px-8">
            <h2 id="related" className="text-[length:var(--text-big)]">Goes well with</h2>
            <ul className="mt-8 grid gap-8 sm:grid-cols-3">
              {related.map((r) => (
                <li key={r.id} className="group">
                  <Link href={`/menu/${r.slug}`} className="block">
                    <ViewTransition name={`dish-${r.slug}`} share="morph" default="none">
                      <DishImage imageUrl={r.image_url} art={r.art} alt={r.image_alt || r.name} className="mx-auto aspect-square w-3/4 transition-transform duration-500 group-hover:rotate-12" sizes="300px" />
                    </ViewTransition>
                    <p className="mt-3 font-display text-2xl font-bold group-hover:text-chilli">{r.name}</p>
                  </Link>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="font-semibold">{formatPaise(r.price_paise)}</span>
                    <AddToCart product={r} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </article>
  );
}
