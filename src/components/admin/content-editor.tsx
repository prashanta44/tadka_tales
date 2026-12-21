"use client";

import { useActionState, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { saveContent } from "@/app/admin/(panel)/content/actions";
import { Field, inputCls, btnPrimary, btnSecondary } from "./ui";
import { Result } from "./form-bits";

type Json = string | number | boolean | null | Json[] | { [k: string]: Json };

interface Choices {
  dishes: { slug: string; name: string }[];
  combos: { slug: string; name: string }[];
  media: { url: string; alt: string }[];
  styles: readonly string[];
}

const LABELS: Record<string, string> = {
  primary_cta: "Main button",
  secondary_cta: "Second button",
  href: "Link",
  label: "Text",
  q: "Question",
  a: "Answer",
  body: "Text",
  image_url: "Image",
  og_image_url: "Image",
  combo_slug: "Combo",
  is_sample: "Marked as sample copy",
  enabled: "Animation on",
  delivery_note: "Delivery note",
};
const ENUMS: Record<string, readonly string[]> = {
  effect: ["float", "orbit", "static"],
  intensity: ["low", "medium", "high"],
  tone: ["turmeric", "cream", "leaf", "chilli"],
  dish: ["masala-dosa"],
};
// Templates for new list items, keyed by the list's field name.
const ITEM_TEMPLATES: Record<string, Json> = {
  items: { title: "", body: "", code: "", tone: "turmeric" },
  sections: { heading: "", body: "" },
  steps: { title: "", body: "" },
};
const FIXED_LENGTH = new Set(["steps"]);
const LONG_TEXT = /^(body|a|paragraphs|greeting)$/;

const labelFor = (k: string) => LABELS[k] ?? k.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

function blankLike(v: Json): Json {
  if (typeof v === "string") return "";
  if (typeof v === "number") return 0;
  if (typeof v === "boolean") return false;
  if (Array.isArray(v)) return [];
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, blankLike(x)]));
  return null;
}

