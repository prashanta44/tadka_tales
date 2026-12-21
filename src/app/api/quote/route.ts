import { NextResponse } from "next/server";
import { quoteRequestSchema } from "@/lib/validation";
import { buildServerQuote } from "@/lib/quote-server";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  if (!(await rateLimit("quote", await clientIp(), 120, 60))) {
    return NextResponse.json({ error: "Too many requests. Wait a moment and try again." }, { status: 429 });
  }
  const body = await request.json().catch(() => null);
  const parsed = quoteRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Your cart has an item we couldn't read. Remove it and add it again." }, { status: 400 });
  }
  try {
    const quote = await buildServerQuote(parsed.data);
    return NextResponse.json({ quote });
  } catch (e) {
    console.error("quote failed", (e as { code?: string }).code ?? "unknown");
    return NextResponse.json({ error: "Couldn't price your cart right now. Try again in a moment." }, { status: 503 });
  }
}
