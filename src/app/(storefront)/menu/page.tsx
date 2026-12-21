import type { Metadata } from "next";
import { getCategories, getMenu } from "@/lib/data/catalog";
import { MenuBrowser } from "@/components/storefront/menu-browser";

export const metadata: Metadata = {
  title: "Menu",
  description: "North and South Indian dishes cooked to order: curries, dosas, biryani, thalis, street food, desserts and drinks.",
  alternates: { canonical: "/menu" },
};

export default async function MenuPage({ searchParams }: PageProps<"/menu">) {
  const [{ category }, products, categories] = await Promise.all([searchParams, getMenu(), getCategories()]);
  const initial = typeof category === "string" && categories.some((c) => c.slug === category) ? category : null;
  return (
    <>
      <div className="bg-chilli text-cream">
        <div className="mx-auto max-w-[1440px] px-4 pb-10 pt-12 md:px-8 md:pb-14 md:pt-16">
          <h1 className="text-[length:var(--text-mega)] leading-[0.85] [font-variation-settings:'wdth'_75]">The menu</h1>
          <p className="prose-serif mt-4 max-w-[46ch] text-lg text-cream/90">
            {products.length} dishes from both ends of the country. Everything is cooked when you order it.
          </p>
        </div>
      </div>
      <MenuBrowser products={products} categories={categories} initialCategory={initial} />
    </>
  );
}