function Node({ name, value, onChange, choices, parentKey, id }: { name: string; value: Json; onChange: (v: Json) => void; choices: Choices; parentKey?: string; id: string }) {
  // FAQ lists use q/a items; offers use title/body/code/tone.
  const template = (list: Json[]) => (name === "items" && parentKey === "faq" ? { q: "", a: "" } : list.length ? blankLike(list[0]) : (ITEM_TEMPLATES[name] ?? ""));

  if (typeof value === "boolean") {
    return (
      <label className="flex items-center gap-2 text-sm">
        <input id={id} type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4" /> {labelFor(name)}
      </label>
    );
  }
  if (typeof value === "number") {
    return (
      <Field label={labelFor(name)} htmlFor={id}>
        <input id={id} type="number" value={value} onChange={(e) => onChange(Number(e.target.value))} className={inputCls} />
      </Field>
    );
  }
  if (typeof value === "string" || value === null) {
    const v = value ?? "";
    if (name.endsWith("_url")) {
      return (
        <Field label={labelFor(name)} htmlFor={id} hint="Upload images in the media library">
          <select id={id} value={v} onChange={(e) => onChange(e.target.value || null)} className={inputCls}>
            <option value="">None (use the illustration)</option>
            {v && !choices.media.some((m) => m.url === v) && <option value={v}>Current image</option>}
            {choices.media.map((m) => (
              <option key={m.url} value={m.url}>
                {m.alt || m.url.split("/").pop()}
              </option>
            ))}
          </select>
        </Field>
      );
    }
    const options = name === "combo_slug" ? choices.combos.map((c) => [c.slug, c.name] as const) : parentKey === "dishes" ? choices.dishes.map((d) => [d.slug, d.name] as const) : (ENUMS[name] ?? (name === "animation" ? ["wiggle", "bounce", "none"] : null))?.map((o) => [o, o] as const);
    if (options) {
      return (
        <Field label={labelFor(name)} htmlFor={id}>
          <select id={id} value={v} onChange={(e) => onChange(e.target.value)} className={inputCls}>
            {!options.some(([o]) => o === v) && <option value={v}>{v || "Choose…"}</option>}
            {options.map(([o, l]) => (
              <option key={o} value={o}>
                {l}
              </option>
            ))}
          </select>
        </Field>
      );
    }
    if (name === "updated") {
      return (
        <Field label="Last updated" htmlFor={id}>
          <input id={id} type="date" value={v} onChange={(e) => onChange(e.target.value)} className={inputCls} />
        </Field>
      );
    }
    const long = LONG_TEXT.test(name) || LONG_TEXT.test(parentKey ?? "") || v.length > 90;
    return (
      <Field label={labelFor(name)} htmlFor={id}>
        {long ? (
          <textarea id={id} value={v} rows={Math.min(10, Math.max(3, Math.ceil(v.length / 90)))} onChange={(e) => onChange(e.target.value)} className={inputCls} />
        ) : (
          <input id={id} value={v} onChange={(e) => onChange(e.target.value)} className={inputCls} />
        )}
      </Field>
    );
  }
  if (Array.isArray(value)) {
    const fixed = FIXED_LENGTH.has(name);
    const move = (i: number, d: number) => {
      const next = value.slice();
      [next[i], next[i + d]] = [next[i + d], next[i]];
      onChange(next);
    };
    return (
      <fieldset className="rounded-md border border-neutral-200 p-3">
        <legend className="px-1 text-sm font-semibold">{labelFor(name)}</legend>
        <ol className="space-y-3">
          {value.map((item, i) => (
            <li key={i} className="flex gap-2">
              <div className="min-w-0 flex-1">
                <Node name={typeof item === "object" ? `${i + 1}` : name === "paragraphs" ? `Paragraph ${i + 1}` : name === "headline" ? `Line ${i + 1}` : name === "dishes" ? `Dish ${i + 1}` : `${i + 1}`} value={item} parentKey={name} choices={choices} id={`${id}-${i}`} onChange={(v) => onChange(value.map((x, j) => (j === i ? v : x)))} />
              </div>
              {!fixed && (
                <div className="flex flex-col gap-1 pt-6">
                  <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="rounded p-1 hover:bg-neutral-100 disabled:opacity-30">
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button type="button" aria-label="Move down" disabled={i === value.length - 1} onClick={() => move(i, 1)} className="rounded p-1 hover:bg-neutral-100 disabled:opacity-30">
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button type="button" aria-label="Remove" onClick={() => onChange(value.filter((_, j) => j !== i))} className="rounded p-1 text-red-700 hover:bg-red-50">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}
            </li>
          ))}
        </ol>
        {!fixed && (
          <button type="button" onClick={() => onChange([...value, template(value)])} className={`${btnSecondary} mt-3`}>
            <Plus className="h-4 w-4" aria-hidden /> Add
          </button>
        )}
      </fieldset>
    );
  }
  // Object
  const entries = Object.entries(value);
  const flat = entries.every(([, v]) => typeof v !== "object" || v === null);
  return (
    <fieldset className={/^\d+$/.test(name) ? "space-y-3" : "space-y-3 rounded-md border border-neutral-200 p-3"}>
      {!/^\d+$/.test(name) && <legend className="px-1 text-sm font-semibold">{labelFor(name)}</legend>}
      <div className={flat && entries.length > 1 ? "grid gap-3 sm:grid-cols-2" : "space-y-3"}>
        {entries.map(([k, v]) => (
          <Node key={k} name={k} value={v} parentKey={parentKey === "faq" ? "faq" : name} choices={choices} id={`${id}-${k}`} onChange={(nv) => onChange({ ...value, [k]: nv })} />
        ))}
      </div>
    </fieldset>
  );
}

export function ContentEditor({ blockKey, initial, initialStyle, choices }: { blockKey: string; initial: Json; initialStyle: string; choices: Choices }) {
  const [data, setData] = useState<Json>(initial);
  const [style, setStyle] = useState(initialStyle);
  const [state, action, pending] = useActionState(saveContent, {});
  const page = blockKey.split(".")[0];
  const fieldErrors = Object.entries(state.fields ?? {});

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="key" value={blockKey} />
      <input type="hidden" name="data" value={JSON.stringify(data)} />
      {page === "home" && (
        <Field label="Section colour" htmlFor="style">
          <select id="style" name="style" value={style} onChange={(e) => setStyle(e.target.value)} className={`${inputCls} max-w-xs`}>
            {choices.styles.map((s) => (
              <option key={s} value={s}>
                {s === "default" ? "Default for this section" : s}
              </option>
            ))}
          </select>
        </Field>
      )}
      {page !== "home" && <input type="hidden" name="style" value={style} />}
      <Node name="content" value={data} onChange={setData} choices={choices} parentKey={page} id="c" />
      {fieldErrors.length > 0 && (
        <ul className="rounded-md bg-red-50 p-3 text-sm text-red-800" role="alert">
          {fieldErrors.map(([k, v]) => (
            <li key={k}>
              <span className="font-semibold">{k.replace(/\./g, " › ").replace(/_/g, " ")}</span>: {v}
            </li>
          ))}
        </ul>
      )}
      <div className="sticky bottom-4 flex flex-wrap items-center gap-2 rounded-lg border border-neutral-200 bg-white p-3 shadow-sm">
        <button name="intent" value="draft" className={btnSecondary} disabled={pending}>
          Save draft
        </button>
        <button
          name="intent"
          value="publish"
          className={btnPrimary}
          disabled={pending}
          onClick={(e) => {
            if (!window.confirm("Publish this content to the live site?")) e.preventDefault();
          }}
        >
          Publish
        </button>
        {page === "home" && (
          <a href="/admin/content/preview" target="_blank" className="text-sm underline">
            Preview saved drafts
          </a>
        )}
        <Result state={state} />
      </div>
    </form>
  );
}
