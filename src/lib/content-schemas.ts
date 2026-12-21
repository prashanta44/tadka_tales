/**
 * CMS content is structured data validated against these schemas. No HTML or scripts are ever
 * stored or rendered: text is rendered as text, links must be relative paths, #anchors or https URLs.
 */
import { z } from "zod";

const text = (max: number) => z.string().trim().max(max);
const href = z
  .string()
  .trim()
  .max(300)
  .refine((v) => /^(\/(?!\/)|#|https:\/\/)/.test(v), "Use a path like /menu, an #anchor, or an https:// link.");
const imageUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^(https?:\/\/|\/)/.test(v), "Use an image from the media library.")
  .nullable()
  .optional();
const cta = z.object({ label: text(40).min(1), href });
const intensity = z.enum(["low", "medium", "high"]);

export const BLOCK_STYLES = ["default", "chilli", "turmeric", "leaf", "cream", "charcoal"] as const;

export const contentSchemas = {
  "home.hero": z.object({
    headline: z.array(text(40).min(1)).min(1).max(3),
    body: text(240),
    primary_cta: cta,
    secondary_cta: cta,
    dishes: z.array(z.string().regex(/^[a-z0-9-]+$/)).min(1).max(5),
    image_url: imageUrl,
    animation: z.object({ enabled: z.boolean(), effect: z.enum(["float", "orbit", "static"]), intensity }),
  }),
  "home.categories": z.object({ title: text(80).min(1) }),
  "home.signature": z.object({ title: text(80).min(1), body: text(200) }),
  "home.ingredients": z.object({
    title: text(80).min(1),
    body: text(240),
    dish: z.enum(["masala-dosa"]),
    labels: z.record(z.enum(["dosa", "masala", "mustard", "curry", "chutney", "sambar"]), text(80)),
    animation: z.object({ enabled: z.boolean(), intensity }),
  }),
  "home.build_meal": z.object({ title: text(80).min(1), body: text(200), combo_slug: z.string().regex(/^[a-z0-9-]+$/) }),
  "home.offers": z.object({
    title: text(80).min(1),
    items: z
      .array(
        z.object({
          title: text(60).min(1),
          body: text(160),
          code: z.string().trim().max(20).regex(/^[A-Za-z0-9]*$/).optional(),
          tone: z.enum(["turmeric", "cream", "leaf", "chilli"]),
        }),
      )
      .max(4),
  }),
  "home.story": z.object({
    title: text(80).min(1),
    paragraphs: z.array(text(600)).min(1).max(5),
    image_url: imageUrl,
    is_sample: z.boolean().optional(),
  }),
  "home.how": z.object({
    title: text(80).min(1),
    steps: z.array(z.object({ title: text(40).min(1), body: text(140) })).length(4),
  }),
  "home.mascot": z.object({
    name: text(30).min(1),
    greeting: text(80),
    animation: z.enum(["wiggle", "bounce", "none"]),
  }),
  "about.main": z.object({ title: text(80).min(1), paragraphs: z.array(text(800)).min(1).max(8), is_sample: z.boolean().optional() }),
  "faq.main": z.object({ items: z.array(z.object({ q: text(160).min(1), a: text(800).min(1) })).max(30) }),
  "contact.main": z.object({ title: text(80).min(1), body: text(300) }),
  "legal.privacy": legalSchema(),
  "legal.terms": legalSchema(),
  "legal.refunds": legalSchema(),
  "global.footer": z.object({ blurb: text(160), delivery_note: text(200) }),
} as const;

function legalSchema() {
  return z.object({
    title: text(80).min(1),
    updated: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    sections: z.array(z.object({ heading: text(100).min(1), body: text(3000) })).min(1).max(30),
  });
}

export type BlockKey = keyof typeof contentSchemas;
export type BlockData<K extends BlockKey> = z.infer<(typeof contentSchemas)[K]>;

export const BLOCK_LABELS: Record<BlockKey, string> = {
  "home.hero": "Homepage hero",
  "home.categories": "Category strip",
  "home.signature": "Signature dishes",
  "home.ingredients": "Ingredient story",
  "home.build_meal": "Build your meal",
  "home.offers": "Offers",
  "home.story": "Brand story",
  "home.how": "How it works",
  "home.mascot": "Mascot",
  "about.main": "About page",
  "faq.main": "FAQ",
  "contact.main": "Contact page",
  "legal.privacy": "Privacy policy",
  "legal.terms": "Terms of service",
  "legal.refunds": "Refund and cancellation policy",
  "global.footer": "Footer",
};

export function isBlockKey(key: string): key is BlockKey {
  return key in contentSchemas;
}

/** Parses stored content; returns null when it does not match the schema (rendered as hidden). */
export function parseBlock<K extends BlockKey>(key: K, data: unknown): BlockData<K> | null {
  const result = contentSchemas[key].safeParse(data);
  return result.success ? (result.data as BlockData<K>) : null;
}

// Site settings schemas (also used by the admin forms).
export const settingsSchemas = {
  brand: z.object({ name: text(40).min(1), tagline: text(80), logo_url: imageUrl, favicon_url: imageUrl }),
  contact: z.object({
    phone: text(30),
    whatsapp: text(30),
    email: z.union([z.email(), z.literal("")]),
    address: text(240),
    map_url: z.union([href, z.literal("")]),
  }),
  hours: z.object({
    timezone: z.literal("Asia/Kolkata"),
    days: z
      .array(
        z.object({
          day: z.int().min(0).max(6),
          open: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
          close: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
          closed: z.boolean(),
        }),
      )
      .length(7),
  }),
  ordering: z.object({
    delivery_fee_paise: z.int().min(0).max(100000),
    free_delivery_threshold_paise: z.int().min(0).max(10000000),
    min_order_paise: z.int().min(0).max(10000000),
    tax_percent: z.number().min(0).max(28),
    pickup_enabled: z.boolean(),
    cod_enabled: z.boolean(),
    online_enabled: z.boolean(),
    temporarily_closed: z.boolean(),
    closed_message: text(160),
    base_eta_minutes: z.int().min(5).max(240),
  }),
  seo: z.object({ title: text(70).min(1), description: text(170), og_image_url: imageUrl }),
  social: z.object({
    instagram: z.union([z.url({ protocol: /^https$/ }), z.literal("")]),
    facebook: z.union([z.url({ protocol: /^https$/ }), z.literal("")]),
    x: z.union([z.url({ protocol: /^https$/ }), z.literal("")]),
    youtube: z.union([z.url({ protocol: /^https$/ }), z.literal("")]),
  }),
  security: z.object({ require_admin_mfa: z.boolean() }),
} as const;

export type SettingsKey = keyof typeof settingsSchemas;
export type SettingsValue<K extends SettingsKey> = z.infer<(typeof settingsSchemas)[K]>;
