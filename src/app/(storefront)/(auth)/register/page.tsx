import type { Metadata } from "next";
import { AuthShell } from "../auth-shell";
import { RegisterForm } from "../auth-forms";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default function RegisterPage() {
  return (
    <AuthShell title="Create an account" intro="Save your addresses, see past orders and reorder in two taps. You can always order as a guest.">
      <RegisterForm />
    </AuthShell>
  );
}
