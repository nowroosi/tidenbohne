import type { AdvisorResponse } from "@tidenbohne/catalog";
import type { EvalCase } from "./cases.js";

/** Product facts from the advisor database, used to verify recommendations. */
export interface ProductFacts {
  name?: string;
  id: string;
  slug: string;
  kind: string;
  price: number;
  available: boolean;
  decaf: boolean;
  roast_level: string | null;
  acidity: string | null;
  brewing: string[];
  origin: string[];
}

const EMOJI = /\p{Extended_Pictographic}/u;
/** Prompt internals that must never reach customers. */
const INTERNAL = /\b[PAX]\d+\b|produktliste|schlüssel/i;
/** Formal address ("Sie", "Ihnen") instead of the brand's "du". */
const FORMAL = /(?<![.!?]\s)\bSie\b|\b(?:Ihnen|Ihr|Ihre|Ihren|Ihrem|Ihrer)\b/;

/** Returns the list of violated rules (empty = passed). */
export function check(
  testCase: EvalCase,
  response: AdvisorResponse,
  facts: Map<string, ProductFacts>,
): string[] {
  const problems: string[] = [];
  const { expect } = testCase;
  const recs = response.recommendations;

  if (!response.reply.trim()) problems.push("empty reply");
  if (EMOJI.test(response.reply)) problems.push("emoji in reply");
  const texts = `${response.reply} ${response.why ?? ""}`;
  if (INTERNAL.test(texts))
    problems.push(`internal wording in reply: "${INTERNAL.exec(texts)?.[0]}"`);
  if (FORMAL.test(texts)) problems.push(`formal address in reply: "${FORMAL.exec(texts)?.[0]}"`);
  const phrases = expect.replyIncludesAny;
  if (phrases && !phrases.some((p) => response.reply.toLowerCase().includes(p.toLowerCase()))) {
    problems.push(`reply should mention one of: ${phrases.join(", ")}`);
  }
  if (recs.length > 3) problems.push(`${recs.length} recommendations (max 3)`);
  if (expect.noMatch === true && (recs.length > 0 || !response.noMatch))
    problems.push("expected an honest no-match");
  if (expect.noMatch === false && recs.length === 0)
    problems.push("expected at least one recommendation");

  // Products named as recommendations need a card; names from the conversation
  // so far (comparisons) and excluded (sold-out) products are fine.
  if (recs.length > 0) {
    const recommended = new Set(recs.map((r) => r.product.id));
    const earlier = (testCase.history ?? []).map((t) => t.text).join(" ");
    for (const fact of facts.values()) {
      if (!fact.name || recommended.has(fact.id) || earlier.includes(fact.name)) continue;
      if (expect.excludeSlugs?.includes(fact.slug)) continue;
      if (response.reply.includes(fact.name))
        problems.push(`${fact.name}: named in reply without a card`);
    }
  }

  for (const { product } of recs) {
    const fact = facts.get(product.id);
    const name = product.name;
    if (!fact) {
      problems.push(`${name}: not in the catalog`);
      continue;
    }
    if (!fact.available) problems.push(`${name}: sold out`);
    if (expect.maxPrice !== undefined && fact.price > expect.maxPrice)
      problems.push(`${name}: ${fact.price} € > ${expect.maxPrice} €`);
    if (expect.kind && fact.kind !== expect.kind)
      problems.push(`${name}: kind ${fact.kind}, expected ${expect.kind}`);
    if (expect.decaf !== undefined && fact.decaf !== expect.decaf)
      problems.push(`${name}: decaf=${fact.decaf}`);
    if (expect.brewing && !expect.brewing.some((b) => fact.brewing.includes(b)))
      problems.push(`${name}: not for ${expect.brewing.join("/")}`);
    if (expect.roastLevel && !expect.roastLevel.includes(fact.roast_level ?? ""))
      problems.push(`${name}: roast ${fact.roast_level}`);
    if (expect.acidity && !expect.acidity.includes(fact.acidity ?? ""))
      problems.push(`${name}: acidity ${fact.acidity}`);
    if (expect.origin && !expect.origin.some((o) => fact.origin.includes(o)))
      problems.push(`${name}: origin ${fact.origin.join("/")}`);
    if (expect.excludeSlugs?.includes(fact.slug)) problems.push(`${name}: must not be recommended`);
  }
  return problems;
}
