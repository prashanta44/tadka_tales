"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminAction, bool, check, str, type ActionResult } from "@/lib/admin/action";
import { istDayStart, addDays } from "@/lib/admin/format";
import { rupeesToPaise } from "@/lib/money";

const optionalInt = z.union([z.literal("").transform(() => null), z.coerce.number().int().positive()]);
const optionalRupees = z.union([
  z.literal("").transform(() => null),
  z
    .string()
    .regex(/^\d{1,6}(\.\d{1,2})?$/, "Enter an amount in rupees")
    .transform((v) => rupeesToPaise(v)),
]);
const day = z.union([z.literal("").transform(() => null), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]);

const schema = z
  .object({
    code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,20}$/, "3–20 letters or numbers, no spaces."),
    description: z.string().trim().max(200),
    discount_type: z.enum(["percent", "fixed", "free_delivery"]),
    value: z.string().trim(),
    min_order_paise: optionalRupees,
    max_discount_paise: optionalRupees,
    starts: day,
    ends: day,
    usage_limit: optionalInt,
    per_customer_limit: optionalInt,
    is_active: z.boolean(),
    product_ids: z.array(z.uuid()),
  })
  .transform((c, ctx) => {
    let discount_value = 0;
    if (c.discount_type === "percent") {
      discount_value = Number(c.value);
      if (!Number.isInteger(discount_value) || discount_value < 1 || discount_value > 90) ctx.addIssue({ code: "custom", message: "Enter a whole percent from 1 to 90.", path: ["value"] });
    } else if (c.discount_type === "fixed") {
      if (!/^\d{1,6}(\.\d{1,2})?$/.test(c.value) || Number(c.value) <= 0) ctx.addIssue({ code: "custom", message: "Enter the amount off in rupees.", path: ["value"] });
      else discount_value = rupeesToPaise(c.value);
    }
    const starts_at = c.starts ? istDayStart(c.starts) : null;
    // End date is inclusive: the code works until midnight at the end of that day (IST).
    const ends_at = c.ends ? istDayStart(addDays(c.ends, 1)) : null;
    if (starts_at && ends_at && ends_at <= starts_at) ctx.addIssue({ code: "custom", message: "End date must be after the start date.", path: ["ends"] });
    return {
      code: c.code,
      description: c.description,
      discount_type: c.discount_type,
      discount_value,
      min_order_paise: c.min_order_paise ?? 0,
      max_discount_paise: c.discount_type === "percent" ? c.max_discount_paise : null,
      starts_at,
      ends_at,
      usage_limit: c.usage_limit,
      per_customer_limit: c.per_customer_limit,
      is_active: c.is_active,
      product_ids: c.product_ids.length ? c.product_ids : null,
    };
  });

export async function saveCoupon(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  return adminAction("admin", async ({ db }) => {
    const values = schema.parse({
      code: str(fd, "code"),
      description: str(fd, "description"),
      discount_type: str(fd, "discount_type"),
      value: str(fd, "value"),
      min_order_paise: str(fd, "min_order"),
      max_discount_paise: str(fd, "max_discount"),
      starts: str(fd, "starts"),
      ends: str(fd, "ends"),
      usage_limit: str(fd, "usage_limit"),
      per_customer_limit: str(fd, "per_customer_limit"),
      is_active: bool(fd, "is_active"),
      product_ids: fd.getAll("product_ids").map(String),
    });
    const id = str(fd, "id");
    if (id) check(await db.from("coupons").update(values).eq("id", z.uuid().parse(id)));
    else check(await db.from("coupons").insert(values));
    revalidatePath("/admin/offers");
    return { ok: true, message: id ? "Coupon saved." : "Coupon created." };
  });
}

export async function toggleCoupon(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  return adminAction("admin", async ({ db }) => {
    check(await db.from("coupons").update({ is_active: str(fd, "value") === "true" }).eq("id", z.uuid().parse(fd.get("id"))));
    revalidatePath("/admin/offers");
  });
}
