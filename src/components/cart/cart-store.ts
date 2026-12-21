"use client";

import { useSyncExternalStore } from "react";
import type { CartLineInput } from "@/lib/pricing";

/** What the cart shows instantly. Totals always come from the server quote. */
export interface CartDisplay {
  name: string;
  art: string | null;
  imageUrl: string | null;
  isVeg: boolean;
  summary: string; // chosen options, e.g. "Medium · Extra butter"
  slug?: string;
}

export interface CartItem {
  id: string;
  input: CartLineInput;
  display: CartDisplay;
}

export interface CartState {
  items: CartItem[];
  couponCode: string;
  fulfilment: "delivery" | "pickup";
  pincode: string;
  drawerOpen: boolean;
  bump: number; // increments on add, drives the header badge animation
}

const KEY = "tt-cart-v1";
const EMPTY: CartState = { items: [], couponCode: "", fulfilment: "delivery", pincode: "", drawerOpen: false, bump: 0 };

let state: CartState = EMPTY;
let hydrated = false;
const listeners = new Set<() => void>();

function load() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw) as Partial<CartState>;
      state = {
        ...EMPTY,
        items: Array.isArray(saved.items) ? saved.items.slice(0, 30) : [],
        couponCode: typeof saved.couponCode === "string" ? saved.couponCode : "",
        fulfilment: saved.fulfilment === "pickup" ? "pickup" : "delivery",
        pincode: typeof saved.pincode === "string" ? saved.pincode : "",
      };
    }
  } catch {
    state = EMPTY;
  }
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) {
      hydrated = false;
      load();
      emit();
    }
  });
}

function persist() {
  try {
    const { drawerOpen: _d, bump: _b, ...rest } = state;
    void _d;
    void _b;
    window.localStorage.setItem(KEY, JSON.stringify(rest));
  } catch {
    // Storage full or disabled: the cart still works for this tab.
  }
}

function emit() {
  for (const l of listeners) l();
}

function set(next: Partial<CartState>, save = true) {
  state = { ...state, ...next };
  if (save) persist();
  emit();
}

/** Two lines with the same product and options merge into one. */
function lineKey(input: CartLineInput) {
  if (input.kind === "product") return `p:${input.productId}:${[...input.optionIds].sort().join(",")}:${input.notes ?? ""}`;
  return `c:${input.comboId}:${input.picks.map((p) => `${p.slot}=${p.productId}`).sort().join(",")}`;
}

export const cart = {
  subscribe(listener: () => void) {
    load();
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  get: () => {
    load();
    return state;
  },
  add(input: CartLineInput, display: CartDisplay, openDrawer = true) {
    const key = lineKey(input);
    const existing = state.items.find((i) => lineKey(i.input) === key);
    const items = existing
      ? state.items.map((i) =>
          i === existing ? { ...i, input: { ...i.input, quantity: Math.min(i.input.quantity + input.quantity, 20) } } : i,
        )
      : [...state.items, { id: crypto.randomUUID(), input, display }];
    set({ items, bump: state.bump + 1, drawerOpen: openDrawer || state.drawerOpen });
  },
  replace(id: string, input: CartLineInput, display: CartDisplay) {
    set({ items: state.items.map((i) => (i.id === id ? { ...i, input, display } : i)) });
  },
  setQuantity(id: string, quantity: number) {
    if (quantity <= 0) return cart.remove(id);
    set({ items: state.items.map((i) => (i.id === id ? { ...i, input: { ...i.input, quantity: Math.min(quantity, 20) } } : i)) });
  },
  remove(id: string) {
    set({ items: state.items.filter((i) => i.id !== id) });
  },
  clear() {
    set({ items: [], couponCode: "" });
  },
  setCoupon(couponCode: string) {
    set({ couponCode: couponCode.trim().toUpperCase().slice(0, 20) });
  },
  setFulfilment(fulfilment: "delivery" | "pickup") {
    set({ fulfilment });
  },
  setPincode(pincode: string) {
    set({ pincode: pincode.replace(/\D/g, "").slice(0, 6) });
  },
  open() {
    set({ drawerOpen: true }, false);
  },
  close() {
    set({ drawerOpen: false }, false);
  },
};

const serverSnapshot = () => EMPTY;

export function useCart() {
  return useSyncExternalStore(cart.subscribe, cart.get, serverSnapshot);
}

export function cartCount(s: CartState) {
  return s.items.reduce((n, i) => n + i.input.quantity, 0);
}
