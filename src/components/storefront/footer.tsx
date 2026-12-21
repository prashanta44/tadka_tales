import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Mascot } from "@/components/brand/mascot";
import { DAY_NAMES } from "@/lib/hours";
import type { PublicSettings } from "@/lib/data/site";

/** Groups consecutive days with identical hours: "Monday–Thursday 11:00–23:00". */
function hoursLines(days: PublicSettings["hours"]["days"]) {
  const order = [1, 2, 3, 4, 5, 6, 0].map((d) => days.find((x) => x.day === d)!).filter(Boolean);
  const lines: { label: string; value: string }[] = [];
  let start = 0;
  for (let i = 1; i <= order.length; i++) {
    const a = order[start];
    const b = order[i];
    const same = b && a.closed === b.closed && a.open === b.open && a.close === b.close;
    if (!same) {
      const first = DAY_NAMES[a.day];
      const last = DAY_NAMES[order[i - 1].day];
      lines.push({ label: first === last ? first : `${first}–${last}`, value: a.closed ? "Closed" : `${a.open}–${a.close}` });
      start = i;
    }
  }
  return lines;
}

export function Footer({ settings, footer }: { settings: PublicSettings; footer: { blurb: string; delivery_note: string } | null }) {
  const { brand, contact, hours, social } = settings;
  const socials = Object.entries(social).filter(([, url]) => url) as [string, string][];
  const year = new Date().getFullYear();
  return (
    <footer className="relative mt-auto overflow-hidden bg-charcoal pb-24 text-cream md:pb-10">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-4 pt-16 md:grid-cols-12 md:px-8">
        <div className="md:col-span-4">
          <Logo name={brand.name} tone="cream" />
          <p className="prose-serif mt-4 max-w-xs text-cream/80">{footer?.blurb ?? brand.tagline}</p>
          {footer?.delivery_note && <p className="mt-3 max-w-xs text-sm text-cream/70">{footer.delivery_note}</p>}
        </div>
        <nav aria-label="Footer" className="md:col-span-2">
          <h2 className="font-display text-lg font-bold">Explore</h2>
          <ul className="mt-3 space-y-2 text-cream/85">
            {[
              ["/menu", "Menu"],
              ["/about", "About us"],
              ["/contact", "Contact"],
              ["/faq", "FAQ"],
              ["/track", "Track an order"],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="hover:text-turmeric">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="md:col-span-3">
          <h2 className="font-display text-lg font-bold">Hours</h2>
          <dl className="mt-3 space-y-1 text-cream/85">
            {hoursLines(hours.days).map((l) => (
              <div key={l.label} className="flex justify-between gap-4">
                <dt>{l.label}</dt>
                <dd>{l.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="md:col-span-3">
          <h2 className="font-display text-lg font-bold">Get in touch</h2>
          <ul className="mt-3 space-y-2 text-cream/85">
            {contact.phone && (
              <li>
                <a href={`tel:${contact.phone.replace(/\s/g, "")}`} className="hover:text-turmeric">
                  {contact.phone}
                </a>
              </li>
            )}
            {contact.email && (
              <li>
                <a href={`mailto:${contact.email}`} className="hover:text-turmeric">
                  {contact.email}
                </a>
              </li>
            )}
            {contact.address && <li className="text-sm">{contact.address}</li>}
          </ul>
          {socials.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-3">
              {socials.map(([name, url]) => (
                <li key={name}>
                  <a href={url} rel="noopener noreferrer" target="_blank" className="rounded-full border border-cream/40 px-3 py-1 text-sm capitalize hover:border-turmeric hover:text-turmeric">
                    {name === "x" ? "X" : name}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="mx-auto mt-14 flex max-w-[1440px] flex-wrap items-end justify-between gap-4 px-4 md:px-8">
        <p
          className="select-none font-display text-[clamp(3.5rem,14vw,12rem)] font-extrabold leading-[0.8] text-chilli [font-variation-settings:'wdth'_75]"
          aria-hidden
        >
          {brand.tagline.split(".")[0] || brand.name}.
        </p>
        <Mascot mood="wink" animation="wiggle" className="mb-2 h-28 w-20 md:h-40 md:w-28" />
      </div>
      <div className="mx-auto mt-6 flex max-w-[1440px] flex-wrap gap-x-6 gap-y-2 border-t border-cream/15 px-4 pt-5 text-sm text-cream/70 md:px-8">
        <span>
          © {year} {brand.name}
        </span>
        <Link href="/legal/privacy" className="hover:text-turmeric">
          Privacy
        </Link>
        <Link href="/legal/terms" className="hover:text-turmeric">
          Terms
        </Link>
        <Link href="/legal/refunds" className="hover:text-turmeric">
          Refunds and cancellations
        </Link>
      </div>
    </footer>
  );
}
