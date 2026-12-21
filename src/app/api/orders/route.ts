import { NextResponse } from "next/server";
import { checkoutSchema, fieldErrors } from "@/lib/validation";
import { CheckoutError, placeOrder } from "@/lib/orders";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  // Same-origin only: blocks cross-site form posts.
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.headers.get("host")) {
    return NextResponse.json({ error: "Cross-site request refused." }, { status: 403 });
  }
  if (!(await rateLimit("checkout", await clientIp(), 10, 600))) {
    return NextResponse.json({ error: "Too many order attempts. Wait a few minutes and try again." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Check the highlighted fields.", fields: fieldErrors(parsed.error) }, { status: 400 });
  }

  try {
    const order = await placeOrder(parsed.data);
    return NextResponse.json({ order });
  } catch (e) {
    if (e instanceof CheckoutError) {
      return NextResponse.json({ error: e.message, fields: e.field ? { [e.field]: e.message } : undefined }, { status: e.status });
    }
    console.error("checkout failed", (e as Error).message);
    return NextResponse.json({ error: "We couldn't place your order. Nothing was charged. Please try again." }, { status: 500 });
  }
}
