"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { fieldErrors, profileSchema, savedAddressSchema } from "@/lib/validation";

export interface FormState {
  ok?: boolean;
  error?: string;
  fields?: Record<string, string>;
}

async function userOrThrow() {
  const user = await getSessionUser();
  if (!user) throw new Error("Not signed in");
  return user;
}

export async function saveProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await userOrThrow();
  const parsed = profileSchema.safeParse({ fullName: formData.get("fullName"), phone: formData.get("phone") });
  if (!parsed.success) return { fields: fieldErrors(parsed.error) };
  const db = await createClient();
  // RLS limits this to the caller's own row; the column grant limits it to name and phone.
  const { error } = await db
    .from("profiles")
    .update({ full_name: parsed.data.fullName, phone: parsed.data.phone || null })
    .eq("id", user.id);
  if (error) return { error: "Couldn't save your details." };
  revalidatePath("/account");
  return { ok: true };
}

export async function addAddress(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await userOrThrow();
  const parsed = savedAddressSchema.safeParse({
    label: formData.get("label") || "Home",
    recipientName: formData.get("recipientName"),
    phone: formData.get("phone"),
    line1: formData.get("line1"),
    line2: formData.get("line2") || "",
    landmark: formData.get("landmark") || "",
    city: formData.get("city"),
    pincode: formData.get("pincode"),
    isDefault: formData.get("isDefault") === "on",
  });
  if (!parsed.success) return { fields: fieldErrors(parsed.error) };
  const a = parsed.data;
  const db = await createClient();
  if (a.isDefault) await db.from("addresses").update({ is_default: false }).eq("user_id", user.id);
  const { error } = await db.from("addresses").insert({
    user_id: user.id,
    label: a.label,
    recipient_name: a.recipientName,
    phone: a.phone,
    line1: a.line1,
    line2: a.line2 || null,
    landmark: a.landmark || null,
    city: a.city,
    pincode: a.pincode,
    is_default: a.isDefault,
  });
  if (error) return { error: "Couldn't save that address." };
  revalidatePath("/account");
  return { ok: true };
}

export async function deleteAddress(formData: FormData) {
  await userOrThrow();
  const id = z.uuid().parse(formData.get("id"));
  const db = await createClient();
  await db.from("addresses").delete().eq("id", id); // RLS: own rows only
  revalidatePath("/account");
}

export async function makeDefaultAddress(formData: FormData) {
  const user = await userOrThrow();
  const id = z.uuid().parse(formData.get("id"));
  const db = await createClient();
  await db.from("addresses").update({ is_default: false }).eq("user_id", user.id);
  await db.from("addresses").update({ is_default: true }).eq("id", id);
  revalidatePath("/account");
}
