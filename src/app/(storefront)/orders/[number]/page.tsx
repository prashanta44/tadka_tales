import type { Metadata } from "next";
import Link from "next/link";
import { getOrderForViewer } from "@/lib/order-view";
import { OrderTracker } from "@/components/orders/order-tracker";
import { Mascot } from "@/components/brand/mascot";

export const metadata: Metadata = { title: "Your order", robots: { index: false, follow: false } };

export default async function OrderPage({ params, searchParams }: PageProps<"/orders/[number]">) {
  const [{ number }, sp] = await Promise.all([params, searchParams]);
  const token = typeof sp.t === "string" ? sp.t : null;
  const order = await getOrderForViewer(number, token);
  if (!order) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
        <Mascot mood="surprised" className="h-36 w-28" />
        <h1 className="mt-4 text-5xl">We couldn&apos;t open that order</h1>
        <p className="mt-3 text-ink-soft">The link may be incomplete. Use the link from your confirmation, sign in, or look it up with your phone number.</p>
        <div className="mt-6 flex gap-3">
          <Link href="/track" className="btn btn-turmeric">
            Look up an order
          </Link>
          <Link href="/login" className="btn btn-cream">
            Sign in
          </Link>
        </div>
      </div>
    );
  }
  return <OrderTracker initial={order} token={token} isNew={sp.new === "1"} />;
}
