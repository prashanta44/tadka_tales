"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { adminAction, bool, check, list, str, UserError, type ActionResult } from "@/lib/admin/action";
import { storeImage } from "@/lib/admin/media";
import { rupeesToPaise } from "@/lib/money";

const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens.").max(80);
const rupees = (label: string) =>
  z
    .string()
    .trim()
    .regex(/^\d{1,6}(\.\d{1,2})?$/, `Enter ${label} in rupees, e.g. 249 or 249.50`)
    .transform((v) => rupeesToPaise(v));

const productSchema = z
  .object({
    name: z.string().trim().min(2, "Enter a name.").max(80),
    slug,
    category_id: z.uuid("Choose a category."),
    short_description: z.string().trim().max(160),
    description: z.string().trim().max(1200),
    cuisine: z.enum(["north_indian", "south_indian", "pan_indian"]),
    is_veg: z.boolean(),
    spice_level: z.coerce.number().int().min(0).max(3),
    serving_size: z.string().trim().max(60),
    ingredients: z.array(z.string().max(60)).max(30),
    allergens: z.array(z.string().max(40)).max(15),
    prep_minutes: z.coerce.number().int().min(1).max(180),
    price_paise: rupees("the price").refine((v) => v > 0, "Price must be more than zero."),
    compare_at_paise: z.union([z.literal("").transform(() => null), rupees("the original price")]),
    image_url: z.union([z.literal(""), z.url({ protocol: /^https?$/ })]).transform((v) => v || null),
    image_alt: z.string().trim().max(200),
    art: z.string().regex(/^[a-z0-9-]*$/).transform((v) => v || null),
    is_available: z.boolean(),
    is_featured: z.boolean(),
    is_bestseller: z.boolean(),
    is_new: z.boolean(),
    sort_order: z.coerce.number().int().min(-1000).max(1000),
  })
  .refine((p) => p.compare_at_paise === null || p.compare_at_paise > p.price_paise, {
    message: "The original price must be higher than the price.",
    path: ["compare_at_paise"],
  });

function parseProduct(fd: FormData) {
  return productSchema.parse({
    name: str(fd, "name"),
    slug: str(fd, "slug"),
    category_id: str(fd, "category_id"),
    short_description: str(fd, "short_description"),
    description: str(fd, "description"),
    cuisine: str(fd, "cuisine"),
    is_veg: str(fd, "is_veg") === "true",
    spice_level: str(fd, "spice_level"),
    serving_size: str(fd, "serving_size"),
    ingredients: list(fd, "ingredients"),
    allergens: list(fd, "allergens"),
    prep_minutes: str(fd, "prep_minutes"),
    price_paise: str(fd, "price"),
    compare_at_paise: str(fd, "compare_at"),
    image_url: str(fd, "image_url"),
    image_alt: str(fd, "image_alt"),
    art: str(fd, "art"),
    is_available: bool(fd, "is_available"),
    is_featured: bool(fd, "is_featured"),
    is_bestseller: bool(fd, "is_bestseller"),
    is_new: bool(fd, "is_new"),
    sort_order: str(fd, "sort_order") || "0",
  });
}

export async function saveProduct(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  let createdId: string | null = null;
  const result = await adminAction("admin", async ({ db, user }) => {
    const id = str(fd, "id");
    const values = parseProduct(fd);
    const upload = fd.get("image_file");
    if (upload instanceof File && upload.size > 0) {
      const asset = await storeImage(upload, { kind: "product", alt: values.image_alt || values.name, userId: user.id });
      values.image_url = asset.url;
    }
    if (values.image_url && !values.image_alt) throw new UserError("Add alt text describing the photo.");
    const groupIds = z.array(z.uuid()).parse(fd.getAll("modifier_groups").map(String));

    let productId = id;
    if (id) {
      check(await db.from("products").update(values).eq("id", z.uuid().parse(id)));
    } else {
      productId = check(await db.from("products").insert(values).select("id").single()).id;
      createdId = productId;
    }
    // Replace modifier group links.
    check(await db.from("product_modifier_groups").delete().eq("product_id", productId));
    if (groupIds.length) {
      check(await db.from("product_modifier_groups").insert(groupIds.map((g, i) => ({ product_id: productId, group_id: g, sort_order: i }))));
    }
    revalidatePath("/admin/products");
    return { ok: true, message: "Product saved." };
  });
  if (createdId) redirect(`/admin/products/${createdId}?created=1`);
  return result;
}

export async function setProductFlag(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  return adminAction("admin", async ({ db }) => {
    const id = z.uuid().parse(fd.get("id"));
    const flag = z.enum(["is_available", "is_featured", "is_bestseller", "is_new"]).parse(fd.get("flag"));
    const value = str(fd, "value") === "true";
    check(await db.from("products").update({ [flag]: value }).eq("id", id));
    revalidatePath("/admin/products");
  });
}

export async function archiveProduct(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  return adminAction("admin", async ({ db }) => {
    const id = z.uuid().parse(fd.get("id"));
    const restore = str(fd, "restore") === "true";
    // Archiving keeps history intact: past orders still reference the dish.
    check(await db.from("products").update({ archived_at: restore ? null : new Date().toISOString(), is_available: restore }).eq("id", id));
    revalidatePath("/admin/products");
  });
}

export async function duplicateProduct(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  let newId: string | null = null;
  const result = await adminAction("admin", async ({ db }) => {
    const id = z.uuid().parse(fd.get("id"));
    const p = check(await db.from("products").select("*").eq("id", id).single());
    const { id: _id, created_at: _c, updated_at: _u, ...rest } = p;
    void _id;
    void _c;
    void _u;
    const copy = check(
      await db
        .from("products")
        .insert({ ...rest, name: `${p.name} (copy)`.slice(0, 80), slug: `${p.slug}-copy-${Date.now().toString(36)}`.slice(0, 80), is_available: false, is_featured: false })
        .select("id")
        .single(),
    );
    const links = check(await db.from("product_modifier_groups").select("group_id, sort_order").eq("product_id", id));
    if (links.length) check(await db.from("product_modifier_groups").insert(links.map((l) => ({ ...l, product_id: copy.id }))));
    newId = copy.id;
  });
  if (newId) redirect(`/admin/products/${newId}?created=1`);
  return result;
}
