import Link from "next/link";
import { DishImage } from "@/components/food/dish-image";
import type { Category } from "@/types/domain";

const TONES = ["bg-turmeric", "bg-chilli text-cream", "bg-leaf text-cream", "bg-cream-deep", "bg-charcoal text-cream"];

export function CategoryStrip({ title, categories }: { title: string; categories: Category[] }) {
  return (
    <section aria-labelledby="cat-title" className="overflow-x-clip py-14 md:py-20">
      <div className="mx-auto max-w-[1440px] px-4 md:px-8">
        <div className="flex items-end justify-between gap-4">
          <h2 id="cat-title" className="text-[length:var(--text-big)]">
            {title}
          </h2>
          <Link href="/menu" className="shrink-0 font-bold underline decoration-2 underline-offset-4 hover:text-chilli">
            Full menu
          </Link>
        </div>
      </div>
      <ul data-roll className="scroll-snap-x mt-8 flex gap-4 overflow-x-auto px-4 pb-4 md:px-8 lg:mx-auto lg:grid lg:max-w-[1440px] lg:grid-cols-7 lg:overflow-visible">
        {categories.map((c, i) => (
          <li key={c.id} className="w-[38vw] max-w-44 shrink-0 sm:w-40 lg:w-auto lg:max-w-none">
            <Link href={`/menu?category=${c.slug}`} className="group block text-center">
              <span
                className={`relative grid aspect-square place-items-center overflow-hidden rounded-full border-2 border-charcoal transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:-translate-y-1.5 ${TONES[i % TONES.length]}`}
              >
                <DishImage
                  imageUrl={c.image_url}
                  art={c.art}
                  alt=""
                  className="h-[82%] w-[82%] transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:rotate-[18deg] group-hover:scale-110"
                  sizes="160px"
                />
              </span>
              <span className="mt-3 block font-display text-lg font-bold leading-tight group-hover:text-chilli md:text-xl">{c.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
