import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { ADVISOR_LIMITS, type AdvisorRequest, type AdvisorResponse } from "@tidenbohne/catalog";

export interface AdvisorError {
  error: string;
}

const MESSAGES = {
  invalid: "Deine Frage konnte ich nicht lesen. Formulier sie bitte kurz neu.",
  rateLimited:
    "Du hast gerade sehr viele Fragen gestellt. Gönn mir eine kurze Pause und versuch es gleich noch einmal.",
  unavailable: "Ich bin gerade nicht erreichbar. Versuch es bitte gleich noch einmal.",
};

/**
 * Proxy to the advisor service. The browser never talks to the advisor
 * directly: the shared secret stays on the server, and instead of the IP an
 * anonymous, salted hash is forwarded for rate limiting.
 */
export async function POST(request: NextRequest) {
  const advisorUrl = process.env.ADVISOR_URL;
  const secret = process.env.ADVISOR_API_SECRET;
  if (!advisorUrl || !secret) {
    return NextResponse.json<AdvisorError>({ error: MESSAGES.unavailable }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as Partial<AdvisorRequest> | null;
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!message || message.length > ADVISOR_LIMITS.messageMaxLength) {
    return NextResponse.json<AdvisorError>({ error: MESSAGES.invalid }, { status: 400 });
  }
  const history = Array.isArray(body?.history)
    ? body.history
        .filter(
          (turn) =>
            (turn?.role === "user" || turn?.role === "assistant") && typeof turn.text === "string",
        )
        .slice(-ADVISOR_LIMITS.historyMaxTurns)
    : [];

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const clientId = createHash("sha256").update(`${secret}:${ip}`).digest("hex").slice(0, 32);

  try {
    const response = await fetch(`${advisorUrl.replace(/\/+$/, "")}/chat`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${secret}`,
        "x-client-id": clientId,
      },
      body: JSON.stringify({ message, history } satisfies AdvisorRequest),
      signal: AbortSignal.timeout(45_000),
      cache: "no-store",
    });
    if (response.status === 429) {
      return NextResponse.json<AdvisorError>({ error: MESSAGES.rateLimited }, { status: 429 });
    }
    if (!response.ok) {
      return NextResponse.json<AdvisorError>({ error: MESSAGES.unavailable }, { status: 502 });
    }
    return NextResponse.json<AdvisorResponse>((await response.json()) as AdvisorResponse);
  } catch {
    return NextResponse.json<AdvisorError>({ error: MESSAGES.unavailable }, { status: 502 });
  }
}
