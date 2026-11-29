/** Reads a required environment variable or fails with a helpful message. */
export function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(
      `Missing environment variable ${name}. Copy .env.example to .env and see docs/shopware-setup.md.`,
    );
  }
  return value;
}

/** Shopware base URL without trailing slash, e.g. http://localhost:8090 */
export const shopwareUrl = () => requireEnv("SHOPWARE_URL").replace(/\/+$/, "");
