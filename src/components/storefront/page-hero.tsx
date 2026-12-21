export function PageHero({ title, intro, tone = "chilli" }: { title: string; intro?: string; tone?: "chilli" | "leaf" | "turmeric" }) {
  const bg = { chilli: "bg-chilli text-cream", leaf: "bg-leaf text-cream", turmeric: "bg-turmeric text-charcoal" }[tone];
  return (
    <div className={bg}>
      <div className="mx-auto max-w-[1440px] px-4 pb-12 pt-12 md:px-8 md:pb-16 md:pt-16">
        <h1 className="max-w-[16ch] text-[length:var(--text-giant)] [font-variation-settings:'wdth'_75]">{title}</h1>
        {intro && <p className="prose-serif mt-4 max-w-[52ch] text-lg opacity-90">{intro}</p>}
      </div>
    </div>
  );
}

export function SampleNotice() {
  return (
    <p className="mt-8 rounded-xl border-2 border-dashed border-charcoal/40 px-4 py-3 text-sm text-ink-soft">
      Sample copy. Replace it in the admin panel under Content.
    </p>
  );
}
