import { requireStaffPage } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, Panel } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/form-bits";
import { ComboForm, type ComboValues } from "./combo-form";
import { deleteCombo } from "./actions";

export const metadata = { title: "Meal combos" };

export default async function CombosPage() {
  await requireStaffPage("admin");
  const db = await createClient();
  const [{ data: combos }, { data: products }] = await Promise.all([
    db.from("meal_combos").select("*, meal_combo_items(slot, product_id)").order("sort_order"),
    db.from("products").select("id, name, categories(name, sort_order)").is("archived_at", null).order("name"),
  ]);
  const productList = (products ?? [])
    .map((p) => ({ id: p.id, name: p.name, category: (p.categories as unknown as { name: string } | null)?.name ?? "" }))
    .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));

  return (
    <>
      <PageHeader title="Meal combos" description="Build-your-meal deals. The homepage section shows the combo chosen in Website content." />
      <div className="space-y-4">
        {(combos ?? []).map((c) => (
          <Panel key={c.id} title={c.name} actions={<ConfirmButton action={deleteCombo} fields={{ id: c.id }} label="Delete" confirm={`Delete the ${c.name} combo?`} />}>
            <ComboForm initial={{ ...c, items: c.meal_combo_items } as ComboValues} products={productList} />
          </Panel>
        ))}
        <Panel title="New combo">
          <ComboForm products={productList} />
        </Panel>
      </div>
    </>
  );
}
