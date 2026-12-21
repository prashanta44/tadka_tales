"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminAction, bool, check, str, type ActionResult } from "@/lib/admin/action";
import { rupeesToPaise } from "@/lib/money";

const schema = z.object({
  pincode: z.string().trim().regex(/^[1-9]\d{5}$/, "Enter a 6-digit PIN code."),
  area_name: z.string().trim().min(2, "Enter the area name.").max(80),
  delivery_fee_paise: z.union([
    z.literal("").transform(() => null),
    z
      .string()
      .regex(/^\d{1,5}(\.\d{1,2})?$/, "Enter the fee in rupees")
      .transform((v) => rupeesToPaise(v)),
  ]),
  eta_minutes: z.coerce.number().int().min(5).max(240),
  is_active: z.boolean(),
});

export async function saveZone(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  return adminAction("admin", async ({ db }) => {
    const values = schema.parse({
      pincode: str(fd, "pincode"),
      area_name: str(fd, "area_name"),
      delivery_fee_paise: str(fd, "fee"),
      eta_minutes: str(fd, "eta_minutes") || "40",
      is_active: bool(fd, "is_active"),
    });
    const id = str(fd, "id");
    if (id) check(await db.from("delivery_zones").update(values).eq("id", z.uuid().parse(id)));
    else check(await db.from("delivery_zones").insert(values));
    revalidatePath("/admin/delivery");
    return { ok: true, message: id ? "Saved." : "Zone added." };
  });
}

export async function deleteZone(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  return adminAction("admin", async ({ db }) => {
    check(await db.from("delivery_zones").delete().eq("id", z.uuid().parse(fd.get("id"))));
    revalidatePath("/admin/delivery");
  });
}
