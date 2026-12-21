import "server-only";
import { z } from "zod";
import { AuthError, requireStaff, type StaffUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fieldErrors } from "@/lib/validation";
import type { AppRole } from "@/types/domain";

export interface ActionResult {
  ok?: boolean;
  error?: string;
  fields?: Record<string, string>;
  message?: string;
}

type Db = Awaited<ReturnType<typeof createClient>>;

/** An error whose message is safe and useful to show to the admin. */
export class UserError extends Error {}

/**
 * Every admin mutation goes through here: role check first (server), then the work runs with the
 * user's own session so RLS enforces the same rule in the database.
 */
export async function adminAction(
  min: AppRole,
  fn: (ctx: { user: StaffUser; db: Db }) => Promise<ActionResult | void>,
): Promise<ActionResult> {
  try {
    const user = await requireStaff(min);
    const db = await createClient();
    return (await fn({ user, db })) ?? { ok: true };
  } catch (e) {
    if (e instanceof AuthError) return { error: e.reason === "mfa_required" ? "Verify with your authenticator app first." : "You don't have permission to do that." };
    if (e instanceof z.ZodError) return { error: "Check the highlighted fields.", fields: fieldErrors(e) };
    if (e instanceof UserError) return { error: e.message };
    if (isNextControlFlow(e)) throw e;
    console.error("admin action failed", (e as Error).message);
    return { error: dbMessage(e) };
  }
}

function isNextControlFlow(e: unknown) {
  const digest = (e as { digest?: string })?.digest;
  return typeof digest === "string" && (digest.startsWith("NEXT_REDIRECT") || digest === "NEXT_NOT_FOUND");
}

function dbMessage(e: unknown) {
  const err = e as { code?: string; message?: string };
  if (err.code === "23505") return "That already exists. Use a different name, code or slug.";
  if (err.code === "23503") return "It's still in use, so it can't be removed. Archive or deactivate it instead.";
  if (err.code === "23514") return "One of the values isn't allowed. Check the numbers and try again.";
  if (err.code === "42501") return "You don't have permission to do that.";
  if (err.message?.includes("INVALID_TRANSITION")) return "That status change isn't allowed from the current status.";
  if (err.message?.includes("PAYMENT_PENDING")) return "This online order hasn't been paid yet, so it can't be accepted.";
  return "Something went wrong. Nothing was changed.";
}

/**
 * Throws the Supabase error so adminAction can translate it. Typed as non-null for .single()
 * reads (which error when the row is missing); for maybeSingle() and writes without .select(),
 * callers must still treat the value as possibly empty.
 */
export function check<T>(res: { data: T; error: unknown }): NonNullable<T> {
  if (res.error) throw res.error;
  return res.data as NonNullable<T>;
}

// Form helpers
export const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
export const bool = (fd: FormData, k: string) => fd.get(k) === "on" || fd.get(k) === "true";
export const list = (fd: FormData, k: string) =>
  str(fd, k)
    .split(/[\n,]/)
    .map((s) => s.trim())
    .filter(Boolean);
