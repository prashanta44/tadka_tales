import Link from "next/link";
import { Mascot } from "@/components/brand/mascot";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-chilli px-4 text-center text-cream">
      <Mascot mood="surprised" animation="wiggle" className="h-40 w-28" />
      <h1 className="mt-6 text-[length:var(--text-giant)] [font-variation-settings:'wdth'_75]">This page went cold</h1>
      <p className="prose-serif mt-3 max-w-md text-lg">The link might be old, or the page has moved.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/" className="btn btn-turmeric">
          Go home
        </Link>
        <Link href="/menu" className="btn btn-cream">
          See the menu
        </Link>
      </div>
    </main>
  );
}
