import Link from "next/link";
import { requireStaffPage } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatPaise } from "@/lib/money";
import { Badge, LinkButton, PageHeader, Table, btnSecondary, inputCls, td } from "@/components/admin/ui";
import { ConfirmButton, InlineAction } from "@/components/admin/form-bits";
import { DishImage } from "@/components/food/dish-image";
import { archiveProduct, duplicateProduct, setProductFlag } from "./actions";

export const metadata = { title: "Products" };

export default async function ProductsPage({ searchParams }: PageProps<"/admin/products">) {
  await requireStaffPage("admin");
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const q = one("q").trim();
  const category = one("category");
  const filter = one("filter");

  const db = await createClient();
  let query = db
    .from("products")
    .select("id, name, slug, price_paise, is_veg, is_available, is_featured, is_bestseller, archived_at, image_url, art, sort_order, categories(name)")
    .order("sort_order")
    .order("name");
  if (filter === "archived") query = query.not("archived_at", "is", null);
  else query = query.is("archived_at", null);
  if (filter === "unavailable") query = query.eq("is_available", false);
  if (filter === "featured") query = query.eq("is_featured", true);
  if (category) query = query.eq("category_id", category);
  if (q) query = query.ilike("name", `%${q.replace(/[%_\\]/g, "").slice(0, 60)}%`);
  const [{ data: products }, { data: categories }] = await Promise.all([query, db.from("categories").select("id, name").order("sort_order")]);

  return (
    <>
      <PageHeader title="Products" description="Dishes on the menu. Switch a dish off when it runs out; archive it to take it off the menu for good." actions={<LinkButton href="/admin/products/new" primary>Add product</LinkButton>} />
      <form className="mb-4 flex flex-wrap gap-2 rounded-lg border border-neutral-200 bg-white p-3" role="search">
        <input name="q" defaultValue={q} placeholder="Search dishes" aria-label="Search dishes" className={`${inputCls} max-w-xs`} />
        <select name="category" defaultValue={category} aria-label="Category" className={`${inputCls} max-w-[12rem]`}>
          <option value="">All categories</option>
          {(categories ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select name="filter" defaultValue={filter} aria-label="Show" className={`${inputCls} max-w-[12rem]`}>
          <option value="">On the menu</option>
          <option value="unavailable">Switched off</option>
          <option value="featured">Featured</option>
          <option value="archived">Archived</option>
        </select>
        <button className={btnSecondary}>Apply</button>
      </form>
      <Table head={["", "Dish", "Category", "Price", "Available", "Featured", ""]} empty={!products?.length}>
        {(products ?? []).map((p) => (
          <tr key={p.id} className="hover:bg-neutral-50">
            <td className={`${td} w-14`}>
              <DishImage imageUrl={p.image_url} art={p.art} alt="" className="h-10 w-10" sizes="40px" />
            </td>
            <td className={td}>
              <Link href={`/admin/products/${p.id}`} className="font-semibold underline-offset-2 hover:underline">
                {p.name}
              </Link>
              <span className="ml-2 inline-flex gap-1">
                <Badge tone={p.is_veg ? "green" : "red"}>{p.is_veg ? "Veg" : "Non-veg"}</Badge>
                {p.is_bestseller && <Badge tone="amber">Bestseller</Badge>}
                {p.archived_at && <Badge>Archived</Badge>}
              </span>
            </td>
            <td className={td}>{(p.categories as unknown as { name: string } | null)?.name}</td>
            <td className={`${td} tabular-nums`}>{formatPaise(p.price_paise)}</td>
            <td className={td}>
              {!p.archived_at && (
                <InlineAction action={setProductFlag} fields={{ id: p.id, flag: "is_available", value: String(!p.is_available) }} label={p.is_available ? "On" : "Off"} variant={p.is_available ? "secondary" : "danger"} />
              )}
            </td>
            <td className={td}>
              {!p.archived_at && <InlineAction action={setProductFlag} fields={{ id: p.id, flag: "is_featured", value: String(!p.is_featured) }} label={p.is_featured ? "★ Featured" : "☆"} />}
            </td>
            <td className={`${td} text-right`}>
              <div className="inline-flex gap-1">
                <InlineAction action={duplicateProduct} fields={{ id: p.id }} label="Duplicate" />
                {p.archived_at ? (
                  <InlineAction action={archiveProduct} fields={{ id: p.id, restore: "true" }} label="Restore" />
                ) : (
                  <ConfirmButton action={archiveProduct} fields={{ id: p.id, restore: "false" }} label="Archive" confirm={`Archive ${p.name}? It will disappear from the menu. Past orders keep it.`} variant="secondary" />
                )}
              </div>
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}
