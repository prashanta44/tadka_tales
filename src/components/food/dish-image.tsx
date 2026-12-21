import Image from "next/image";
import { DishArt } from "./dish-art";

/** Uploaded photo when there is one, otherwise the dish illustration. */
export function DishImage({
  imageUrl,
  art,
  alt,
  className = "",
  sizes = "(max-width: 768px) 50vw, 25vw",
  priority = false,
}: {
  imageUrl: string | null | undefined;
  art: string | null | undefined;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  if (imageUrl) {
    return (
      <div data-dish-img="" className={`relative ${className}`}>
        <Image src={imageUrl} alt={alt} fill sizes={sizes} priority={priority} className="object-contain" />
      </div>
    );
  }
  return <DishArt art={art} className={className} title={alt} />;
}

export function DietMark({ veg, className = "" }: { veg: boolean; className?: string }) {
  return (
    <span
      className={`diet-mark ${veg ? "text-[#2F8A3A]" : "nonveg text-chilli"} ${className}`}
      role="img"
      aria-label={veg ? "Vegetarian" : "Non-vegetarian"}
      title={veg ? "Vegetarian" : "Non-vegetarian"}
    />
  );
}

export function SpiceMeter({ level, className = "" }: { level: number; className?: string }) {
  const label = ["Not spicy", "Mild", "Medium spicy", "Hot"][level] ?? "Mild";
  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`} role="img" aria-label={label} title={label}>
      {[1, 2, 3].map((i) => (
        <svg key={i} viewBox="0 0 12 16" className={`h-3.5 w-2.5 ${i <= level ? "text-chilli" : "text-current opacity-20"}`} aria-hidden>
          <path d="M6 3 C 2 5, 2 11, 6 15 C 10 11, 10 5, 6 3 Z M6 3 C 6 1, 8 0, 9 1" fill="currentColor" stroke="currentColor" strokeWidth="1" />
        </svg>
      ))}
    </span>
  );
}
