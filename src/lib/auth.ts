import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { serverEnv } from "@/lib/env";
import type { AppRole } from "@/types/domain";

export interface SessionUser {
  id: string;
  email: string | null;
  aal: "aal1" | "aal2";
}

/** The verified current user (JWT signature checked via getClaims), or null. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  const c = data.claims as { sub: string; email?: string; aal?: string };
  return { id: c.sub, email: c.email ?? null, aal: c.aal === "aal2" ? "aal2" : "aal1" };
});

export interface StaffUser extends SessionUser {
  role: AppRole;
}

/**
 * Role from the trusted user_roles table (never from user metadata). The database applies the
 * same rule in RLS via public.current_role_name().
 */
export const getStaffRole = cache(async (): Promise<{ assigned: AppRole | null; effective: AppRole | null }> => {
  const user = await getSessionUser();
  if (!user) return { assigned: null, effective: null };
  const supabase = await createClient();
  const [{ data: row }, { data: effective }] = await Promise.all([
    supabase.from("user_roles").select("role").eq("user_id", user.id).maybeSingle(),
    // Applies the database's MFA rule (site_settings.security.require_admin_mfa).
    supabase.rpc("current_role_name"),
  ]);
  return { assigned: (row?.role as AppRole | undefined) ?? null, effective: (effective as AppRole | null) ?? null };
});

const RANK: Record<AppRole, number> = { staff: 1, admin: 2, owner: 3 };

export type StaffCheck =
  | { ok: true; user: StaffUser }
  | { ok: false; reason: "signed_out" | "not_staff" | "mfa_required" | "insufficient_role" };

export async function checkStaff(min: AppRole = "staff"): Promise<StaffCheck> {
  const user = await getSessionUser();
  if (!user) return { ok: false, reason: "signed_out" };
  const { assigned, effective } = await getStaffRole();
  const role = assigned;
  if (!role) return { ok: false, reason: "not_staff" };
  if ((serverEnv.adminRequireMfa || !effective) && user.aal !== "aal2") return { ok: false, reason: "mfa_required" };
  if (!effective) return { ok: false, reason: "not_staff" };
  if (RANK[role] < RANK[min]) return { ok: false, reason: "insufficient_role" };
  return { ok: true, user: { ...user, role } };
}

/** For admin pages: redirects instead of rendering anything sensitive. */
export async function requireStaffPage(min: AppRole = "staff"): Promise<StaffUser> {
  const check = await checkStaff(min);
  if (check.ok) return check.user;
  if (check.reason === "signed_out") redirect("/admin/login");
  if (check.reason === "mfa_required") redirect("/admin/mfa");
  redirect("/admin/login?error=forbidden");
}

export class AuthError extends Error {
  constructor(public reason: string) {
    super("Not allowed");
  }
}

/** For Server Actions and Route Handlers. Throws so callers can't forget to stop. */
export async function requireStaff(min: AppRole = "staff"): Promise<StaffUser> {
  const check = await checkStaff(min);
  if (!check.ok) throw new AuthError(check.reason);
  return check.user;
}
