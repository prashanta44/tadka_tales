import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { createServiceClient } from "@/lib/supabase/server";

/** Best-effort client IP from proxy headers (Vercel sets x-forwarded-for). */
export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

/**
 * Fixed-window rate limit stored in Postgres. Keys are hashed so no raw IPs or emails are stored.
 * Fails closed: if the limiter itself errors, the request is refused.
 */
export async function rateLimit(bucket: string, identifier: string, max: number, windowSeconds: number) {
  const key = `${bucket}:${createHash("sha256").update(identifier.toLowerCase()).digest("hex").slice(0, 32)}`;
  const { data, error } = await createServiceClient().rpc("rate_limit_hit", {
    p_key: key,
    p_max: max,
    p_window_seconds: windowSeconds,
  });
  if (error) {
    // Network failures carry no code, only a message.
    console.error("rate limiter unavailable", error.code || error.message);
    return false;
  }
  return data === true;
}
