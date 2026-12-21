"use client";

import { useEffect, useRef } from "react";
import { useCart } from "@/components/cart/cart-store";
import { gsap, useGSAP, FINE_POINTER, reducedMotion } from "@/components/motion/gsap";
import { Mascot } from "./mascot";

type Props = React.ComponentProps<typeof Mascot> & { greeting?: string };

/** Squash, leap (optionally spinning), land with a bounce. Runs on the wrapper around the SVG. */
function hop(el: Element | null, spin: boolean) {
  if (!el || reducedMotion()) return;
  gsap
    .timeline()
    .to(el, { scaleY: 0.78, scaleX: 1.15, transformOrigin: "50% 100%", duration: 0.12, ease: "power2.out", overwrite: "auto" })
    .to(el, { scaleY: 1.12, scaleX: 0.92, y: -46, rotation: spin ? 360 : 0, duration: 0.42, ease: "power2.out" })
    .to(el, { y: 0, duration: 0.32, ease: "bounce.out" })
    .to(el, { scaleY: 1, scaleX: 1, duration: 0.25, ease: "elastic.out(1, 0.4)" }, "-=0.2")
    .set(el, { clearProps: "transform" });
}

/**
 * Mirchi with a bit of life: eyes follow the pointer, a tap makes it hop and spin, and it cheers
 * whenever something lands in the cart. Decorative only, so it stays out of the accessibility tree.
 */
export function InteractiveMascot({ greeting, ...props }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const { bump } = useCart();
  const seen = useRef(bump);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(FINE_POINTER, () => {
        const eyes = root.current!.querySelector(".mascot-eyes");
        if (!eyes) return;
        const ex = gsap.quickTo(eyes, "x", { duration: 0.3, ease: "power3" });
        const ey = gsap.quickTo(eyes, "y", { duration: 0.3, ease: "power3" });
        const lean = gsap.quickTo(root.current, "rotation", { duration: 0.8, ease: "power3" });
        const onMove = (e: PointerEvent) => {
          const r = root.current!.getBoundingClientRect();
          const dx = e.clientX - (r.left + r.width / 2);
          const dy = e.clientY - (r.top + r.height / 3);
          const d = Math.hypot(dx, dy) || 1;
          ex((dx / d) * 4);
          ey((dy / d) * 3);
          lean(gsap.utils.clamp(-10, 10, dx / 60));
        };
        window.addEventListener("pointermove", onMove);
        return () => window.removeEventListener("pointermove", onMove);
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  // Something was just added to the cart: a little celebratory hop.
  useEffect(() => {
    if (bump === seen.current) return;
    seen.current = bump;
    hop(root.current?.firstElementChild ?? null, false);
  }, [bump]);

  return (
    <div
      ref={root}
      aria-hidden
      title={greeting}
      className="cursor-pointer select-none"
      onClick={(e) => hop(e.currentTarget.firstElementChild, true)}
    >
      {/* Hop transforms go on this wrapper: the SVG's own CSS idle animation owns its transform. */}
      <div>
        <Mascot {...props} />
      </div>
    </div>
  );
}
