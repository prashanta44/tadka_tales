import type { Metadata } from "next";
import { AuthShell } from "../auth-shell";
import { ForgotForm } from "../auth-forms";

export const metadata: Metadata = { title: "Reset your password", robots: { index: false } };

export default function ForgotPage() {
  return (
    <AuthShell title="Reset your password" intro="We'll email you a link to choose a new one.">
      <ForgotForm />
    </AuthShell>
  );
}
