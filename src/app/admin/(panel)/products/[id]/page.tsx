import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireStaffPage } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ART_KEYS } from "@/components/food/dish-art";
import { PageHeader } from "@/components/admin/ui";
import { ProductForm, type ProductFormValues } from "@/components/admin/product-form";

export const metadata = { title: "Edit product" };

const BLANK: ProductFormValues = {
  name: "",
  slug: "",
  category_id: "",
  short_description: "",
  description: "",
  cuisine: "north_indian",
  is_veg: true,
  spice_level: 1,
  serving_size: "",
  ingredients: [],
  allergens: [],
  prep_minutes: 20,
  price_paise: 0,
  compare_at_paise: null,
  image_url: null,
  image_alt: null,
  art: null,
  is_available: true,
  is_featured: false,
  is_bestseller: false,
  is_new: true,
  sort_order: 0,
  modifier_group_ids: [],
};

export default async function ProductEditor({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  await requireStaffPage("admin");
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const isNew = id === "new";
  if (!isNew && !z.uuid().safeParse(id).success) notFound();
  const db = await createClient();

  const [{ data: categories }, { data: groups }, { data: media }, product] = await Promise.all([
    db.from("categories").select("id, name").order("sort_order"),
    db.from("modifier_groups").select("id, name, modifier_options(count)").order("sort_order"),
    db.from("media_assets").select("url, alt").in("kind", ["product", "general"]).order("created_at", { ascending: false }).limit(200),
    isNew ? Promise.resolve(null) : db.from("products").select("*, product_modifier_groups(group_id, sort_order)").eq("id", id).maybeSingle(),
  ]);
  if (!isNew && !product?.data) notFound();
  const p = product?.data;
  const initial: ProductFormValues = p
    ? {
        ...BLANK,
        ...p,
        modifier_group_ids: (p.product_modifier_groups as { group_id: string; sort_order: number }[])
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((g) => g.group_id),
      }
    : BLANK;

  return (
    <>
      <Link href="/admin/products" className="text-sm underline">
        ← Products
      </Link>
      <PageHeader
        title={isNew ? "Add product" : initial.name}
        description={sp.created === "1" ? "Created. Review the details below." : undefined}
        actions={
          !isNew && !p?.archived_at ? (
            <Link href={`/menu/${initial.slug}`} target="_blank" className="text-sm underline">
              View on site
            </Link>
          ) : undefined
        }
      />
      <ProductForm
        key={p?.updated_at ?? "new"}
        initial={initial}
        categories={categories ?? []}
        groups={(groups ?? []).map((g) => ({ id: g.id, name: g.name, options: (g.modifier_options as unknown as { count: number }[])[0]?.count ?? 0 }))}
        artKeys={ART_KEYS}
        media={media ?? []}
      />
    </>
  );
}
