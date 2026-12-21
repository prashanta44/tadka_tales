import { requireStaffPage } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ART_KEYS } from "@/components/food/dish-art";
import { PageHeader, Panel } from "@/components/admin/ui";
import { ConfirmButton, InlineAction } from "@/components/admin/form-bits";
import { CategoryForm } from "./category-form";
import { deleteCategory, moveCategory } from "./actions";

export const metadata = { title: "Categories" };

export default async function CategoriesPage() {
  await requireStaffPage("admin");
  const db = await createClient();
  const { data } = await db.from("categories").select("*, products(count)").order("sort_order").order("name");
  const rows = data ?? [];
  return (
    <>
      <PageHeader title="Categories" description="Menu sections, in the order customers see them. Hidden categories keep their dishes off the menu." />
      <div className="space-y-3">
        {rows.map((c, i) => {
          const count = (c.products as { count: number }[])[0]?.count ?? 0;
          return (
            <Panel
              key={c.id}
              title={`${c.name}${c.is_active ? "" : " (hidden)"}`}
              actions={
                <div className="flex items-center gap-1">
                  {i > 0 && <InlineAction action={moveCategory} fields={{ id: c.id, dir: "up" }} label="↑ Up" />}
                  {i < rows.length - 1 && <InlineAction action={moveCategory} fields={{ id: c.id, dir: "down" }} label="↓ Down" />}
                  {count === 0 && <ConfirmButton action={deleteCategory} fields={{ id: c.id }} label="Delete" confirm={`Delete ${c.name}?`} />}
                </div>
              }
            >
              <p className="mb-3 text-sm text-neutral-600">{count} dishes</p>
              <CategoryForm initial={c} artKeys={ART_KEYS} />
            </Panel>
          );
        })}
        <Panel title="Add a category">
          <CategoryForm artKeys={ART_KEYS} />
        </Panel>
      </div>
    </>
  );
}
