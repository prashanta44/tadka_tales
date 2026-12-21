import type { Metadata } from "next";
import { TrackForm } from "./track-form";

export const metadata: Metadata = { title: "Track an order", robots: { index: false } };

export default function TrackPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-14 md:py-20">
      <h1 className="text-[length:var(--text-giant)] [font-variation-settings:'wdth'_75]">Track an order</h1>
      <p className="prose-serif mt-3 text-lg">
        Use the tracking link from your confirmation for live updates. Lost it? Enter your order number and the phone number you ordered with.
      </p>
      <TrackForm />
    </div>
  );
}
