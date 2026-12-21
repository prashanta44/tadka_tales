"use client";

import { useState } from "react";
import { ActionForm, Result, SubmitButton } from "@/components/admin/form-bits";
import { Field, inputCls } from "@/components/admin/ui";
import { updateMediaAlt, uploadMedia } from "./actions";

const KINDS = [
  ["product", "Dish photo"],
  ["ingredient", "Ingredient"],
  ["banner", "Banner"],
  ["mascot", "Mascot"],
  ["logo", "Logo"],
  ["general", "Other"],
] as const;

export function UploadForm() {
  const [preview, setPreview] = useState<string | null>(null);
  return (
    <ActionForm action={uploadMedia} resetOnSuccess className="grid gap-3 md:grid-cols-[8rem_1fr]">
      {(state) => (
        <>
          <div className="grid h-32 w-32 place-items-center overflow-hidden rounded-md border border-dashed border-neutral-300 bg-neutral-50 text-xs text-neutral-500">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {preview && !state.ok ? <img src={preview} alt="" className="h-full w-full object-cover" /> : "Preview"}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Image" htmlFor="file" hint="JPEG, PNG, WebP or AVIF, up to 5 MB">
              <input
                id="file"
                name="file"
                type="file"
                required
                accept="image/jpeg,image/png,image/webp,image/avif"
                className="block w-full text-sm"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  setPreview(f ? URL.createObjectURL(f) : null);
                }}
              />
            </Field>
            <Field label="Type" htmlFor="kind">
              <select id="kind" name="kind" className={inputCls}>
                {KINDS.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </Field>
            <div className="sm:col-span-2">
              <Field label="Description (alt text)" htmlFor="alt" hint="What's in the picture, e.g. “Masala dosa with coconut chutney”">
                <input id="alt" name="alt" required maxLength={200} className={inputCls} />
              </Field>
            </div>
            <div className="flex items-center gap-3 sm:col-span-2">
              <SubmitButton pendingText="Uploading…">Upload</SubmitButton>
              <Result state={state} />
            </div>
          </div>
        </>
      )}
    </ActionForm>
  );
}

export function AltForm({ id, alt }: { id: string; alt: string }) {
  return (
    <ActionForm action={updateMediaAlt} className="flex gap-1">
      {(state) => (
        <>
          <input type="hidden" name="id" value={id} />
          <input name="alt" defaultValue={alt} maxLength={200} aria-label="Alt text" className={`${inputCls} py-1 text-xs`} />
          <SubmitButton variant="secondary" pendingText="…">
            {state.ok ? "✓" : "Save"}
          </SubmitButton>
        </>
      )}
    </ActionForm>
  );
}

export function CopyUrl({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="text-xs underline"
      onClick={async () => {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
    >
      {copied ? "Copied" : "Copy link"}
    </button>
  );
}
