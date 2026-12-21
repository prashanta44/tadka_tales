import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBlock } from "@/lib/data/site";
import { PageHero, SampleNotice } from "@/components/storefront/page-hero";
import { DishArt } from "@/components/food/dish-art";
import { Mascot } from "@/components/brand/mascot";

export const metadata: Metadata = { title: "About us", alternates: { canonical: "/about" } };

export default async function AboutPage() {
  const block = await getBlock("about.main");
  if (!block) notFound();
  const [first, ...rest] = block.data.paragraphs;
  return (
    <>
      <PageHero title={block.data.title} tone="leaf" />
      <div className="mx-auto grid max-w-[1440px] gap-12 px-4 py-16 md:grid-cols-12 md:px-8 md:py-24">
        <div className="md:col-span-7">
          <p className="prose-serif text-[1.6rem] leading-snug md:text-[2rem]">{first}</p>
          <div className="prose-serif mt-8 max-w-[60ch] space-y-5 text-[1.15rem]">
            {rest.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          {block.data.is_sample && <SampleNotice />}
          <Link href="/menu" className="btn btn-chilli mt-10">
            See what we cook
          </Link>
        </div>
        <div className="relative md:col-span-5">
          <div className="grid grid-cols-2 gap-4">
            <DishArt art="masala-dosa" className="w-full rotate-[-8deg]" />
            <DishArt art="butter-chicken" className="mt-16 w-full" />
            <DishArt art="filter-coffee" className="w-3/4" />
            <Mascot mood="wink" className="h-40 w-28 self-end" />
          </div>
        </div>
      </div>
    </>
  );
}
