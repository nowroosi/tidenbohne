/**
 * Long-running job container in production: deletes demo orders and guest
 * customers older than 24 hours, once an hour (each run as its own process,
 * so a failure never stops the schedule).
 */
import { spawn } from "node:child_process";

const HOUR_MS = 60 * 60 * 1000;

function runCleanup(): Promise<void> {
  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      ["--import", "tsx", "src/cleanup-demo-orders.ts", "--apply"],
      { stdio: "inherit" },
    );
    child.on("exit", (code) => {
      if (code !== 0) console.error(`cleanup exited with code ${code}`);
      resolve();
    });
  });
}

console.log("scheduler: demo order cleanup every hour");
await runCleanup();
setInterval(() => void runCleanup(), HOUR_MS);
