"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { MapPin, Menu, ShoppingBag, UserRound, X } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { cart, cartCount, useCart } from "@/components/cart/cart-store";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/menu", label: "Menu" },
  { href: "/about", label: "About us" },
  { href: "/contact", label: "Contact" },
];

export function Header({ brandName, kitchen }: { brandName: string; kitchen: { open: boolean; message: string } }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const state = useCart();
  const count = cartCount(state);

  // Close the mobile menu after navigating (adjusting state during render, not in an effect).
  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setMenuOpen(false);
  }
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-full focus:bg-turmeric focus:px-4 focus:py-2 focus:font-bold">
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b-2 border-charcoal bg-cream">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-3 px-4 md:h-[4.5rem] md:px-8">
          <Logo name={brandName} />
          <nav aria-label="Main" className="ml-6 hidden lg:block">
            <ul className="flex items-center gap-1">
              {NAV.map((n) => {
                const active = n.href === "/" ? pathname === "/" : pathname.startsWith(n.href);
                return (
                  <li key={n.href}>
                    <Link
                      href={n.href}
                      aria-current={active ? "page" : undefined}
                      className={`rounded-full px-3.5 py-2 font-semibold transition-colors hover:bg-cream-deep ${active ? "bg-charcoal text-cream hover:bg-charcoal" : ""}`}
                    >
                      {n.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="ml-auto flex items-center gap-1.5 md:gap-2">
            <LocationButton />
            <span
              className={`hidden items-center gap-1.5 text-sm font-semibold xl:inline-flex ${kitchen.open ? "text-leaf" : "text-chilli-deep"}`}
            >
              <span className={`h-2 w-2 rounded-full ${kitchen.open ? "bg-[#2F8A3A]" : "bg-chilli"}`} aria-hidden />
              {kitchen.open ? kitchen.message : "Closed now"}
            </span>
            <Link href="/account" className="grid h-11 w-11 place-items-center rounded-full hover:bg-cream-deep" aria-label="Your account">
              <UserRound className="h-5 w-5" aria-hidden />
            </Link>
            <button
              type="button"
              onClick={() => cart.open()}
              data-cart-target=""
              className="relative grid h-11 w-11 place-items-center rounded-full hover:bg-cream-deep"
              aria-label={`Open cart, ${count} ${count === 1 ? "item" : "items"}`}
            >
              <ShoppingBag className="h-5 w-5" aria-hidden />
              {count > 0 && (
                <span
                  key={state.bump}
                  className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 animate-bump place-items-center rounded-full border-2 border-cream bg-chilli px-1 text-xs font-bold text-cream"
                  aria-hidden
                >
                  {count}
                </span>
              )}
            </button>
            <Link href="/menu" className="btn btn-chilli btn-sm hidden md:inline-flex">
              Order now
            </Link>
            <button
              type="button"
              className="grid h-11 w-11 place-items-center rounded-full hover:bg-cream-deep lg:hidden"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
            >
              {menuOpen ? <X className="h-6 w-6" aria-hidden /> : <Menu className="h-6 w-6" aria-hidden />}
            </button>
          </div>
        </div>
      </header>

      <div
        id="mobile-menu"
        className={`fixed inset-x-0 bottom-0 top-16 z-30 bg-chilli text-cream transition-[clip-path] duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] lg:hidden ${
          menuOpen ? "[clip-path:circle(150%_at_100%_0)]" : "pointer-events-none [clip-path:circle(0%_at_100%_0)]"
        }`}
        aria-hidden={!menuOpen}
        inert={!menuOpen}
      >
        <nav aria-label="Mobile" className="flex h-full flex-col px-6 pb-10 pt-8">
          <ul className="space-y-1">
            {NAV.map((n, i) => (
              <li
                key={n.href}
                className="transition-all duration-500"
                style={{ transitionDelay: menuOpen ? `${120 + i * 50}ms` : "0ms", opacity: menuOpen ? 1 : 0, transform: menuOpen ? "none" : "translateY(16px)" }}
              >
                <Link href={n.href} className="block py-2 font-display text-[clamp(2.6rem,12vw,4rem)] font-extrabold leading-none [font-variation-settings:'wdth'_75]">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-auto space-y-3">
            <p className="font-semibold">{kitchen.message}</p>
            <Link href="/menu" className="btn btn-turmeric w-full">
              Order now
            </Link>
          </div>
        </nav>
      </div>
    </>
  );
}

function LocationButton() {
  const state = useCart();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const label = state.fulfilment === "pickup" ? "Pickup" : state.pincode ? state.pincode : "Set location";
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => {
          setValue(state.pincode);
          setOpen((v) => !v);
        }}
        aria-expanded={open}
        aria-controls={id}
        className="flex h-11 items-center gap-1.5 rounded-full px-2.5 text-sm font-semibold hover:bg-cream-deep"
      >
        <MapPin className="h-4.5 w-4.5 text-chilli" aria-hidden />
        <span className="hidden sm:inline">{label}</span>
        <span className="sr-only sm:hidden">Delivery location: {label}</span>
      </button>
      {open && (
        <div id={id} className="absolute right-0 top-12 z-50 w-72 rounded-2xl border-2 border-charcoal bg-cream p-4 shadow-[6px_6px_0_0_#211B17]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              cart.setFulfilment("delivery");
              cart.setPincode(value);
              setOpen(false);
            }}
          >
            <label htmlFor={`${id}-pin`} className="label">
              Deliver to PIN code
            </label>
            <div className="flex gap-2">
              <input
                id={`${id}-pin`}
                className="field"
                inputMode="numeric"
                autoComplete="postal-code"
                pattern="[1-9][0-9]{5}"
                maxLength={6}
                value={value}
                onChange={(e) => setValue(e.target.value.replace(/\D/g, ""))}
                placeholder="560034"
                required
              />
              <button className="btn btn-turmeric btn-sm" type="submit">
                Save
              </button>
            </div>
          </form>
          <button
            type="button"
            className="mt-3 text-sm font-semibold underline underline-offset-4"
            onClick={() => {
              cart.setFulfilment("pickup");
              setOpen(false);
            }}
          >
            I&apos;ll pick it up instead
          </button>
        </div>
      )}
    </div>
  );
}
