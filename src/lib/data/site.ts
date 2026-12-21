import "server-only";
import { cache } from "react";
import { createPublicClient } from "@/lib/supabase/server";
import {
  isBlockKey,
  parseBlock,
  settingsSchemas,
  type BlockData,
  type BlockKey,
  type SettingsKey,
  type SettingsValue,
} from "@/lib/content-schemas";

export const DEFAULT_SETTINGS: { [K in Exclude<SettingsKey, "security">]: SettingsValue<K> } = {
  brand: { name: "Tadka Tales", tagline: "Big flavours. Bigger cravings.", logo_url: null, favicon_url: null },
  contact: { phone: "", whatsapp: "", email: "", address: "", map_url: "" },
  hours: {
    timezone: "Asia/Kolkata",
    days: [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, open: "11:00", close: "23:00", closed: false })),
  },
  ordering: {
    delivery_fee_paise: 4900,
    free_delivery_threshold_paise: 59900,
    min_order_paise: 19900,
    tax_percent: 5,
    pickup_enabled: true,
    cod_enabled: true,
    online_enabled: true,
    temporarily_closed: false,
    closed_message: "",
    base_eta_minutes: 40,
  },
  seo: {
    title: "Tadka Tales — North & South Indian food delivery",
    description: "Freshly prepared North and South Indian favourites, delivered hot.",
    og_image_url: null,
  },
  social: { instagram: "", facebook: "", x: "", youtube: "" },
};

export type PublicSettings = typeof DEFAULT_SETTINGS;

/** Public site settings, validated, with defaults for anything missing or malformed. */
export const getSettings = cache(async (): Promise<PublicSettings> => {
  const { data, error } = await createPublicClient().from("site_settings").select("key, value");
  if (error) throw error;
  const out = structuredClone(DEFAULT_SETTINGS) as Record<string, unknown>;
  for (const row of data ?? []) {
    if (row.key === "security" || !(row.key in DEFAULT_SETTINGS)) continue;
    const parsed = settingsSchemas[row.key as SettingsKey].safeParse(row.value);
    if (parsed.success) out[row.key] = parsed.data;
  }
  return out as PublicSettings;
});

export interface Block<K extends BlockKey = BlockKey> {
  key: K;
  position: number;
  enabled: boolean;
  style: string;
  data: BlockData<K>;
}

export const getBlocks = cache(async (page: string): Promise<Block[]> => {
  const { data, error } = await createPublicClient()
    .from("content_blocks")
    .select("key, position, enabled, style, data")
    .eq("page", page)
    .order("position");
  if (error) throw error;
  const out: Block[] = [];
  for (const row of data ?? []) {
    if (!isBlockKey(row.key)) continue;
    const parsed = parseBlock(row.key, row.data);
    if (parsed) out.push({ ...row, key: row.key, data: parsed } as Block);
  }
  return out;
});

export async function getBlock<K extends BlockKey>(key: K): Promise<Block<K> | null> {
  const page = key.split(".")[0];
  const blocks = await getBlocks(page);
  const block = blocks.find((b) => b.key === key);
  return block && block.enabled ? (block as Block<K>) : null;
}
