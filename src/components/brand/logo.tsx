import Link from "next/link";

/** Wordmark with a tadka-spoon mark: a ladle with three spice sparks rising from it. */
export function Logo({ name = "Tadka Tales", tone = "charcoal", className = "" }: { name?: string; tone?: "charcoal" | "cream"; className?: string }) {
  const color = tone === "cream" ? "text-cream" : "text-charcoal";
  return (
    <Link href="/" className={`inline-flex items-center gap-2 ${color} ${className}`} aria-label={`${name} home`}>
      <svg viewBox="0 0 40 40" className="h-9 w-9 shrink-0" aria-hidden>
        <circle cx="20" cy="20" r="19" fill="#C93425" />
        <path d="M9 23 C 9 30, 25 30, 25 23 Z" fill="#F2B632" />
        <path d="M25 24 L 33 18" stroke="#F8EFDC" strokeWidth="3" strokeLinecap="round" />
        <circle cx="14" cy="15" r="2" fill="#F8EFDC" />
        <circle cx="19" cy="11" r="1.6" fill="#F8EFDC" />
        <circle cx="21" cy="17" r="1.4" fill="#F8EFDC" />
      </svg>
      <span className="font-display text-[1.45rem] font-extrabold leading-none tracking-tight [font-variation-settings:'wdth'_80]">
        {name}
      </span>
    </Link>
  );
}
