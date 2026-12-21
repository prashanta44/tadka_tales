"use client";

import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Minus, Plus, X } from "lucide-react";
import { cart } from "@/components/cart/cart-store";
import { formatPaise } from "@/lib/money";
import type { ProductWithModifiers } from "@/types/domain";
import { DietMark, DishImage, SpiceMeter } from "./dish-image";

interface OpenArgs {
  product: ProductWithModifiers;
  editId?: string;
  initial?: { optionIds: string[]; quantity: number; notes?: string };
}

const Ctx = createContext<{ open: (a: OpenArgs) => void; openById: (productId: string, edit?: OpenArgs["initial"] & { editId: string }) => Promise<void> } | null>(null);

export function useProductSheet() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useProductSheet must be inside ProductSheetProvider");
  return ctx;
}

/** Default selection: the first option of every required single-choice group. */
function defaults(p: ProductWithModifiers) {
  return p.modifier_groups.flatMap((g) => {
    if (g.min_select < 1) return [];
    return g.options.filter((o) => o.is_available).slice(0, g.min_select).map((o) => o.id);
  });
}

export function ProductSheetProvider({ children }: { children: ReactNode }) {
  const [args, setArgs] = useState<OpenArgs | null>(null);
  const open = useCallback((a: OpenArgs) => setArgs(a), []);
  const openById = useCallback(async (productId: string, edit?: OpenArgs["initial"] & { editId: string }) => {
    const res = await fetch(`/api/products/${productId}`);
    if (!res.ok) return;
    const { product } = await res.json();
    setArgs({ product, editId: edit?.editId, initial: edit });
  }, []);
  const value = useMemo(() => ({ open, openById }), [open, openById]);
  return (
    <Ctx value={value}>
      {children}
      {args && <ProductSheet key={args.product.id + (args.editId ?? "")} {...args} onClose={() => setArgs(null)} />}
    </Ctx>
  );
}

