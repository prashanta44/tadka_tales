"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validation";
import { checkStaff } from "@/lib/auth";

export async function adminSignIn(_prev: { error?: string }, formData: FormData): Promise<{ error?: string }> {
  const parsed = loginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { error: "Enter your email and password." };

  const ip = await clientIp();
  const allowed = (await rateLimit("admin-login-ip", ip, 10, 900)) && (await rateLimit("admin-login-email", parsed.data.email, 5, 900));
  if (!allowed) return { error: "Too many attempts. Wait 15 minutes and try again." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: "That email and password don't match an admin account." };

  const check = await checkStaff();
  if (!check.ok) {
    if (check.reason === "mfa_required") redirect("/admin/mfa");
    // Signed in, but not staff: end the session rather than leave a half-authorised state.
    await supabase.auth.signOut();
    return { error: "That email and password don't match an admin account." };
  }
  redirect("/admin");
}

export async function adminSignOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}
