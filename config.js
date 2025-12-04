// config.js
module.exports = {
  TELEGRAM_TOKEN: process.env.TELEGRAM_BOT_TOKEN || "<PUT_YOUR_TELEGRAM_TOKEN_HERE>",
  OPENAI_API_KEY: process.env.OPENAI_API_KEY || "<PUT_YOUR_OPENAI_KEY_HERE>",
  MODEL: process.env.OPENAI_MODEL || "gpt-4",
  DEFAULT_LANG: "ar",
  STORAGE_FILE: process.env.STORAGE_FILE || "./data/storage.json",
  STATS_FILE: process.env.STATS_FILE || "./data/stats.json",
  CONTEXT_TTL_MESSAGES: 25,
  MAX_CONTEXT_TOKENS: 3000,
};

