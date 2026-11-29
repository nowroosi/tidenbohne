import { createServer, type Server } from "node:http";

/**
 * Minimal HTTP server. An HTTP framework will be chosen in phase 3 once the
 * real endpoints (sync, chat) are designed; until then node:http is enough.
 */
export function buildServer(): Server {
  return createServer((req, res) => {
    if (req.method === "GET" && req.url === "/health") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ status: "ok" }));
      return;
    }

    res.writeHead(404, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: "not_found" }));
  });
}
