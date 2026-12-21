import "server-only";
import { createClient } from "@/lib/supabase/server";
import { UserError } from "./action";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const MEDIA_KINDS = ["product", "ingredient", "banner", "mascot", "logo", "general"] as const;
export type MediaKind = (typeof MEDIA_KINDS)[number];

type Mime = "image/jpeg" | "image/png" | "image/webp" | "image/avif";
const EXT: Record<Mime, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };

/** Identifies the real file type from its first bytes. The browser-supplied type is not trusted. */
export function sniffImage(bytes: Uint8Array): Mime | null {
  const b = bytes;
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return "image/png";
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (ascii(4, 8) === "ftyp" && ["avif", "avis"].includes(ascii(8, 12))) return "image/avif";
  return null;
}

/** Reads width and height from PNG, JPEG and WebP headers when it can; otherwise null. */
export function imageSize(b: Uint8Array, mime: Mime): { width: number; height: number } | null {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  try {
    if (mime === "image/png") return { width: dv.getUint32(16), height: dv.getUint32(20) };
    if (mime === "image/webp") {
      const chunk = String.fromCharCode(...b.slice(12, 16));
      if (chunk === "VP8X") return { width: 1 + (b[24] | (b[25] << 8) | (b[26] << 16)), height: 1 + (b[27] | (b[28] << 8) | (b[29] << 16)) };
      if (chunk === "VP8 ") return { width: dv.getUint16(26, true) & 0x3fff, height: dv.getUint16(28, true) & 0x3fff };
      if (chunk === "VP8L") {
        const bits = dv.getUint32(21, true);
        return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
      }
    }
    if (mime === "image/jpeg") {
      let i = 2;
      while (i < b.length - 9) {
        if (b[i] !== 0xff) return null;
        const marker = b[i + 1];
        const len = dv.getUint16(i + 2);
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { height: dv.getUint16(i + 5), width: dv.getUint16(i + 7) };
        i += 2 + len;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export class UploadError extends UserError {}

/**
 * Validates and stores an image in the public `media` bucket and records it in media_assets.
 * Runs with the admin's own session: storage and table policies both require the admin role.
 */
export async function storeImage(file: File, opts: { kind: MediaKind; alt: string; userId: string }) {
  if (!file || file.size === 0) throw new UploadError("Choose an image to upload.");
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError("Images must be 5 MB or smaller.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = sniffImage(bytes);
  if (!mime) throw new UploadError("Use a JPEG, PNG, WebP or AVIF image.");
  const size = imageSize(bytes, mime);

  const now = new Date();
  const path = `${opts.kind}/${now.getUTCFullYear()}/${crypto.randomUUID()}.${EXT[mime]}`;
  const db = await createClient();
  const up = await db.storage.from("media").upload(path, bytes, { contentType: mime, cacheControl: "31536000", upsert: false });
  if (up.error) throw new UploadError("The upload failed. Try again.");
  const url = db.storage.from("media").getPublicUrl(path).data.publicUrl;

  const { data, error } = await db
    .from("media_assets")
    .insert({ path, url, alt: opts.alt.slice(0, 200), mime, size_bytes: file.size, width: size?.width ?? null, height: size?.height ?? null, kind: opts.kind, created_by: opts.userId })
    .select("id, url")
    .single();
  if (error) {
    await db.storage.from("media").remove([path]);
    throw new UploadError("The upload failed. Try again.");
  }
  return data;
}
