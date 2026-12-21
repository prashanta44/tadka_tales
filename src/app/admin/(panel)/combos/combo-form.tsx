"use client";

import { ActionForm, Result, SubmitButton } from "@/components/admin/form-bits";
import { Field, inputCls } from "@/components/admin/ui";
import { saveCombo } from "./actions";

const SLOT_LABEL = { main: "Main", bread_rice: "Bread or rice", side: "Side", beverage: "Drink", dessert: "Dessert" } as const;
type Slot = keyof typeof SLOT_LABEL;

export interface ComboValues {
  id: string;
  name: string;
  slug: string;
  description: string;
  discount_type: "percent" | "fixed";
  discount_value: number;
  is_active: boolean;
  sort_order: number;
  items: { slot: Slot; product_id: string }[];
}

export function ComboForm({ initial, products }: { initial?: ComboValues; products: { id: string; name: string; category: string }[] }) {
  const k = initial?.id ?? "new";
  const has = (slot: Slot, id: string) => initial?.items.some((i) => i.slot === slot && i.product_id === id) ?? false;
  return (
    <ActionForm action={saveCombo} className="space-y-4">
      {(state) => (
        <>
          {initial && <input type="hidden" name="id" value={initial.id} />}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Name" htmlFor={`c-name-${k}`} error={state.fields?.name}>
              <input id={`c-name-${k}`} name="name" required defaultValue={initial?.name} className={inputCls} />
            </Field>
            <Field label="Slug" htmlFor={`c-slug-${k}`} error={state.fields?.slug}>
              <input id={`c-slug-${k}`} name="slug" required defaultValue={initial?.slug} className={inputCls} />
            </Field>
            <Field label="Discount type" htmlFor={`c-dt-${k}`}>
              <select id={`c-dt-${k}`} name="discount_type" defaultValue={initial?.discount_type ?? "percent"} className={inputCls}>
                <option value="percent">Percent off</option>
                <option value="fixed">Rupees off</option>
              </select>
            </Field>
            <Field label="Discount" htmlFor={`c-dv-${k}`} hint="Percent (max 50) or rupees" error={state.fields?.discount_value}>
              <input
                id={`c-dv-${k}`}
                name="discount_value"
                type="number"
                min={0}
                defaultValue={initial ? (initial.discount_type === "fixed" ? initial.discount_value / 100 : initial.discount_value) : 10}
                className={inputCls}
              />
            </Field>
          </div>
          <Field label="Description" htmlFor={`c-desc-${k}`}>
            <input id={`c-desc-${k}`} name="description" maxLength={400} defaultValue={initial?.description} className={inputCls} />
          </Field>
          <div className="grid gap-3 md:grid-cols-5">
            {(Object.keys(SLOT_LABEL) as Slot[]).map((slot) => (
              <fieldset key={slot} className="rounded-md border border-neutral-200 p-2">
                <legend className="px-1 text-sm font-semibold">{SLOT_LABEL[slot]}</legend>
                <div className="max-h-56 space-y-1 overflow-y-auto text-sm">
                  {products.map((p) => (
                    <label key={p.id} className="flex items-start gap-2">
                      <input type="checkbox" name={`slot_${slot}`} value={p.id} defaultChecked={has(slot, p.id)} className="mt-0.5 h-4 w-4" />
                      <span>
                        {p.name} <span className="text-xs text-neutral-500">{p.category}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
          <p className="text-xs text-neutral-500">Customers pick one dish for each slot that has dishes. Leave a slot empty to skip it.</p>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="is_active" defaultChecked={initial?.is_active ?? true} className="h-4 w-4" /> Active
            </label>
            <label className="flex items-center gap-2 text-sm">
              Sort order <input name="sort_order" type="number" defaultValue={initial?.sort_order ?? 0} className={`${inputCls} w-20`} />
            </label>
            <SubmitButton>{initial ? "Save combo" : "Create combo"}</SubmitButton>
            <Result state={state} />
          </div>
        </>
      )}
    </ActionForm>
  );
}
