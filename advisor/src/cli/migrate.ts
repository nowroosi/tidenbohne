/** Applies pending database migrations. Usage: pnpm advisor:migrate */
import { loadConfig } from "../config.js";
import { migrate } from "../db/migrate.js";
import { createPool } from "../db/pool.js";

const pool = createPool(loadConfig().databaseUrl);
try {
  const ran = await migrate(pool);
  console.log(ran.length ? `${ran.length} migration(s) applied` : "database is up to date");
} finally {
  await pool.end();
}
