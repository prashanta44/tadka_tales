import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // "server-only" throws outside React Server Components; unit tests run in plain Node.
      "server-only": fileURLToPath(new URL("./tests/unit/server-only-stub.ts", import.meta.url)),
    },
  },
  test: {
    include: ["tests/unit/**/*.test.ts"],
    environment: "node",
    // Test-only values. Never real secrets.
    env: {
      ORDER_TOKEN_SECRET: "test-order-token-secret-0123456789abcdef",
      RAZORPAY_KEY_ID: "rzp_test_unit",
      RAZORPAY_KEY_SECRET: "unit-test-key-secret",
      RAZORPAY_WEBHOOK_SECRET: "unit-test-webhook-secret",
    },
  },
});
