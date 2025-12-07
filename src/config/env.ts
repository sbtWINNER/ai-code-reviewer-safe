// src/config/env.ts
export const config = {
  OPENAI_API_KEY: process.env.OPENAI_API_KEY || "",
  TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN || "",
  TELEGRAM_CHAT_ID: process.env.TELEGRAM_CHAT_ID || "",

  // Redis / Queue
  REDIS_URL: process.env.REDIS_URL || "",
  REDIS_HOST: process.env.REDIS_HOST || "localhost",
  REDIS_PORT: Number(process.env.REDIS_PORT || 6379),
  REDIS_PASSWORD: process.env.REDIS_PASSWORD || "",

  // Database
  DATABASE_URL: process.env.DATABASE_URL || "",

  // GitHub / Slack
  GITHUB_TOKEN: process.env.GITHUB_TOKEN || "",
  GITHUB_WEBHOOK_SECRET: process.env.GITHUB_WEBHOOK_SECRET || "",
  SLACK_SIGNING_SECRET: process.env.SLACK_SIGNING_SECRET || "",
  SLACK_BOT_TOKEN: process.env.SLACK_BOT_TOKEN || "",
  SLACK_CHANNEL_ID: process.env.SLACK_CHANNEL_ID || "",
};
