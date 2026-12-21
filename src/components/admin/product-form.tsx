"use client";

import { useActionState, useState } from "react";
import { saveProduct } from "@/app/admin/(panel)/products/actions";
import { DishArt } from "@/components/food/dish-art";
import { Field, Panel, inputCls } from "./ui";
import { Result, SubmitButton } from "./form-bits";

export interface ProductFormValues {
  id?: string;
  name: string;
  slug: string;
  category_id: string;
  short_description: string;
  description: string;
  cuisine: string;
  is_veg: boolean;
  spice_level: number;
  serving_size: string;
  ingredients: string[];
  allergens: string[];
  prep_minutes: number;
  price_paise: number;
  compare_at_paise: number | null;
  image_url: string | null;
  image_alt: string | null;
  art: string | null;
  is_available: boolean;
  is_featured: boolean;
  is_bestseller: boolean;
  is_new: boolean;
  sort_order: number;
  modifier_group_ids: string[];
}

const toRupees = (p: number | null) => (p == null ? "" : (p / 100).toFixed(p % 100 ? 2 : 0));
const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

export function ProductForm({
  initial,
  categories,
  groups,
  artKeys,
  media,
}: {
  initial: ProductFormValues;
  categories: { id: string; name: string }[];
  groups: { id: string; name: string; options: number }[];
  artKeys: string[];
  media: { url: string; alt: string }[];
}) {
  const [state, action] = useActionState(saveProduct, {});
  const [name, setName] = useState(initial.name);
  const [slug, setSlug] = useState(initial.slug);
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.id));
  const [art, setArt] = useState(initial.art ?? "");
  const [imageUrl, setImageUrl] = useState(initial.image_url ?? "");
  const e = state.fields ?? {};

  return (
    <form action={action} className="grid gap-4 lg:grid-cols-3">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <div className="space-y-4 lg:col-span-2">
        <Panel title="Basics">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="name" error={e.name}>
              <input
                id="name"
                name="name"
                required
                maxLength={80}
                value={name}
                onChange={(ev) => {
                  setName(ev.target.value);
                  if (!slugTouched) setSlug(slugify(ev.target.value));
                }}
                className={inputCls}
              />
            </Field>
            <Field label="URL slug" htmlFor="slug" hint={`/menu/${slug || "…"}`} error={e.slug}>
              <input
                id="slug"
                name="slug"
                required
                value={slug}
                onChange={(ev) => {
                  setSlugTouched(true);
                  setSlug(ev.target.value);
                }}
                className={inputCls}
              />
            </Field>
            <Field label="Category" htmlFor="category_id" error={e.category_id}>
              <select id="category_id" name="category_id" defaultValue={initial.category_id} required className={inputCls}>
                <option value="">Choose…</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Cuisine" htmlFor="cuisine">
              <select id="cuisine" name="cuisine" defaultValue={initial.cuisine} className={inputCls}>
                <option value="north_indian">North Indian</option>
                <option value="south_indian">South Indian</option>
                <option value="pan_indian">Pan-Indian</option>
              </select>
            </Field>
          </div>
          <div className="mt-4 space-y-4">
            <Field label="Short description" htmlFor="short_description" hint="One line for menu rows (160 characters)" error={e.short_description}>
              <input id="short_description" name="short_description" maxLength={160} defaultValue={initial.short_description} className={inputCls} />
            </Field>
            <Field label="Full description" htmlFor="description" error={e.description}>
              <textarea id="description" name="description" rows={4} maxLength={1200} defaultValue={initial.description} className={inputCls} />
            </Field>
          </div>
        </Panel>

        <Panel title="Price and preparation">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Price (₹)" htmlFor="price" error={e.price_paise}>
              <input id="price" name="price" inputMode="decimal" required defaultValue={toRupees(initial.price_paise || null)} className={inputCls} />
            </Field>
            <Field label="Original price (₹)" htmlFor="compare_at" hint="Optional. Shows the dish as reduced." error={e.compare_at_paise}>
              <input id="compare_at" name="compare_at" inputMode="decimal" defaultValue={toRupees(initial.compare_at_paise)} className={inputCls} />
            </Field>
            <Field label="Prep time (minutes)" htmlFor="prep_minutes" error={e.prep_minutes}>
              <input id="prep_minutes" name="prep_minutes" type="number" min={1} max={180} defaultValue={initial.prep_minutes} className={inputCls} />
            </Field>
            <Field label="Serving size" htmlFor="serving_size" hint="e.g. Serves 1, 2 pieces">
              <input id="serving_size" name="serving_size" maxLength={60} defaultValue={initial.serving_size} className={inputCls} />
            </Field>
            <Field label="Diet" htmlFor="is_veg">
              <select id="is_veg" name="is_veg" defaultValue={String(initial.is_veg)} className={inputCls}>
                <option value="true">Vegetarian</option>
                <option value="false">Non-vegetarian</option>
              </select>
            </Field>
            <Field label="Spice level" htmlFor="spice_level">
              <select id="spice_level" name="spice_level" defaultValue={initial.spice_level} className={inputCls}>
                <option value={0}>Not spicy</option>
                <option value={1}>Mild</option>
                <option value={2}>Medium</option>
                <option value={3}>Hot</option>
              </select>
            </Field>
          </div>
        </Panel>

        <Panel title="Ingredients and allergens">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Ingredients" htmlFor="ingredients" hint="One per line or comma-separated" error={e.ingredients}>
              <textarea id="ingredients" name="ingredients" rows={4} defaultValue={initial.ingredients.join("\n")} className={inputCls} />
            </Field>
            <Field label="Allergens" htmlFor="allergens" hint="e.g. Dairy, Gluten, Nuts" error={e.allergens}>
              <textarea id="allergens" name="allergens" rows={4} defaultValue={initial.allergens.join("\n")} className={inputCls} />
            </Field>
          </div>
        </Panel>

        <Panel title="Customisations">
          {groups.length ? (
            <fieldset>
              <legend className="mb-2 text-sm text-neutral-600">Option groups customers can choose from for this dish</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {groups.map((g) => (
                  <label key={g.id} className="flex items-center gap-2 rounded-md border border-neutral-200 px-3 py-2 text-sm">
                    <input type="checkbox" name="modifier_groups" value={g.id} defaultChecked={initial.modifier_group_ids.includes(g.id)} className="h-4 w-4" />
                    {g.name} <span className="text-neutral-500">({g.options} options)</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ) : (
            <p className="text-sm text-neutral-600">No option groups yet. Create them under Customisations.</p>
          )}
        </Panel>
      </div>

      <div className="space-y-4">
        <Panel title="Visibility">
          <div className="space-y-2 text-sm">
            {(
              [
                ["is_available", "Available to order", initial.is_available],
                ["is_featured", "Featured on the homepage", initial.is_featured],
                ["is_bestseller", "Bestseller badge", initial.is_bestseller],
                ["is_new", "New badge", initial.is_new],
              ] as const
            ).map(([n, label, v]) => (
              <label key={n} className="flex items-center gap-2">
                <input type="checkbox" name={n} defaultChecked={v} className="h-4 w-4" /> {label}
              </label>
            ))}
            <Field label="Sort order" htmlFor="sort_order" hint="Lower numbers appear first">
              <input id="sort_order" name="sort_order" type="number" defaultValue={initial.sort_order} className={inputCls} />
            </Field>
          </div>
        </Panel>

        <Panel title="Picture">
          <div className="mb-3 grid place-items-center rounded-md bg-cream p-3">
            {imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imageUrl} alt="" className="h-40 w-40 object-contain" />
            ) : (
              <DishArt art={art || null} className="h-40 w-40" />
            )}
          </div>
          <div className="space-y-3">
            <Field label="Illustration" htmlFor="art" hint="Used when there's no photo">
              <select id="art" name="art" value={art} onChange={(ev) => setArt(ev.target.value)} className={inputCls}>
                <option value="">Generic plate</option>
                {artKeys.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Photo from media library" htmlFor="image_url">
              <select id="image_url" name="image_url" value={imageUrl} onChange={(ev) => setImageUrl(ev.target.value)} className={inputCls}>
                <option value="">No photo (use the illustration)</option>
                {imageUrl && !media.some((m) => m.url === imageUrl) && <option value={imageUrl}>Current photo</option>}
                {media.map((m) => (
                  <option key={m.url} value={m.url}>
                    {m.alt || m.url.split("/").pop()}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="…or upload a new photo" htmlFor="image_file" hint="JPEG, PNG, WebP or AVIF, up to 5 MB">
              <input id="image_file" name="image_file" type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="block w-full text-sm" />
            </Field>
            <Field label="Photo description (alt text)" htmlFor="image_alt" hint="Describe the photo for people using screen readers">
              <input id="image_alt" name="image_alt" maxLength={200} defaultValue={initial.image_alt ?? ""} className={inputCls} />
            </Field>
          </div>
        </Panel>

        <div className="sticky bottom-4 flex items-center gap-3 rounded-lg border border-neutral-200 bg-white p-3 shadow-sm">
          <SubmitButton>{initial.id ? "Save changes" : "Create product"}</SubmitButton>
          <Result state={state} />
        </div>
      </div>
    </form>
  );
}
