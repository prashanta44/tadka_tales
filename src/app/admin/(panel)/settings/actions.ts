"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminAction, bool, check, str, UserError, type ActionResult } from "@/lib/admin/action";
import { settingsSchemas, type SettingsKey } from "@/lib/content-schemas";
import { rupeesToPaise } from "@/lib/money";

const paise = (fd: FormData, k: string) => {
  const v = str(fd, k) || "0";
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(v)) throw new UserError(`“${v}” isn't an amount in rupees. Use numbers like 49 or 49.50.`);
  return rupeesToPaise(v);
};
const int = (fd: FormData, k: string) => Number.parseInt(str(fd, k) || "0", 10);

/** Builds the settings object for a key from its form fields. Validation happens afterwards. */
function fromForm(key: SettingsKey, fd: FormData): unknown {
  switch (key) {
    case "brand":
      return { name: str(fd, "name"), tagline: str(fd, "tagline"), logo_url: str(fd, "logo_url") || null, favicon_url: str(fd, "favicon_url") || null };
    case "contact":
      return { phone: str(fd, "phone"), whatsapp: str(fd, "whatsapp"), email: str(fd, "email"), address: str(fd, "address"), map_url: str(fd, "map_url") };
    case "seo":
      return { title: str(fd, "title"), description: str(fd, "description"), og_image_url: str(fd, "og_image_url") || null };
    case "social":
      return { instagram: str(fd, "instagram"), facebook: str(fd, "facebook"), x: str(fd, "x"), youtube: str(fd, "youtube") };
    case "security":
      return { require_admin_mfa: bool(fd, "require_admin_mfa") };
    case "ordering":
      return {
        delivery_fee_paise: paise(fd, "delivery_fee"),
        free_delivery_threshold_paise: paise(fd, "free_delivery_threshold"),
        min_order_paise: paise(fd, "min_order"),
        tax_percent: Number(str(fd, "tax_percent") || "0"),
        pickup_enabled: bool(fd, "pickup_enabled"),
        cod_enabled: bool(fd, "cod_enabled"),
        online_enabled: bool(fd, "online_enabled"),
        temporarily_closed: bool(fd, "temporarily_closed"),
        closed_message: str(fd, "closed_message"),
        base_eta_minutes: int(fd, "base_eta_minutes"),
      };
    case "hours":
      return {
        timezone: "Asia/Kolkata",
        days: [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, open: str(fd, `open_${day}`), close: str(fd, `close_${day}`), closed: bool(fd, `closed_${day}`) })),
      };
  }
}

export async function saveSettings(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const key = z.enum(Object.keys(settingsSchemas) as [SettingsKey, ...SettingsKey[]]).safeParse(fd.get("key"));
  if (!key.success) return { error: "Unknown settings group." };
  // Turning admin MFA on or off is reserved for the owner.
  return adminAction(key.data === "security" ? "owner" : "admin", async ({ db, user }) => {
    const value = settingsSchemas[key.data].parse(fromForm(key.data, fd));
    check(await db.from("site_settings").upsert({ key: key.data, value, updated_by: user.id }));
    revalidatePath("/", "layout");
    return { ok: true, message: "Settings saved." };
  });
}
