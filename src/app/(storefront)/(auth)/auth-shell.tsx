import { Mascot } from "@/components/brand/mascot";

export function AuthShell({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto grid max-w-[1100px] items-center gap-10 px-4 py-14 md:grid-cols-2 md:py-20">
      <div className="hidden md:block">
        <div className="relative aspect-square rounded-full bg-turmeric">
          <Mascot mood="wink" animation="wiggle" className="absolute inset-[18%]" />
        </div>
      </div>
      <div>
        <h1 className="text-[length:var(--text-big)]">{title}</h1>
        {intro && <p className="mt-2 text-ink-soft">{intro}</p>}
        <div className="mt-8">{children}</div>
      </div>
    </div>
  );
}
