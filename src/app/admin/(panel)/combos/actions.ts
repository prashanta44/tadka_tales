"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminAction, bool, check, str, UserError, type ActionResult } from "@/lib/admin/action";

const SLOTS =["main", "bread_rice", "side", "beverage", "dessert"] as const;

const schema = z
  .object({
    name: z.string().trim().min(2, "Enter a name.").max(80),
    slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens."),
    description: z.string().trim().max(400),
    discount_type: z.enum(["percent", "fixed"]),
    discount_value: z.coerce.number().int().min(0).max(100000),
    is_active: z.boolean(),
    sort_order: z.coerce.number().int().min(-1000).max(1000),
  })
  .refine((c) => c.discount_type !== "percent" || c.discount_value <= 50, { message: "Percent discounts can be at most 50%.", path: ["discount_value"] });

export async function saveCombo(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  return adminAction("admin", async ({ db }) => {
    const raw = schema.parse({
      name: str(fd, "name"),
      slug: str(fd, "slug"),
      description: str(fd, "description"),
      discount_type: str(fd, "discount_type"),
      discount_value: str(fd, "discount_value") || "0",
      is_active: bool(fd, "is_active"),
      sort_order: str(fd, "sort_order") || "0",
    });
    // Fixed discounts are entered in rupees, stored in paise.
    const values = { ...raw, discount_value: raw.discount_type === "fixed" ? raw.discount_value * 100 : raw.discount_value };
    const items = SLOTS.flatMap((slot) => z.array(z.uuid()).parse(fd.getAll(`slot_${slot}`).map(String)).map((product_id) => ({ slot, product_id })));
    if (!items.length) throw new UserError("Add at least one dish to one slot.");

    let id = str(fd, "id");
    if (id) check(await db.from("meal_combos").update(values).eq("id", z.uuid().parse(id)));
    else id = check(await db.from("meal_combos").insert(values).select("id").single()).id;
    check(await db.from("meal_combo_items").delete().eq("combo_id", id));
    check(await db.from("meal_combo_items").insert(items.map((i) => ({ ...i, combo_id: id }))));
    revalidatePath("/admin/combos");
    return { ok: true, message: "Combo saved." };
  });
}

export async function deleteCombo(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  return adminAction("admin", async ({ db }) => {
    check(await db.from("meal_combos").delete().eq("id", z.uuid().parse(fd.get("id"))));
    revalidatePath("/admin/combos");
  });
}
