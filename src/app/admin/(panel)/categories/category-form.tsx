"use client";

import { ActionForm, Result, SubmitButton } from "@/components/admin/form-bits";
import { Field, inputCls } from "@/components/admin/ui";
import { saveCategory } from "./actions";

interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  art: string | null;
  sort_order: number;
  is_active: boolean;
}

export function CategoryForm({ initial, artKeys }: { initial?: Category; artKeys: string[] }) {
  const k = initial?.id ?? "new";
  return (
    <ActionForm action={saveCategory} resetOnSuccess={!initial} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
      {(state) => (
        <>
          {initial && <input type="hidden" name="id" value={initial.id} />}
          <Field label="Name" htmlFor={`name-${k}`} error={state.fields?.name}>
            <input id={`name-${k}`} name="name" required defaultValue={initial?.name} className={inputCls} />
          </Field>
          <Field label="Slug" htmlFor={`slug-${k}`} error={state.fields?.slug}>
            <input id={`slug-${k}`} name="slug" required defaultValue={initial?.slug} className={inputCls} />
          </Field>
          <div className="lg:col-span-2">
            <Field label="Description" htmlFor={`desc-${k}`} error={state.fields?.description}>
              <input id={`desc-${k}`} name="description" maxLength={300} defaultValue={initial?.description ?? ""} className={inputCls} />
            </Field>
          </div>
          <Field label="Illustration" htmlFor={`art-${k}`}>
            <select id={`art-${k}`} name="art" defaultValue={initial?.art ?? ""} className={inputCls}>
              <option value="">None</option>
              {artKeys.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Sort order" htmlFor={`sort-${k}`}>
            <input id={`sort-${k}`} name="sort_order" type="number" defaultValue={initial?.sort_order ?? 100} className={inputCls} />
          </Field>
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2 lg:col-span-6">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="is_active" defaultChecked={initial?.is_active ?? true} className="h-4 w-4" /> Show on the menu
            </label>
            <SubmitButton>{initial ? "Save" : "Add category"}</SubmitButton>
            <Result state={state} />
          </div>
        </>
      )}
    </ActionForm>
  );
}
