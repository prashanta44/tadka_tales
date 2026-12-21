import { DishImage, DietMark, SpiceMeter } from "@/components/food/dish-image";
import { AddToCart, OpenDish } from "@/components/food/add-to-cart";
import { formatPaise } from "@/lib/money";
import type { ProductWithModifiers } from "@/types/domain";

function Price({ p }: { p: ProductWithModifiers }) {
  return (
    <span className="font-display text-2xl font-bold">
      {formatPaise(p.price_paise)}
      {p.compare_at_paise && <s className="ml-2 font-sans text-base font-semibold opacity-60">{formatPaise(p.compare_at_paise)}</s>}
    </span>
  );
}

/**
 * Editorial layout: one hero dish at poster scale, the rest as an offset run of dishes
 * whose plates break out of their rows.
 */
export function SignatureDishes({ title, body, products }: { title: string; body: string; products: ProductWithModifiers[] }) {
  const [lead, ...rest] = products;
  if (!lead) return null;
  return (
    <section id="signature" aria-labelledby="sig-title" className="on-turmeric scroll-mt-20 overflow-hidden bg-turmeric py-16 md:py-24">
      <div className="mx-auto max-w-[1440px] px-4 md:px-8">
        <div className="grid gap-4 md:grid-cols-12">
          <h2 id="sig-title" className="text-[length:var(--text-giant)] md:col-span-8 [font-variation-settings:'wdth'_75]">
            {title}
          </h2>
          <p className="prose-serif self-end md:col-span-4">{body}</p>
        </div>

        <article className="relative mt-10 grid items-center gap-6 md:mt-14 md:grid-cols-12">
          <OpenDish product={lead} className="relative md:col-span-7 md:-ml-[6vw]">
            <DishImage
              imageUrl={lead.image_url}
              art={lead.art}
              alt={lead.image_alt || lead.name}
              className="aspect-square w-full max-w-[680px] transition-transform duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:rotate-6"
              sizes="(max-width: 768px) 100vw, 680px"
            />
          </OpenDish>
          <div className="md:col-span-5">
            <p className="flex items-center gap-2 font-semibold">
              <DietMark veg={lead.is_veg} /> <SpiceMeter level={lead.spice_level} />
              {lead.is_bestseller && <span className="rounded-full bg-charcoal px-2.5 py-0.5 text-sm text-cream">Bestseller</span>}
            </p>
            <h3 className="mt-3 text-[length:var(--text-big)] [font-variation-settings:'wdth'_80]">{lead.name}</h3>
            <p className="prose-serif mt-3 max-w-[40ch]">{lead.short_description}</p>
            <div className="mt-6 flex items-center gap-4">
              <Price p={lead} />
              <AddToCart product={lead} className="btn btn-chilli" label="Add to order" />
            </div>
          </div>
        </article>

        <ul className="mt-12 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {rest.slice(0, 4).map((p, i) => (
            <li key={p.id} className={`relative ${i % 2 === 1 ? "lg:mt-20" : ""}`}>
              <OpenDish product={p} className="group block w-full">
                <DishImage
                  imageUrl={p.image_url}
                  art={p.art}
                  alt={p.image_alt || p.name}
                  className="mx-auto aspect-square w-[85%] transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:-translate-y-2 group-hover:rotate-12"
                  sizes="(max-width: 640px) 85vw, 300px"
                />
              </OpenDish>
              <div className="mt-3 border-t-2 border-charcoal pt-3">
                <div className="flex items-center gap-2">
                  <DietMark veg={p.is_veg} />
                  <h3 className="font-display text-2xl font-bold">{p.name}</h3>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <Price p={p} />
                  <AddToCart product={p} className="btn btn-cream btn-sm" />
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
