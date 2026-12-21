"use client";

import { useRef } from "react";
import { gsap, useGSAP, FINE_POINTER } from "./gsap";

const MAGNETIC = "[data-magnetic], .btn:not(.btn-sm):not(:disabled)";

/**
 * Pointer niceties for mouse and trackpad users only:
 * - primary buttons lean toward the cursor and spring back when it leaves;
 * - over a dish that opens on click, a small badge says so.
 * Event delegation keeps it to two listeners for the whole storefront.
 */
export function PointerFx() {
  const badge = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(FINE_POINTER, () => {
      const el = badge.current!;
      const bx = gsap.quickTo(el, "x", { duration: 0.35, ease: "power3" });
      const by = gsap.quickTo(el, "y", { duration: 0.35, ease: "power3" });
      let magnet: HTMLElement | null = null;
      let label: string | null = null;

      const release = (m: HTMLElement) => gsap.to(m, { "--mx": "0px", "--my": "0px", duration: 0.7, ease: "elastic.out(1, 0.35)", overwrite: "auto" });

      const onMove = (e: PointerEvent) => {
        const t = e.target as Element | null;
        bx(e.clientX);
        by(e.clientY);

        const m = t?.closest<HTMLElement>(MAGNETIC) ?? null;
        if (m !== magnet) {
          if (magnet) release(magnet);
          magnet = m;
        }
        if (m) {
          const r = m.getBoundingClientRect();
          gsap.to(m, {
            "--mx": `${(e.clientX - (r.left + r.width / 2)) * 0.28}px`,
            "--my": `${(e.clientY - (r.top + r.height / 2)) * 0.38}px`,
            duration: 0.35,
            ease: "power3.out",
            overwrite: "auto",
          });
        }

        const c = t?.closest<HTMLElement>("[data-cursor]")?.dataset.cursor ?? null;
        if (c !== label) {
          label = c;
          if (c) el.textContent = c;
          gsap.to(el, { scale: c ? 1 : 0, duration: 0.35, ease: c ? "back.out(2)" : "power2.in", overwrite: "auto" });
        }
      };
      const onLeave = () => {
        if (magnet) release(magnet);
        magnet = null;
        label = null;
        gsap.to(el, { scale: 0, duration: 0.2 });
      };
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
      return () => {
        window.removeEventListener("pointermove", onMove);
        document.documentElement.removeEventListener("pointerleave", onLeave);
      };
    });
    return () => mm.revert();
  });

  return <div ref={badge} className="cursor-badge" aria-hidden />;
}
