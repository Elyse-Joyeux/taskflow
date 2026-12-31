import { defineConfig } from "vitest/config";
import dotenv from "dotenv";

dotenv.config();

export default defineConfig({
  test: {
    environment: "node",
    // Never point integration tests at the developer or production DB by default.
    env: {
      NODE_ENV: "test",
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? "",
      // Tests must never send real email, even when .env has SMTP settings.
      SMTP_HOST: "",
      SUPPORT_EMAIL: "",
    },
    fileParallelism: false,
    hookTimeout: 30000,
    testTimeout: 30000,
  },
});
