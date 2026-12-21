"use client";

import { gsap, reducedMotion } from "./gsap";

/** The dish picture inside a card-like ancestor of `from` (a button, row, panel or sheet). */
export function findDishImage(from: Element | null): HTMLElement | null {
  let n: Element | null = from;
  while (n && n !== document.body) {
    const img = n.querySelector<HTMLElement>("[data-dish-img]");
    if (img && img.getBoundingClientRect().width > 0) return img;
    n = n.parentElement;
  }
  return null;
}

function visibleCartTarget() {
  return [...document.querySelectorAll<HTMLElement>("[data-cart-target]")].find((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight;
  });
}

/**
 * A copy of the dish arcs from where it was added into the cart button, spinning and shrinking,
 * and the button gives a little squash when it lands. Purely decorative: the cart is updated
 * immediately regardless, and nothing runs with reduced motion. `onLand` runs as the dish reaches
 * the button. Returns false when nothing flew, so callers can act straight away instead.
 */
export function flyToCart(source: Element | null, onLand?: () => void): boolean {
  if (!source || reducedMotion()) return false;
  const target = visibleCartTarget();
  if (!target) return false;
  const s = source.getBoundingClientRect();
  const t = target.getBoundingClientRect();
  if (s.width === 0) return false;

  const size = Math.min(s.width, 160);
  const ghost = source.cloneNode(true) as HTMLElement;
  ghost.removeAttribute("data-dish-img");
  ghost.setAttribute("aria-hidden", "true");
  Object.assign(ghost.style, {
    position: "fixed",
    left: `${s.left + s.width / 2 - size / 2}px`,
    top: `${s.top + s.height / 2 - size / 2}px`,
    width: `${size}px`,
    height: `${size}px`,
    margin: "0",
    zIndex: "80",
    pointerEvents: "none",
    filter: "drop-shadow(0 16px 14px rgba(33,27,23,.35))",
  });
  document.body.appendChild(ghost);

  const dx = t.left + t.width / 2 - (s.left + s.width / 2);
  const dy = t.top + t.height / 2 - (s.top + s.height / 2);
  const lift = Math.min(160, Math.abs(dy) * 0.5 + 60);

  gsap
    .timeline({ onComplete: () => ghost.remove() })
    .to(ghost, { x: dx, duration: 0.8, ease: "power1.inOut" }, 0)
    .to(ghost, { y: -lift, duration: 0.32, ease: "power2.out" }, 0)
    .to(ghost, { y: dy, duration: 0.48, ease: "power2.in" }, 0.32)
    .to(ghost, { scale: 24 / size, rotate: 540, duration: 0.8, ease: "power2.in" }, 0)
    .to(ghost, { autoAlpha: 0, duration: 0.12 }, 0.72)
    .fromTo(target, { scaleX: 1, scaleY: 1 }, { scaleX: 1.3, scaleY: 0.78, duration: 0.12, yoyo: true, repeat: 1, ease: "power2.out", clearProps: "transform" }, 0.78)
    .fromTo(target, { rotate: 0 }, { rotate: 0, keyframes: { rotate: [-14, 10, -6, 0] }, duration: 0.5, ease: "none", clearProps: "rotate" }, 0.9)
    .call(() => onLand?.(), [], 0.8);
  return true;
}
