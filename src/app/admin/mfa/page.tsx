import { redirect } from "next/navigation";
import { getSessionUser, getStaffRole } from "@/lib/auth";
import { MfaFlow } from "./mfa-flow";

export const metadata = { title: "Two-step verification" };

export default async function MfaPage() {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login");
  const { assigned } = await getStaffRole();
  if (!assigned) redirect("/admin/login?error=forbidden");
  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <div className="w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-sm">
        <h1 className="font-sans text-2xl font-bold tracking-normal [font-variation-settings:'wdth'_100]">Two-step verification</h1>
        <p className="mt-1 text-sm text-neutral-600">Admin accounts use an authenticator app (Google Authenticator, 1Password, Authy…) as a second step.</p>
        <MfaFlow />
      </div>
    </main>
  );
}
