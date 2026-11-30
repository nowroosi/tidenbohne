/**
 * Sets keys in a dotenv file's content: replaces existing assignments in
 * place, appends missing ones. Comments and other lines stay untouched.
 */
export function upsertEnv(content: string, values: Record<string, string>): string {
  const lines = content.length > 0 ? content.replace(/\n$/, "").split("\n") : [];
  const missing = new Map(Object.entries(values));
  const updated = lines.map((line) => {
    const key = /^([A-Z0-9_]+)=/.exec(line)?.[1];
    if (key && missing.has(key)) {
      const value = missing.get(key) as string;
      missing.delete(key);
      return `${key}=${value}`;
    }
    return line;
  });
  for (const [key, value] of missing) updated.push(`${key}=${value}`);
  return `${updated.join("\n")}\n`;
}

/** Value of a key in a dotenv file's content (empty values count as missing). */
export function readEnvValue(content: string, key: string): string | undefined {
  const match = new RegExp(`^${key}=(.*)$`, "m").exec(content);
  const value = match?.[1]?.trim();
  return value ? value : undefined;
}
