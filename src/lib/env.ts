import "server-only";

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}. See .env.example.`);
  return value;
}

export const serverEnv = {
  get supabaseSecretKey() {
    return required("SUPABASE_SECRET_KEY");
  },
  get orderTokenSecret() {
    return required("ORDER_TOKEN_SECRET");
  },
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID ?? "",
    keySecret: process.env.RAZORPAY_KEY_SECRET ?? "",
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET ?? "",
    get configured() {
      return Boolean(this.keyId && this.keySecret);
    },
  },
  /** Simulated online checkout, used only while Razorpay keys are absent. */
  demoPayments: process.env.DEMO_PAYMENTS === "true",
  adminRequireMfa:process.env.ADMIN_REQUIRE_MFA === "true",
  resendApiKey: process.env.RESEND_API_KEY ?? "",
  orderEmailFrom: process.env.ORDER_EMAIL_FROM ?? "",
  kitchenAlertEmail: process.env.KITCHEN_ALERT_EMAIL ?? "",
};
