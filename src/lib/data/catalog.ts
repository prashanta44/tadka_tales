import "server-only";
import { cache } from "react";
import { createPublicClient } from "@/lib/supabase/server";
import type { Category, ComboSlot, MealCombo, ModifierGroup, ProductWithModifiers } from "@/types/domain";

const PRODUCT_SELECT =
  "*, category:categories(slug, name), product_modifier_groups(sort_order, group:modifier_groups(*, options:modifier_options(*)))";

type RawProduct = ProductWithModifiers & {
  product_modifier_groups?: { sort_order: number; group: Omit<ModifierGroup, "options"> & { options: ModifierGroup["options"] } }[];
};

function normalise(raw: RawProduct): ProductWithModifiers {
  const groups = (raw.product_modifier_groups ?? [])
    .filter((g) => g.group)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((g) => ({ ...g.group, options: [...(g.group.options ?? [])].sort((a, b) => a.sort_order - b.sort_order) }));
  const { product_modifier_groups: _drop, ...rest } = raw;
  void _drop;
  return { ...rest, modifier_groups: groups };
}

export const getCategories = cache(async (): Promise<Category[]> => {
  const { data, error } = await createPublicClient()
    .from("categories")
    .select("*")
    .eq("is_active", true)
    .order("sort_order");
  if (error) throw error;
  return data as Category[];
});

/** All live (non-archived) products, including unavailable ones so the menu can show them as sold out. */
export const getMenu = cache(async (): Promise<ProductWithModifiers[]> => {
  const { data, error } = await createPublicClient()
    .from("products")
    .select(PRODUCT_SELECT)
    .is("archived_at", null)
    .order("sort_order");
  if (error) throw error;
  return (data as RawProduct[]).map(normalise);
});

export const getProductBySlug = cache(async (slug: string): Promise<ProductWithModifiers | null> => {
  const { data, error } = await createPublicClient()
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("slug", slug)
    .is("archived_at", null)
    .maybeSingle();
  if (error) throw error;
  return data ? normalise(data as RawProduct) : null;
});

type RawCombo = Omit<MealCombo, "slots"> & { meal_combo_items: { slot: ComboSlot; product_id: string }[] };
const SLOT_ORDER: ComboSlot[] = ["main", "bread_rice", "side", "beverage", "dessert"];

function normaliseCombo(raw: RawCombo): MealCombo {
  const slots = SLOT_ORDER.map((slot) => ({
    slot,
    product_ids: raw.meal_combo_items.filter((i) => i.slot === slot).map((i) => i.product_id),
  })).filter((s) => s.product_ids.length > 0);
  const { meal_combo_items: _drop, ...rest } = raw;
  void _drop;
  return { ...rest, slots };
}

export const getComboBySlug = cache(async (slug: string): Promise<MealCombo | null> => {
  const { data, error } = await createPublicClient()
    .from("meal_combos")
    .select("*, meal_combo_items(slot, product_id)")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();
  if (error) throw error;
  return data ? normaliseCombo(data as RawCombo) : null;
});

/** Loads exactly the rows needed to price a cart. */
export async function loadPricingCatalog(productIds: string[], comboIds: string[]) {
  const db = createPublicClient();
  const combos = new Map<string, MealCombo>();
  if (comboIds.length) {
    const { data, error } = await db
      .from("meal_combos")
      .select("*, meal_combo_items(slot, product_id)")
      .in("id", comboIds);
    if (error) throw error;
    for (const c of data as RawCombo[]) {
      const combo = normaliseCombo(c);
      combos.set(combo.id, combo);
      for (const s of combo.slots) productIds.push(...s.product_ids);
    }
  }
  const products = new Map<string, ProductWithModifiers & { category_name?: string | null }>();
  const unique = [...new Set(productIds)];
  if (unique.length) {
    const { data, error } = await db.from("products").select(PRODUCT_SELECT).in("id", unique);
    if (error) throw error;
    for (const p of data as RawProduct[]) {
      const product = normalise(p);
      products.set(product.id, { ...product, category_name: product.category?.name ?? null });
    }
  }
  return { products, combos };
}
