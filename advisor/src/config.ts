/**
 * Central runtime configuration. All values come from environment variables
 * (see the root .env.example). Never hardcode secrets here.
 */
export interface AdvisorConfig {
  port: number;
  databaseUrl: string;
  /** Shared secret the storefront sends as Bearer token. */
  apiSecret: string;
  llm: { model: string; apiKey: string };
  embedding: { model: string };
  shopware: { storeApiUrl: string; accessKey: string };
  /** Interval of the background catalog sync in minutes (0 = off). */
  syncIntervalMinutes: number;
  /** Seconds between catalog change checks (0 = off); a change triggers a sync. */
  changeCheckSeconds: number;
  /** Maximum questions per day for all clients together (LLM cost cap). */
  dailyQuestionLimit: number;
}

function required(env: NodeJS.ProcessEnv, name: string): string {
  const value = env[name]?.trim();
  if (!value) throw new Error(`Missing environment variable ${name} (see .env.example).`);
  return value;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AdvisorConfig {
  const port = Number(env.ADVISOR_PORT ?? 4000);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error(`Invalid ADVISOR_PORT: ${env.ADVISOR_PORT}`);
  }
  const shopwareUrl = required(env, "SHOPWARE_URL").replace(/\/+$/, "");
  return {
    port,
    databaseUrl: required(env, "DATABASE_URL"),
    apiSecret: required(env, "ADVISOR_API_SECRET"),
    llm: {
      model: env.LLM_MODEL?.trim() || "claude-haiku-5-5",
      apiKey: env.LLM_API_KEY?.trim() ?? "",
    },
    embedding: { model: env.EMBEDDING_MODEL?.trim() || "Xenova/multilingual-e5-small" },
    shopware: {
      storeApiUrl: `${shopwareUrl}/store-api`,
      accessKey: required(env, "SHOPWARE_ACCESS_KEY"),
    },
    syncIntervalMinutes: Number(env.ADVISOR_SYNC_INTERVAL_MINUTES ?? 60),
    changeCheckSeconds: Number(env.ADVISOR_CHANGE_CHECK_SECONDS ?? 60),
    dailyQuestionLimit: Number(env.ADVISOR_DAILY_QUESTION_LIMIT ?? 500),
  };
}
