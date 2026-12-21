import { NextResponse } from "next/server";
import { getOrderForViewer } from "@/lib/order-view";
import { clientIp, rateLimit } from "@/lib/rate-limit";

// Polled by the tracking page.
export async function GET(request: Request, { params }: { params: Promise<{ number: string }> }) {
  if (!(await rateLimit("track", await clientIp(), 60, 60))) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }
  const { number } = await params;
  const token = new URL(request.url).searchParams.get("t");
  const order = await getOrderForViewer(number, token);
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  return NextResponse.json({ order }, { headers: { "Cache-Control": "no-store" } });
}
