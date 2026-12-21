"use client";

import { ActionForm, Result, SubmitButton } from "@/components/admin/form-bits";
import { Field, inputCls } from "@/components/admin/ui";
import { saveGroup, saveOption } from "./actions";

interface Group {
  id: string;
  name: string;
  kind: string;
  min_select: number;
  max_select: number;
  sort_order: number;
}
interface Option {
  id: string;
  name: string;
  price_paise: number;
  is_available: boolean;
  sort_order: number;
}

export function GroupForm({ initial }: { initial?: Group }) {
  const k = initial?.id ?? "new";
  return (
    <ActionForm action={saveGroup} resetOnSuccess={!initial} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
      {(state) => (
        <>
          {initial && <input type="hidden" name="id" value={initial.id} />}
          <div className="lg:col-span-2">
            <Field label="Group name" htmlFor={`g-name-${k}`} hint="Shown to customers, e.g. Spice preference" error={state.fields?.name}>
              <input id={`g-name-${k}`} name="name" required defaultValue={initial?.name} className={inputCls} />
            </Field>
          </div>
          <Field label="Type" htmlFor={`g-kind-${k}`}>
            <select id={`g-kind-${k}`} name="kind" defaultValue={initial?.kind ?? "addon"} className={inputCls}>
              <option value="addon">Add-ons</option>
              <option value="choice">Choice</option>
              <option value="spice">Spice level</option>
            </select>
          </Field>
          <Field label="Must choose at least" htmlFor={`g-min-${k}`} hint="0 makes it optional" error={state.fields?.min_select}>
            <input id={`g-min-${k}`} name="min_select" type="number" min={0} max={20} defaultValue={initial?.min_select ?? 0} className={inputCls} />
          </Field>
          <Field label="Can choose up to" htmlFor={`g-max-${k}`} error={state.fields?.max_select}>
            <input id={`g-max-${k}`} name="max_select" type="number" min={1} max={20} defaultValue={initial?.max_select ?? 1} className={inputCls} />
          </Field>
          <Field label="Sort order" htmlFor={`g-sort-${k}`}>
            <input id={`g-sort-${k}`} name="sort_order" type="number" defaultValue={initial?.sort_order ?? 0} className={inputCls} />
          </Field>
          <div className="flex items-center gap-3 sm:col-span-2 lg:col-span-6">
            <SubmitButton>{initial ? "Save group" : "Add group"}</SubmitButton>
            <Result state={state} />
          </div>
        </>
      )}
    </ActionForm>
  );
}

export function OptionRow({ groupId, initial }: { groupId: string; initial?: Option }) {
  const k = initial?.id ?? `new-${groupId}`;
  return (
    <ActionForm action={saveOption} resetOnSuccess={!initial} className="flex flex-wrap items-end gap-2">
      {(state) => (
        <>
          {initial ? <input type="hidden" name="id" value={initial.id} /> : <input type="hidden" name="group_id" value={groupId} />}
          <label className="min-w-40 flex-1 text-xs font-medium">
            {initial ? "Option" : "New option"}
            <input id={`o-name-${k}`} name="name" required maxLength={60} defaultValue={initial?.name} className={`${inputCls} mt-1`} />
          </label>
          <label className="w-28 text-xs font-medium">
            Extra (₹)
            <input name="price" inputMode="decimal" defaultValue={initial ? String(initial.price_paise / 100) : "0"} className={`${inputCls} mt-1`} />
          </label>
          <label className="w-20 text-xs font-medium">
            Order
            <input name="sort_order" type="number" defaultValue={initial?.sort_order ?? 0} className={`${inputCls} mt-1`} />
          </label>
          <label className="flex items-center gap-1 pb-2 text-xs">
            <input type="checkbox" name="is_available" defaultChecked={initial?.is_available ?? true} className="h-4 w-4" /> Available
          </label>
          <SubmitButton variant="secondary">{initial ? "Save" : "Add"}</SubmitButton>
          {state.error && <span className="w-full text-xs font-semibold text-red-700">{Object.values(state.fields ?? {})[0] ?? state.error}</span>}
        </>
      )}
    </ActionForm>
  );
}
