import { NextResponse } from "next/server";
import { z } from "zod";
import { createPublicClient } from "@/lib/supabase/server";
import { getProductBySlug } from "@/lib/data/catalog";

/** Public product details (used when editing a cart line). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { data } = await createPublicClient().from("products").select("slug").eq("id", id).is("archived_at", null).maybeSingle();
  const product = data ? await getProductBySlug(data.slug) : null;
  if (!product) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ product });
}
