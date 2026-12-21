"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminAction, bool, check, str, type ActionResult } from "@/lib/admin/action";

const schema = z.object({
  name: z.string().trim().min(2, "Enter a name.").max(60),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens."),
  description: z.string().trim().max(300),
  art: z.string().regex(/^[a-z0-9-]*$/).transform((v) => v || null),
  sort_order: z.coerce.number().int().min(-1000).max(1000),
  is_active: z.boolean(),
});

export async function saveCategory(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  return adminAction("admin", async ({ db }) => {
    const values = schema.parse({
      name: str(fd, "name"),
      slug: str(fd, "slug"),
      description: str(fd, "description"),
      art: str(fd, "art"),
      sort_order: str(fd, "sort_order") || "0",
      is_active: bool(fd, "is_active"),
    });
    const id = str(fd, "id");
    if (id) check(await db.from("categories").update(values).eq("id", z.uuid().parse(id)));
    else check(await db.from("categories").insert(values));
    revalidatePath("/admin/categories");
    return { ok: true, message: id ? "Saved." : "Category added." };
  });
}

export async function moveCategory(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  return adminAction("admin", async ({ db }) => {
    const id = z.uuid().parse(fd.get("id"));
    const dir = str(fd, "dir") === "up" ? -1 : 1;
    const rows = check(await db.from("categories").select("id, sort_order").order("sort_order").order("name")) as { id: string; sort_order: number }[];
    const i = rows.findIndex((r) => r.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= rows.length) return;
    [rows[i], rows[j]] = [rows[j], rows[i]];
    // Renumber in steps of 10 so later inserts can go in between.
    for (const [n, r] of rows.entries()) {
      if (r.sort_order !== n * 10) check(await db.from("categories").update({ sort_order: n * 10 }).eq("id", r.id));
    }
    revalidatePath("/admin/categories");
  });
}

export async function deleteCategory(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  return adminAction("admin", async ({ db }) => {
    const id = z.uuid().parse(fd.get("id"));
    // Foreign key (on delete restrict) blocks this while products use the category.
    check(await db.from("categories").delete().eq("id", id));
    revalidatePath("/admin/categories");
  });
}
