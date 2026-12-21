"use client";

import { useState } from "react";
import { ActionForm, Result, SubmitButton } from "@/components/admin/form-bits";
import { Field, inputCls } from "@/components/admin/ui";
import { saveCoupon } from "./actions";

export interface CouponValues {
  id: string;
  code: string;
  description: string;
  discount_type: "percent" | "fixed" | "free_delivery";
  discount_value: number;
  min_order_paise: number;
  max_discount_paise: number | null;
  starts_at: string | null;
  ends_at: string | null;
  usage_limit: number | null;
  per_customer_limit: number | null;
  is_active: boolean;
  product_ids: string[] | null;
}

const istDay = (iso: string | null, minusDay = false) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (minusDay) d.setTime(d.getTime() - 1);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);
};
const rupees = (p: number | null) => (p == null || p === 0 ? "" : String(p / 100));

export function CouponForm({ initial, products }: { initial?: CouponValues; products: { id: string; name: string }[] }) {
  const [type, setType] = useState(initial?.discount_type ?? "percent");
  const k = initial?.id ?? "new";
  return (
    <ActionForm action={saveCoupon} resetOnSuccess={!initial} className="space-y-3">
      {(state) => {
        const e = state.fields ?? {};
        return (
          <>
            {initial && <input type="hidden" name="id" value={initial.id} />}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Code" htmlFor={`code-${k}`} error={e.code}>
                <input id={`code-${k}`} name="code" required defaultValue={initial?.code} className={`${inputCls} uppercase`} />
              </Field>
              <Field label="Type" htmlFor={`type-${k}`}>
                <select id={`type-${k}`} name="discount_type" value={type} onChange={(ev) => setType(ev.target.value as typeof type)} className={inputCls}>
                  <option value="percent">Percent off</option>
                  <option value="fixed">Rupees off</option>
                  <option value="free_delivery">Free delivery</option>
                </select>
              </Field>
              {type !== "free_delivery" && (
                <Field label={type === "percent" ? "Percent off" : "Amount off (₹)"} htmlFor={`value-${k}`} error={e.value}>
                  <input
                    id={`value-${k}`}
                    name="value"
                    inputMode="decimal"
                    required
                    defaultValue={initial ? (initial.discount_type === "fixed" ? initial.discount_value / 100 : initial.discount_value || "") : ""}
                    className={inputCls}
                  />
                </Field>
              )}
              {type === "percent" && (
                <Field label="Maximum discount (₹)" htmlFor={`max-${k}`} hint="Optional cap" error={e.max_discount_paise}>
                  <input id={`max-${k}`} name="max_discount" inputMode="decimal" defaultValue={rupees(initial?.max_discount_paise ?? null)} className={inputCls} />
                </Field>
              )}
            </div>
            <Field label="Description (shown at checkout)" htmlFor={`desc-${k}`}>
              <input id={`desc-${k}`} name="description" maxLength={200} defaultValue={initial?.description} className={inputCls} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <Field label="Minimum order (₹)" htmlFor={`min-${k}`} error={e.min_order_paise}>
                <input id={`min-${k}`} name="min_order" inputMode="decimal" defaultValue={rupees(initial?.min_order_paise ?? null)} className={inputCls} />
              </Field>
              <Field label="Starts" htmlFor={`starts-${k}`}>
                <input id={`starts-${k}`} name="starts" type="date" defaultValue={istDay(initial?.starts_at ?? null)} className={inputCls} />
              </Field>
              <Field label="Ends (inclusive)" htmlFor={`ends-${k}`} error={e.ends}>
                <input id={`ends-${k}`} name="ends" type="date" defaultValue={istDay(initial?.ends_at ?? null, true)} className={inputCls} />
              </Field>
              <Field label="Total uses" htmlFor={`limit-${k}`} hint="Blank for unlimited">
                <input id={`limit-${k}`} name="usage_limit" type="number" min={1} defaultValue={initial?.usage_limit ?? ""} className={inputCls} />
              </Field>
              <Field label="Uses per customer" htmlFor={`pcl-${k}`} hint="Counted by phone number">
                <input id={`pcl-${k}`} name="per_customer_limit" type="number" min={1} defaultValue={initial?.per_customer_limit ?? ""} className={inputCls} />
              </Field>
            </div>
            <details className="rounded-md border border-neutral-200 p-2">
              <summary className="cursor-pointer text-sm font-medium">
                Only for certain dishes {initial?.product_ids?.length ? `(${initial.product_ids.length} selected)` : "(all dishes)"}
              </summary>
              <div className="mt-2 grid max-h-56 gap-1 overflow-y-auto text-sm sm:grid-cols-3">
                {products.map((p) => (
                  <label key={p.id} className="flex items-center gap-2">
                    <input type="checkbox" name="product_ids" value={p.id} defaultChecked={initial?.product_ids?.includes(p.id)} className="h-4 w-4" />
                    {p.name}
                  </label>
                ))}
              </div>
            </details>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="is_active" defaultChecked={initial?.is_active ?? true} className="h-4 w-4" /> Active
              </label>
              <SubmitButton>{initial ? "Save coupon" : "Create coupon"}</SubmitButton>
              <Result state={state} />
            </div>
          </>
        );
      }}
    </ActionForm>
  );
}
