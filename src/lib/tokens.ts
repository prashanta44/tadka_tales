import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { serverEnv } from "@/lib/env";

/** A 256-bit random token for guest order access. Only its keyed hash is stored. */
export function newAccessToken() {
  return randomBytes(32).toString("base64url");
}

export function hashAccessToken(token: string) {
  return createHmac("sha256", serverEnv.orderTokenSecret).update(token).digest("hex");
}

export function safeEqualHex(a: string, b: string) {
  const ab = Buffer.from(a, "hex");
  const bb = Buffer.from(b, "hex");
  return ab.length === bb.length && ab.length > 0 && timingSafeEqual(ab, bb);
}

export function verifyAccessToken(token: string, storedHash: string) {
  if (!token || token.length > 100) return false;
  return safeEqualHex(hashAccessToken(token), storedHash);
}
