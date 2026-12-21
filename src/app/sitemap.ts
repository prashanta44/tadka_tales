import type { MetadataRoute } from "next";
import { createPublicClient } from "@/lib/supabase/server";
import { publicEnv } from "@/lib/public-env";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = publicEnv.siteUrl;
  const pages = ["", "/menu", "/about", "/contact", "/faq", "/legal/privacy", "/legal/terms", "/legal/refunds"].map((p) => ({
    url: `${base}${p}`,
    changeFrequency: "weekly" as const,
    priority: p === "" ? 1 : 0.7,
  }));
  const { data } = await createPublicClient().from("products").select("slug, updated_at").is("archived_at", null);
  return [
    ...pages,
    ...(data ?? []).map((p) => ({ url: `${base}/menu/${p.slug}`, lastModified: p.updated_at, changeFrequency: "weekly" as const, priority: 0.6 })),
  ];
}
