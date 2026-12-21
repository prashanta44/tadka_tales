import type { Metadata } from "next";
import { AuthShell } from "../auth-shell";
import { ResetForm } from "../auth-forms";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

export default function ResetPage() {
  return (
    <AuthShell title="Choose a new password">
      <ResetForm />
    </AuthShell>
  );
}
