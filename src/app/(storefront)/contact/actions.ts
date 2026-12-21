"use server";

import { createServiceClient } from "@/lib/supabase/server";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { contactSchema, fieldErrors } from "@/lib/validation";

export interface ContactState {
  ok?: boolean;
  error?: string;
  fields?: Record<string, string>;
}

export async function sendEnquiry(_prev: ContactState, formData: FormData): Promise<ContactState> {
  const field = (k: string) => String(formData.get(k) ?? "");
  // Honeypot filled in: pretend it worked so bots learn nothing.
  if (field("website")) return { ok: true };
  const parsed = contactSchema.safeParse({
    name: field("name"),
    email: field("email"),
    phone: field("phone"),
    message: field("message"),
    website: field("website"),
  });
  if (!parsed.success) return { error: "Check the highlighted fields.", fields: fieldErrors(parsed.error) };
  if (!(await rateLimit("contact", await clientIp(), 5, 3600))) {
    return { error: "You've sent several messages already. Please try again later or call us." };
  }
  const { name, email, phone, message } = parsed.data;
  const { error } = await createServiceClient().from("contact_enquiries").insert({ name, email, phone: phone || null, message });
  if (error) return { error: "We couldn't send your message. Please try again." };
  return { ok: true };
}
