"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { fieldErrors, loginSchema, passwordSchema, registerSchema, safeNext } from "@/lib/validation";
import { publicEnv } from "@/lib/public-env";

export interface AuthState {
  error?: string;
  fields?: Record<string, string>;
  message?: string;
}

const field = (fd: FormData, k: string) => String(fd.get(k) ?? "");

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = loginSchema.safeParse({ email: field(formData, "email"), password: field(formData, "password"), next: field(formData, "next") });
  if (!parsed.success) return { fields: fieldErrors(parsed.error) };
  const ip = await clientIp();
  // Limit per IP and per account to slow down password guessing.
  const allowed = (await rateLimit("login-ip", ip, 20, 900)) && (await rateLimit("login-email", parsed.data.email, 8, 900));
  if (!allowed) return { error: "Too many sign-in attempts. Wait 15 minutes and try again." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: parsed.data.email, password: parsed.data.password });
  if (error) return { error: "That email and password don't match." };
  redirect(safeNext(parsed.data.next));
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = registerSchema.safeParse({ fullName: field(formData, "fullName"), email: field(formData, "email"), password: field(formData, "password") });
  if (!parsed.success) return { fields: fieldErrors(parsed.error) };
  if (!(await rateLimit("signup", await clientIp(), 5, 3600))) return { error: "Too many sign-ups from this network. Try again later." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${publicEnv.siteUrl}/auth/callback?next=/account`,
    },
  });
  if (error) {
    if (error.code === "weak_password") return { fields: { password: "Choose a stronger password." } };
    // Don't reveal whether the email is already registered.
    return { message: "Check your email to finish creating your account." };
  }
  if (data.session) redirect("/account");
  return { message: "Check your email to finish creating your account." };
}

export async function requestPasswordReset(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = z.email().safeParse(formData.get("email"));
  if (!email.success) return { fields: { email: "Enter a valid email address." } };
  if (!(await rateLimit("reset", await clientIp(), 5, 3600))) return { error: "Too many requests. Try again later." };
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email.data, { redirectTo: `${publicEnv.siteUrl}/auth/callback?next=/reset-password` });
  // Same response whether or not the account exists.
  return { message: "If that email has an account, we've sent a reset link." };
}

export async function updatePassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const password = passwordSchema.safeParse(formData.get("password"));
  if (!password.success) return { fields: { password: password.error.issues[0].message } };
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return { error: "Your reset link has expired. Request a new one." };
  const { error } = await supabase.auth.updateUser({ password: password.data });
  if (error) return { error: "Couldn't update your password. Try a different one." };
  redirect("/account?updated=password");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
