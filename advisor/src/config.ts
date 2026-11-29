/**
 * Central runtime configuration. All values come from environment variables
 * (see the root .env.example). Never hardcode secrets here.
 */
export interface AdvisorConfig {
  port: number;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AdvisorConfig {
  const port = Number(env.ADVISOR_PORT ?? 4000);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error(`Invalid ADVISOR_PORT: ${env.ADVISOR_PORT}`);
  }
  return { port };
}
