import type { Metadata } from "next";
import { AuthShell } from "../auth-shell";
import { LoginForm } from "../auth-forms";
import { safeNext } from "@/lib/validation";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  return (
    <AuthShell title="Welcome back" intro="Sign in for saved addresses and your order history.">
      <LoginForm next={safeNext(typeof next === "string" ? next : null)} />
    </AuthShell>
  );
}