function ProductSheet({ product, editId, initial, onClose }: OpenArgs & { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [selected, setSelected] = useState<string[]>(initial?.optionIds ?? defaults(product));
  const [quantity, setQuantity] = useState(initial?.quantity ?? 1);
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    d.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  const unit = product.price_paise + product.modifier_groups.flatMap((g) => g.options).filter((o) => selected.includes(o.id)).reduce((s, o) => s + o.price_paise, 0);

  function toggle(groupId: string, optionId: string, single: boolean) {
    const group = product.modifier_groups.find((g) => g.id === groupId)!;
    const inGroup = new Set(group.options.map((o) => o.id));
    setError(null);
    setSelected((cur) => {
      if (single) return [...cur.filter((id) => !inGroup.has(id)), optionId];
      if (cur.includes(optionId)) return cur.filter((id) => id !== optionId);
      const count = cur.filter((id) => inGroup.has(id)).length;
      if (count >= group.max_select) {
        setError(`You can pick up to ${group.max_select} from ${group.name.toLowerCase()}.`);
        return cur;
      }
      return [...cur, optionId];
    });
  }

  function submit() {
    for (const g of product.modifier_groups) {
      const n = g.options.filter((o) => selected.includes(o.id)).length;
      if (n < g.min_select) return setError(`Choose your ${g.name.toLowerCase()}.`);
    }
    const names = product.modifier_groups.flatMap((g) => g.options).filter((o) => selected.includes(o.id)).map((o) => o.name);
    const input = { kind: "product" as const, productId: product.id, quantity, optionIds: selected, notes: notes.trim() || undefined };
    const display = {
      name: product.name,
      art: product.art,
      imageUrl: product.image_url,
      isVeg: product.is_veg,
      summary: [...names, notes.trim() ? `“${notes.trim()}”` : ""].filter(Boolean).join(", "),
      slug: product.slug,
    };
    if (editId) cart.replace(editId, input, display);
    else cart.add(input, display);
    ref.current?.close();
  }

  const soldOut = !product.is_available;

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-hidden rounded-t-[2rem] border-2 border-b-0 border-charcoal bg-cream p-0 text-charcoal backdrop:bg-charcoal/60 md:m-auto md:max-h-[88dvh] md:max-w-3xl md:rounded-[2rem] md:border-b-2 open:animate-[sheet-in_320ms_cubic-bezier(0.25,1,0.5,1)]"
    >
      <div className="flex max-h-[92dvh] flex-col md:max-h-[88dvh] md:flex-row">
        <div className="relative flex shrink-0 items-center justify-center bg-turmeric p-6 md:w-[44%] md:p-8">
          <DishImage imageUrl={product.image_url} art={product.art} alt={product.image_alt || product.name} className="aspect-square w-40 md:w-full" sizes="(max-width: 768px) 60vw, 360px" />
          <button
            type="button"
            onClick={() => ref.current?.close()}
            className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full border-2 border-charcoal bg-cream"
            aria-label="Close"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4 pt-5 md:px-7 md:pt-7">
            <div className="flex items-center gap-2">
              <DietMark veg={product.is_veg} />
              <SpiceMeter level={product.spice_level} />
              {product.serving_size && <span className="text-sm text-ink-soft">{product.serving_size}</span>}
            </div>
            <h2 id={titleId} className="mt-2 text-[2.2rem] md:text-[2.6rem]">
              {product.name}
            </h2>
            <p className="prose-serif mt-2 text-[1.05rem]">{product.description || product.short_description}</p>
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              <dt className="font-bold">In it</dt>
              <dd>{product.ingredients.join(", ")}</dd>
              <dt className="font-bold">Allergens</dt>
              <dd>{product.allergens.length ? product.allergens.join(", ") : "None of the common allergens"}</dd>
              <dt className="font-bold">Ready in</dt>
              <dd>About {product.prep_minutes} minutes</dd>
            </dl>

            {product.modifier_groups.map((g) => {
              const single = g.max_select === 1;
              return (
                <fieldset key={g.id} className="mt-6">
                  <legend className="flex w-full items-baseline justify-between font-display text-xl font-bold">
                    {g.name}
                    <span className="font-sans text-sm font-semibold text-ink-soft">
                      {g.min_select > 0 ? "Required" : `Optional, up to ${g.max_select}`}
                    </span>
                  </legend>
                  <div className="mt-2 grid gap-2">
                    {g.options.map((o) => {
                      const checked = selected.includes(o.id);
                      return (
                        <label
                          key={o.id}
                          className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border-2 px-3.5 py-2.5 transition-colors ${
                            checked ? "border-charcoal bg-turmeric/40" : "border-charcoal/20 hover:border-charcoal/60"
                          } ${!o.is_available ? "cursor-not-allowed opacity-50" : ""}`}
                        >
                          <input
                            type={single ? "radio" : "checkbox"}
                            name={g.id}
                            checked={checked}
                            disabled={!o.is_available}
                            onChange={() => toggle(g.id, o.id, single)}
                            className="h-5 w-5 accent-chilli"
                          />
                          <span className="font-semibold">{o.name}</span>
                          <span className="ml-auto text-sm">{!o.is_available ? "Sold out" : o.price_paise ? `+${formatPaise(o.price_paise)}` : ""}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              );
            })}

            <label className="mt-6 block">
              <span className="label">Cooking notes (optional)</span>
              <textarea
                className="field min-h-20"
                maxLength={200}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="No onions, less oil…"
              />
            </label>
          </div>

          <div className="border-t-2 border-charcoal bg-cream px-5 py-4 md:px-7">
            {error && (
              <p role="alert" className="field-error mb-2 mt-0">
                {error}
              </p>
            )}
            <div className="flex items-center gap-3">
              <div className="flex items-center rounded-full border-2 border-charcoal" role="group" aria-label="Quantity">
                <button type="button" className="grid h-11 w-11 place-items-center" onClick={() => setQuantity((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">
                  <Minus className="h-4 w-4" aria-hidden />
                </button>
                <output className="w-7 text-center font-bold" aria-live="polite">
                  {quantity}
                </output>
                <button type="button" className="grid h-11 w-11 place-items-center" onClick={() => setQuantity((q) => Math.min(20, q + 1))} aria-label="Increase quantity">
                  <Plus className="h-4 w-4" aria-hidden />
                </button>
              </div>
              <button type="button" className="btn btn-chilli flex-1" onClick={submit} disabled={soldOut}>
                {soldOut ? "Sold out today" : `${editId ? "Update" : "Add"} · ${formatPaise(unit * quantity)}`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
}
