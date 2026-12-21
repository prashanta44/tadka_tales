"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminAction, check, str, UserError, type ActionResult } from "@/lib/admin/action";
import { MEDIA_KINDS, storeImage } from "@/lib/admin/media";

export async function uploadMedia(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  return adminAction("admin", async ({ user }) => {
    const file = fd.get("file");
    if (!(file instanceof File)) throw new UserError("Choose an image to upload.");
    const alt = str(fd, "alt");
    if (!alt) throw new UserError("Describe the image (alt text) so screen reader users know what it shows.");
    const kind = z.enum(MEDIA_KINDS).parse(str(fd, "kind") || "general");
    await storeImage(file, { kind, alt, userId: user.id });
    revalidatePath("/admin/media");
    return { ok: true, message: "Uploaded." };
  });
}

export async function updateMediaAlt(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  return adminAction("admin", async ({ db }) => {
    const alt = z.string().trim().min(1, "Alt text can't be empty.").max(200).parse(str(fd, "alt"));
    check(await db.from("media_assets").update({ alt }).eq("id", z.uuid().parse(fd.get("id"))));
    revalidatePath("/admin/media");
    return { ok: true };
  });
}

export async function deleteMedia(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  return adminAction("admin", async ({ db }) => {
    const id = z.uuid().parse(fd.get("id"));
    const asset = check(await db.from("media_assets").select("path, url").eq("id", id).single());
    // Refuse to delete images that are still shown somewhere on the site.
    const [products, categories, blocks, settings] = await Promise.all([
      db.from("products").select("name").eq("image_url", asset.url).limit(3),
      db.from("categories").select("name").eq("image_url", asset.url).limit(3),
      db.from("content_blocks").select("key, data"),
      db.from("site_settings").select("key, value"),
    ]);
    const usedBy = [
      ...(products.data ?? []).map((p) => `dish “${p.name}”`),
      ...(categories.data ?? []).map((c) => `category “${c.name}”`),
      ...(blocks.data ?? []).filter((b) => JSON.stringify(b.data).includes(asset.url)).map((b) => `content block ${b.key}`),
      ...(settings.data ?? []).filter((s) => JSON.stringify(s.value).includes(asset.url)).map((s) => `${s.key} settings`),
    ];
    if (usedBy.length) throw new UserError(`Still used by ${usedBy.slice(0, 3).join(", ")}. Replace it there first.`);
    check(await db.storage.from("media").remove([asset.path]));
    check(await db.from("media_assets").delete().eq("id", id));
    revalidatePath("/admin/media");
  });
}
