"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminAction, check, str, UserError, type ActionResult } from "@/lib/admin/action";
import { BLOCK_STYLES, contentSchemas, isBlockKey } from "@/lib/content-schemas";

function blockKey(fd: FormData) {
  const key = str(fd, "key");
  if (!isBlockKey(key)) throw new UserError("Unknown content block.");
  return key;
}

/** Saves the editor's content as the block's draft, and optionally publishes it. */
export async function saveContent(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  return adminAction("admin", async ({ db, user }) => {
    const key = blockKey(fd);
    const raw = str(fd, "data");
    if (raw.length > 200_000) throw new UserError("That's too much content for one block.");
    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch {
      throw new UserError("The content couldn't be read. Reload the page and try again.");
    }
    const data = contentSchemas[key].parse(json);
    const style = z.enum(BLOCK_STYLES).parse(str(fd, "style") || "default");

    const existing = check(await db.from("content_revisions").select("id").eq("block_key", key).eq("status", "draft").maybeSingle());
    if (existing) check(await db.from("content_revisions").update({ data, style, created_by: user.id }).eq("id", existing.id));
    else check(await db.from("content_revisions").insert({ block_key: key, data, style, status: "draft", created_by: user.id }));

    if (str(fd, "intent") === "publish") {
      check(await db.rpc("admin_publish_block", { p_key: key }));
      revalidatePath("/", "layout");
      revalidatePath("/admin/content");
      return { ok: true, message: "Published. The live site now shows this version." };
    }
    revalidatePath("/admin/content");
    return { ok: true, message: "Draft saved. Preview it, then publish when ready." };
  });
}

export async function discardDraft(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  return adminAction("admin", async ({ db }) => {
    const key = blockKey(fd);
    check(await db.from("content_revisions").delete().eq("block_key", key).eq("status", "draft"));
    revalidatePath("/admin/content");
    return { ok: true, message: "Draft discarded." };
  });
}

/** Copies an older published version into the draft, to review before re-publishing. */
export async function restoreRevision(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  return adminAction("admin", async ({ db, user }) => {
    const key = blockKey(fd);
    const rev = check(await db.from("content_revisions").select("data, style").eq("id", z.uuid().parse(fd.get("id"))).eq("block_key", key).single());
    check(await db.from("content_revisions").delete().eq("block_key", key).eq("status", "draft"));
    check(await db.from("content_revisions").insert({ block_key: key, data: rev.data, style: rev.style, status: "draft", created_by: user.id }));
    revalidatePath(`/admin/content/${key}`);
    return { ok: true, message: "Older version loaded as a draft." };
  });
}

export async function setBlockEnabled(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  return adminAction("admin", async ({ db }) => {
    const key = blockKey(fd);
    check(await db.from("content_blocks").update({ enabled: str(fd, "value") === "true" }).eq("key", key));
    revalidatePath("/", "layout");
    revalidatePath("/admin/content");
  });
}

export async function moveBlock(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  return adminAction("admin", async ({ db }) => {
    const key = blockKey(fd);
    const dir = str(fd, "dir") === "up" ? -1 : 1;
    const page = key.split(".")[0];
    const rows = check(await db.from("content_blocks").select("key, position").eq("page", page).order("position")) as { key: string; position: number }[];
    const i = rows.findIndex((r) => r.key === key);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= rows.length) return;
    [rows[i], rows[j]] = [rows[j], rows[i]];
    for (const [n, r] of rows.entries()) {
      if (r.position !== (n + 1) * 10) check(await db.from("content_blocks").update({ position: (n + 1) * 10 }).eq("key", r.key));
    }
    revalidatePath("/", "layout");
    revalidatePath("/admin/content");
  });
}
