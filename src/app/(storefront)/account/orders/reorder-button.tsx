"use client";

import { cart } from "@/components/cart/cart-store";
import type { ComboSlot } from "@/types/domain";

export interface ReorderItem {
  name: string;
  quantity: number;
  product_id: string | null;
  combo_id: string | null;
  is_veg: boolean;
  notes: string | null;
  modifiers: { name: string; option_id?: string; slot?: ComboSlot; product_id?: string }[];
}

/** Puts a past order back in the cart. The server re-prices it and flags anything no longer sold. */
export function ReorderButton({ items }: { items: ReorderItem[] }) {
  return (
    <button
      type="button"
      className="btn btn-cream btn-sm"
      onClick={() => {
        for (const i of items) {
          const summary = i.modifiers.map((m) => m.name).join(", ");
          if (i.product_id) {
            cart.add(
              {
                kind: "product",
                productId: i.product_id,
                quantity: i.quantity,
                optionIds: i.modifiers.map((m) => m.option_id).filter((x): x is string => Boolean(x)),
                notes: i.notes ?? undefined,
              },
              { name: i.name, art: null, imageUrl: null, isVeg: i.is_veg, summary },
              false,
            );
          } else if (i.combo_id) {
            const picks = i.modifiers.filter((m) => m.slot && m.product_id).map((m) => ({ slot: m.slot!, productId: m.product_id! }));
            cart.add({ kind: "combo", comboId: i.combo_id, quantity: i.quantity, picks }, { name: i.name, art: "north-indian-thali", imageUrl: null, isVeg: i.is_veg, summary }, false);
          }
        }
        cart.open();
      }}
    >
      Order again
    </button>
  );
}
