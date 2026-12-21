"use client";

import { Plus } from "lucide-react";
import { cart } from "@/components/cart/cart-store";
import type { ProductWithModifiers } from "@/types/domain";
import { useProductSheet } from "./product-sheet";

/** Opens the customisation sheet when a dish has choices, otherwise adds it straight away. */
export function AddToCart({
  product,
  className = "btn btn-turmeric btn-sm",
  label = "Add",
}: {
  product: ProductWithModifiers;
  className?: string;
  label?: string;
}) {
  const sheet = useProductSheet();
  if (!product.is_available) {
    return (
      <button type="button" className={className} disabled>
        Sold out
      </button>
    );
  }
  return (
    <button
      type="button"
      className={className}
      aria-label={`${label} ${product.name}`}
      onClick={() => {
        if (product.modifier_groups.length > 0) return sheet.open({ product });
        cart.add(
          { kind: "product", productId: product.id, quantity: 1, optionIds: [] },
          { name: product.name, art: product.art, imageUrl: product.image_url, isVeg: product.is_veg, summary: "", slug: product.slug },
        );
      }}
    >
      <Plus className="h-4 w-4" aria-hidden />
      {label}
    </button>
  );
}

/** Makes a whole dish tile open the sheet. */
export function OpenDish({ product, children, className = "" }: { product: ProductWithModifiers; children: React.ReactNode; className?: string }) {
  const sheet = useProductSheet();
  return (
    <button type="button" className={className} onClick={() => sheet.open({ product })} aria-label={`See ${product.name}`}>
      {children}
    </button>
  );
}
