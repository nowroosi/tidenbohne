/**
 * Runs the eval set against the real advisor (real LLM calls, costs a few
 * cents) and checks every answer with fixed rules against the database.
 * Usage: pnpm advisor:eval  (writes advisor/eval/results/latest.json)
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import type { AdvisorResponse } from "@tidenbohne/catalog";
import { CASES } from "../../eval/cases.js";
import { check, type ProductFacts } from "../../eval/check.js";
import { advise } from "../advisor.js";
import { loadConfig } from "../config.js";
import { createPool } from "../db/pool.js";
import { createEmbeddingProvider } from "../embeddings/index.js";
import { AnthropicAdvisorLlm } from "../llm/anthropic.js";
import { loadFacets, searchProducts } from "../retrieval/search.js";

/**
 * --recheck: re-applies the rules to the saved answers in latest.json without
 * calling the LLM (free), e.g. after correcting an overly strict rule.
 */
async function recheck() {
  const config = loadConfig();
  const pool = createPool(config.databaseUrl);
  const facts = await loadFacts(pool);
  const saved = JSON.parse(
    await readFile(new URL("../../eval/results/latest.json", import.meta.url), "utf8"),
  ) as { results: Array<{ id: string; response?: AdvisorResponse }> };
  let passed = 0;
  for (const testCase of CASES) {
    const response = saved.results.find((r) => r.id === testCase.id)?.response;
    const problems = response ? check(testCase, response, facts) : ["no saved answer"];
    if (problems.length === 0) passed++;
    console.log(`${problems.length === 0 ? "PASS" : "FAIL"}  ${testCase.id}`);
    for (const problem of problems) console.log(`        - ${problem}`);
  }
  console.log(`\n${passed}/${CASES.length} passed (recheck of saved answers, no LLM calls)`);
  await pool.end();
  if (passed < CASES.length) process.exitCode = 1;
}

async function loadFacts(pool: ReturnType<typeof createPool>) {
  const { rows } = await pool.query<ProductFacts>(
    "SELECT id, name, slug, kind, price::float AS price, available, decaf, roast_level, acidity, brewing, origin FROM products",
  );
  return new Map(rows.map((row) => [row.id, row]));
}

async function main() {
  const config = loadConfig();
  const pool = createPool(config.databaseUrl);
  const embeddings = createEmbeddingProvider(config);
  const llm = new AnthropicAdvisorLlm(config.llm.apiKey, config.llm.model);
  const facets = loadFacets(pool);
  const facts = new Map(
    (
      await pool.query<ProductFacts>(
        "SELECT id, name, slug, kind, price::float AS price, available, decaf, roast_level, acidity, brewing, origin FROM products",
      )
    ).rows.map((row) => [row.id, row]),
  );

  const results = [];
  for (const testCase of CASES) {
    const started = Date.now();
    let response: AdvisorResponse | undefined;
    let problems: string[];
    try {
      response = await advise(
        { message: testCase.question, history: testCase.history ?? [] },
        {
          llm,
          facets: () => facets,
          embedQuery: (text) => embeddings.embedQuery(text),
          search: (vector, filters, limit, onlyAvailable) =>
            searchProducts(pool, vector, filters, { limit, onlyAvailable }),
        },
      );
      problems = check(testCase, response, facts);
    } catch (error) {
      problems = [`error: ${error instanceof Error ? error.message : String(error)}`];
    }
    const ms = Date.now() - started;
    results.push({
      id: testCase.id,
      question: testCase.question,
      passed: problems.length === 0,
      problems,
      ms,
      response,
    });
    const recs =
      response?.recommendations.map((r) => r.product.name).join(", ") ||
      (response?.noMatch ? "(no match)" : "—");
    console.log(
      `${problems.length === 0 ? "PASS" : "FAIL"}  ${testCase.id.padEnd(26)} ${String(ms).padStart(5)} ms  ${recs}`,
    );
    for (const problem of problems) console.log(`        - ${problem}`);
  }

  const passed = results.filter((r) => r.passed).length;
  const avg = Math.round(results.reduce((sum, r) => sum + r.ms, 0) / results.length);
  console.log(
    `\n${passed}/${results.length} passed · average ${avg} ms per question · model ${config.llm.model}`,
  );
  await mkdir(new URL("../../eval/results/", import.meta.url), { recursive: true });
  await writeFile(
    new URL("../../eval/results/latest.json", import.meta.url),
    JSON.stringify(
      {
        model: config.llm.model,
        at: new Date().toISOString(),
        passed,
        total: results.length,
        results,
      },
      null,
      2,
    ),
  );
  await pool.end();
  if (passed < results.length) process.exitCode = 1;
}

await (process.argv.includes("--recheck") ? recheck() : main());
