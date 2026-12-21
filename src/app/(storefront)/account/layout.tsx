import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { signOut } from "../(auth)/actions";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/account");
  return (
    <div className="mx-auto max-w-[1100px] px-4 pb-24 pt-10 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-charcoal pb-4">
        <h1 className="text-[length:var(--text-big)]">Your account</h1>
        <nav aria-label="Account" className="flex items-center gap-1">
          <Link href="/account" className="rounded-full px-3 py-2 font-semibold hover:bg-cream-deep">
            Details
          </Link>
          <Link href="/account/orders" className="rounded-full px-3 py-2 font-semibold hover:bg-cream-deep">
            Orders
          </Link>
          <form action={signOut}>
            <button className="rounded-full px-3 py-2 font-semibold hover:bg-cream-deep">Sign out</button>
          </form>
        </nav>
      </div>
      {children}
    </div>
  );
}
