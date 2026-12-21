"use client";

import Link from "next/link";
import { Mascot } from "@/components/brand/mascot";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-[70dvh] flex-col items-center justify-center px-4 text-center">
      <Mascot mood="sleepy" className="h-36 w-28" />
      <h1 className="mt-6 text-5xl">Something burnt in the kitchen</h1>
      <p className="mt-3 max-w-md text-ink-soft">We couldn&apos;t load this page. Try again, and if it keeps happening, give us a call.</p>
      <div className="mt-6 flex gap-3">
        <button type="button" onClick={reset} className="btn btn-chilli">
          Try again
        </button>
        <Link href="/" className="btn btn-cream">
          Go home
        </Link>
      </div>
    </main>
  );
}
