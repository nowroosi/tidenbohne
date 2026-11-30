import { timingSafeEqual } from "node:crypto";
import { Hono } from "hono";
import { z } from "zod";
import { ADVISOR_LIMITS, type AdvisorRequest, type AdvisorResponse } from "@tidenbohne/catalog";
import { LlmUnavailableError } from "./llm/types.js";

const requestSchema = z.object({
  message: z.string().trim().min(1).max(ADVISOR_LIMITS.messageMaxLength),
  history: z
    .array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(2000) }))
    .max(20)
    .default([]),
});

/** Fixed-window limit per client (the storefront forwards a client identifier). */
export class RateLimiter {
  private readonly hits = new Map<string, { count: number; resetAt: number }>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
  ) {}

  allow(key: string, now = Date.now()): boolean {
    const entry = this.hits.get(key);
    if (!entry || entry.resetAt <= now) {
      this.hits.set(key, { count: 1, resetAt: now + this.windowMs });
      if (this.hits.size > 10_000) this.sweep(now);
      return true;
    }
    entry.count += 1;
    return entry.count <= this.limit;
  }

  private sweep(now: number) {
    for (const [key, entry] of this.hits) if (entry.resetAt <= now) this.hits.delete(key);
  }
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export interface ServerDeps {
  apiSecret: string;
  advise: (request: AdvisorRequest) => Promise<AdvisorResponse>;
  rateLimiter?: RateLimiter;
  /** Cap for all clients together (cost protection against many addresses). */
  dailyLimiter?: RateLimiter;
  log?: (event: Record<string, unknown>) => void;
}

/**
 * HTTP API of the advisor. Not meant to be public: the storefront calls it
 * server-side with a shared secret and forwards an anonymous client id for
 * rate limiting.
 */
export function buildApp(deps: ServerDeps): Hono {
  const app = new Hono();
  const limiter = deps.rateLimiter ?? new RateLimiter(20, 10 * 60 * 1000);
  const daily = deps.dailyLimiter ?? new RateLimiter(500, 24 * 60 * 60 * 1000);

  app.get("/health", (c) => c.json({ status: "ok" }));

  app.post("/chat", async (c) => {
    const auth = c.req.header("authorization") ?? "";
    if (!safeEqual(auth, `Bearer ${deps.apiSecret}`)) return c.json({ error: "unauthorized" }, 401);

    const client = c.req.header("x-client-id")?.slice(0, 128) || "anonymous";
    if (!limiter.allow(client)) return c.json({ error: "rate_limited" }, 429);

    const parsed = requestSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: "invalid_request" }, 400);

    if (!daily.allow("all")) {
      deps.log?.({ event: "daily_limit_reached" });
      return c.json({ error: "daily_limit" }, 503);
    }

    try {
      return c.json(await deps.advise(parsed.data));
    } catch (error) {
      deps.log?.({
        event: "advice_failed",
        error: error instanceof Error ? error.message : String(error),
      });
      if (error instanceof LlmUnavailableError) return c.json({ error: "llm_unavailable" }, 503);
      return c.json({ error: "internal_error" }, 500);
    }
  });

  app.notFound((c) => c.json({ error: "not_found" }, 404));
  return app;
}
