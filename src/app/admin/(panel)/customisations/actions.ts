"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminAction, bool, check, str, type ActionResult } from "@/lib/admin/action";
import { rupeesToPaise } from "@/lib/money";

const groupSchema = z
  .object({
    name: z.string().trim().min(2, "Enter a name.").max(60),
    kind: z.enum(["addon", "choice", "spice"]),
    min_select: z.coerce.number().int().min(0).max(20),
    max_select: z.coerce.number().int().min(1).max(20),
    sort_order: z.coerce.number().int().min(-1000).max(1000),
  })
  .refine((g) => g.max_select >= g.min_select, { message: "Maximum must be at least the minimum.", path: ["max_select"] });

export async function saveGroup(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  return adminAction("admin", async ({ db }) => {
    const values = groupSchema.parse({
      name: str(fd, "name"),
      kind: str(fd, "kind"),
      min_select: str(fd, "min_select") || "0",
      max_select: str(fd, "max_select") || "1",
      sort_order: str(fd, "sort_order") || "0",
    });
    const id = str(fd, "id");
    if (id) check(await db.from("modifier_groups").update(values).eq("id", z.uuid().parse(id)));
    else check(await db.from("modifier_groups").insert(values));
    revalidatePath("/admin/customisations");
    return { ok: true, message: id ? "Saved." : "Group added." };
  });
}

export async function deleteGroup(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  return adminAction("admin", async ({ db }) => {
    check(await db.from("modifier_groups").delete().eq("id", z.uuid().parse(fd.get("id"))));
    revalidatePath("/admin/customisations");
  });
}

const optionSchema = z.object({
  name: z.string().trim().min(1, "Enter a name.").max(60),
  price_paise: z
    .string()
    .trim()
    .regex(/^\d{1,5}(\.\d{1,2})?$/, "Enter the extra price in rupees, e.g. 0 or 40")
    .transform((v) => rupeesToPaise(v)),
  is_available: z.boolean(),
  sort_order: z.coerce.number().int().min(-1000).max(1000),
});

export async function saveOption(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  return adminAction("admin", async ({ db }) => {
    const values = optionSchema.parse({
      name: str(fd, "name"),
      price_paise: str(fd, "price") || "0",
      is_available: bool(fd, "is_available"),
      sort_order: str(fd, "sort_order") || "0",
    });
    const id = str(fd, "id");
    if (id) check(await db.from("modifier_options").update(values).eq("id", z.uuid().parse(id)));
    else check(await db.from("modifier_options").insert({ ...values, group_id: z.uuid().parse(fd.get("group_id")) }));
    revalidatePath("/admin/customisations");
    return { ok: true, message: "Saved." };
  });
}

export async function deleteOption(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  return adminAction("admin", async ({ db }) => {
    check(await db.from("modifier_options").delete().eq("id", z.uuid().parse(fd.get("id"))));
    revalidatePath("/admin/customisations");
  });
}
