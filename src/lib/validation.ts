import { z } from "zod";

export const phoneSchema = z
  .string()
  .trim()
  .transform((s) => s.replace(/[\s-]/g, "").replace(/^(\+91|0)/, ""))
  .pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a 10-digit Indian mobile number."));

export const pincodeSchema = z.string().trim().regex(/^[1-9]\d{5}$/, "Enter a 6-digit PIN code.");

const comboSlot = z.enum(["main", "bread_rice", "side", "beverage", "dessert"]);

export const cartLineSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("product"),
    productId: z.uuid(),
    quantity: z.int().min(1).max(20),
    optionIds: z.array(z.uuid()).max(20),
    notes: z.string().trim().max(200).optional(),
  }),
  z.strictObject({
    kind: z.literal("combo"),
    comboId: z.uuid(),
    quantity: z.int().min(1).max(20),
    picks: z.array(z.strictObject({ slot: comboSlot, productId: z.uuid() })).min(1).max(5),
  }),
]);

export const quoteRequestSchema = z.strictObject({
  lines: z.array(cartLineSchema).max(30),
  couponCode: z
    .string()
    .trim()
    .max(20)
    .regex(/^[A-Za-z0-9]*$/, "Codes use letters and numbers only.")
    .optional()
    .transform((v) => (v ? v.toUpperCase() : undefined)),
  fulfilment: z.enum(["delivery", "pickup"]).default("delivery"),
  pincode: pincodeSchema.optional().or(z.literal("").transform(() => undefined)),
});

export const addressSchema = z.strictObject({
  line1: z.string().trim().min(3, "Enter your house and street.").max(160),
  line2: z.string().trim().max(160).optional().default(""),
  landmark: z.string().trim().max(100).optional().default(""),
  city: z.string().trim().min(2, "Enter your city.").max(60),
  pincode: pincodeSchema,
});

export const checkoutSchema = z
  .strictObject({
    idempotencyKey: z.string().regex(/^[A-Za-z0-9-]{16,64}$/),
    lines: z.array(cartLineSchema).min(1, "Your cart is empty.").max(30),
    couponCode: quoteRequestSchema.shape.couponCode,
    fulfilment: z.enum(["delivery", "pickup"]),
    paymentMethod: z.enum(["cod", "online"]),
    name: z.string().trim().min(2, "Enter your name.").max(80),
    phone: phoneSchema,
    email: z.union([z.email("Enter a valid email address.").max(200), z.literal("")]).optional(),
    address: addressSchema.optional(),
    instructions: z.string().trim().max(300).optional().default(""),
    saveAddress: z.boolean().optional().default(false),
  })
  .refine((v) => v.fulfilment === "pickup" || v.address, { message: "Enter a delivery address.", path: ["address"] });

export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const contactSchema = z.strictObject({
  name: z.string().trim().min(2, "Enter your name.").max(80),
  email: z.email("Enter a valid email address.").max(200),
  phone: z.union([phoneSchema, z.literal("")]).optional(),
  message: z.string().trim().min(10, "Tell us a little more (at least 10 characters).").max(2000),
  // Honeypot: real people leave it empty.
  website: z.string().max(0).optional().default(""),
});

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72)
  .regex(/[A-Za-z]/, "Include at least one letter.")
  .regex(/\d/, "Include at least one number.");

export const loginSchema = z.strictObject({
  email: z.email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password.").max(72),
  next: z.string().optional(),
});

export const registerSchema = z.strictObject({
  fullName: z.string().trim().min(2, "Enter your name.").max(80),
  email: z.email("Enter a valid email address."),
  password: passwordSchema,
});

export const profileSchema = z.strictObject({
  fullName: z.string().trim().min(2, "Enter your name.").max(80),
  phone: z.union([phoneSchema, z.literal("")]),
});

export const savedAddressSchema = addressSchema.extend({
  label: z.string().trim().min(1).max(30).default("Home"),
  recipientName: z.string().trim().min(2, "Enter the recipient's name.").max(80),
  phone: phoneSchema,
  isDefault: z.boolean().default(false),
});

/** Returns the first message per field, for forms. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    out[key] ??= issue.message;
  }
  return out;
}

/** Only same-site relative paths are allowed as post-login redirects. */
export function safeNext(next: string | undefined | null, fallback = "/account") {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
