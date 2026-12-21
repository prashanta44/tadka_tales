import type { Metadata } from "next";
import { getSettings } from "@/lib/data/site";
import { kitchenState } from "@/lib/hours";
import { getSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isTestMode, onlinePaymentMode } from "@/lib/payments/razorpay";
import { CheckoutForm, type SavedAddress } from "@/components/checkout/checkout-form";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage() {
  const [settings, user] = await Promise.all([getSettings(), getSessionUser()]);
  let addresses: SavedAddress[] = [];
  let profile: { full_name: string | null; phone: string | null } | null = null;
  if (user) {
    const db = await createClient();
    const [a, p] = await Promise.all([
      db.from("addresses").select("id, label, recipient_name, phone, line1, line2, landmark, city, pincode, is_default").order("is_default", { ascending: false }),
      db.from("profiles").select("full_name, phone").eq("id", user.id).maybeSingle(),
    ]);
    addresses = (a.data ?? []) as SavedAddress[];
    profile = p.data;
  }
  const o = settings.ordering;
  const mode = onlinePaymentMode();
  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-24 pt-8 md:px-8 md:pt-12">
      <h1 className="text-[length:var(--text-giant)] [font-variation-settings:'wdth'_75]">Checkout</h1>
      <CheckoutForm
        kitchen={kitchenState(settings.hours, o)}
        options={{
          pickup: o.pickup_enabled,
          cod: o.cod_enabled,
          online: o.online_enabled && mode !== "off",
          onlineTestMode: mode === "razorpay" && isTestMode(),
          onlineDemo: mode === "demo",
          onlineUnconfigured: o.online_enabled && mode === "off",
        }}
        signedIn={Boolean(user)}
        addresses={addresses}
        defaults={{ name: profile?.full_name ?? "", phone: profile?.phone ?? "", email: user?.email ?? "" }}
        brandName={settings.brand.name}
      />
    </div>
  );
}
