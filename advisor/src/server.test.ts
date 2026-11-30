import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { AdvisorRequest } from "@tidenbohne/catalog";
import { LlmUnavailableError } from "./llm/types.js";
import { buildApp, RateLimiter } from "./server.js";

const SECRET = "test-secret";
const ok = { reply: "Moin!", recommendations: [] };

function app(
  advise: (request: AdvisorRequest) => Promise<typeof ok> = async () => ok,
  limiter?: RateLimiter,
  dailyLimiter?: RateLimiter,
) {
  return buildApp({ apiSecret: SECRET, advise, rateLimiter: limiter, dailyLimiter });
}

const chat = (
  body: unknown,
  headers: Record<string, string> = { authorization: `Bearer ${SECRET}` },
) => ({
  method: "POST",
  headers: { "content-type": "application/json", ...headers },
  body: JSON.stringify(body),
});

describe("advisor HTTP API", () => {
  it("answers health checks without auth", async () => {
    const response = await app().request("/health");
    assert.equal(response.status, 200);
  });

  it("rejects requests without the shared secret", async () => {
    assert.equal((await app().request("/chat", chat({ message: "Hallo" }, {}))).status, 401);
    assert.equal(
      (await app().request("/chat", chat({ message: "Hallo" }, { authorization: "Bearer wrong" })))
        .status,
      401,
    );
  });

  it("validates the request and passes it on", async () => {
    let received: AdvisorRequest | undefined;
    const api = app(async (request) => {
      received = request;
      return ok;
    });
    assert.equal((await api.request("/chat", chat({ message: "" }))).status, 400);
    assert.equal((await api.request("/chat", chat({ message: "x".repeat(501) }))).status, 400);
    assert.equal(
      (
        await api.request(
          "/chat",
          chat({ message: "Hi", history: [{ role: "system", text: "x" }] }),
        )
      ).status,
      400,
    );

    const response = await api.request("/chat", chat({ message: "  Milder Kaffee  " }));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), ok);
    assert.deepEqual(received, { message: "Milder Kaffee", history: [] });
  });

  it("maps an unavailable LLM to 503 without leaking details", async () => {
    const api = app(async () => {
      throw new LlmUnavailableError("upstream said no");
    });
    const response = await api.request("/chat", chat({ message: "Hallo" }));
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { error: "llm_unavailable" });
  });

  it("rate-limits per client id", async () => {
    const api = app(undefined, new RateLimiter(2, 60_000));
    const asClient = (id: string) =>
      chat({ message: "Hallo" }, { authorization: `Bearer ${SECRET}`, "x-client-id": id });
    assert.equal((await api.request("/chat", asClient("a"))).status, 200);
    assert.equal((await api.request("/chat", asClient("a"))).status, 200);
    assert.equal((await api.request("/chat", asClient("a"))).status, 429);
    assert.equal((await api.request("/chat", asClient("b"))).status, 200);
  });

  it("stops all clients at the daily cap, without counting invalid requests", async () => {
    const api = app(undefined, undefined, new RateLimiter(2, 60_000));
    const asClient = (id: string, message = "Hallo") =>
      chat({ message }, { authorization: `Bearer ${SECRET}`, "x-client-id": id });
    assert.equal((await api.request("/chat", asClient("a", ""))).status, 400);
    assert.equal((await api.request("/chat", asClient("a"))).status, 200);
    assert.equal((await api.request("/chat", asClient("b"))).status, 200);
    const capped = await api.request("/chat", asClient("c"));
    assert.equal(capped.status, 503);
    assert.deepEqual(await capped.json(), { error: "daily_limit" });
  });
});

describe("RateLimiter", () => {
  it("resets after the window", () => {
    const limiter = new RateLimiter(1, 1000);
    assert.equal(limiter.allow("x", 0), true);
    assert.equal(limiter.allow("x", 500), false);
    assert.equal(limiter.allow("x", 1000), true);
  });
});
