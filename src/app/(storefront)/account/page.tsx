import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { AddressForm, ProfileForm } from "./forms";
import { deleteAddress, makeDefaultAddress } from "./actions";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

export default async function AccountPage({ searchParams }: PageProps<"/account">) {
  const user = (await getSessionUser())!;
  const db = await createClient();
  const [{ data: profile }, { data: addresses }, sp] = await Promise.all([
    db.from("profiles").select("full_name, phone").eq("id", user.id).maybeSingle(),
    db.from("addresses").select("*").order("created_at"),
    searchParams,
  ]);
  return (
    <div className="mt-8 grid gap-12 md:grid-cols-2">
      <section aria-labelledby="details">
        <h2 id="details" className="text-3xl">Details</h2>
        {sp.updated === "password" && <p className="mt-3 rounded-xl bg-turmeric px-4 py-2 font-semibold">Password updated.</p>}
        <p className="mt-2 text-ink-soft">Signed in as {user.email}</p>
        <ProfileForm defaults={{ fullName: profile?.full_name ?? "", phone: profile?.phone ?? "" }} />
      </section>
      <section aria-labelledby="addr">
        <h2 id="addr" className="text-3xl">Saved addresses</h2>
        {addresses && addresses.length > 0 ? (
          <ul className="mt-4 space-y-3">
            {addresses.map((a) => (
              <li key={a.id} className="rounded-2xl border-2 border-charcoal p-4">
                <p className="font-bold">
                  {a.label} {a.is_default && <span className="ml-1 rounded-full bg-turmeric px-2 py-0.5 text-xs">Default</span>}
                </p>
                <p className="text-sm">
                  {a.recipient_name}, {a.phone}
                </p>
                <p className="text-sm text-ink-soft">{[a.line1, a.line2, a.landmark, a.city, a.pincode].filter(Boolean).join(", ")}</p>
                <div className="mt-2 flex gap-3 text-sm font-semibold">
                  {!a.is_default && (
                    <form action={makeDefaultAddress}>
                      <input type="hidden" name="id" value={a.id} />
                      <button className="underline underline-offset-4">Make default</button>
                    </form>
                  )}
                  <form action={deleteAddress}>
                    <input type="hidden" name="id" value={a.id} />
                    <button className="text-chilli-deep underline underline-offset-4">Delete</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-ink-soft">No saved addresses yet. Add one below or tick “Save this address” at checkout.</p>
        )}
        <AddressForm />
      </section>
    </div>
  );
}
