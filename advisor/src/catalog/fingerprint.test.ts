import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { fingerprintFrom } from "./fingerprint.js";

const response = (total: number, max: string | null, available: number) => ({
  total,
  aggregations: { lastChange: { max }, availableCount: { count: available } },
});

describe("fingerprintFrom", () => {
  it("changes with edits, deletions and availability", () => {
    const base = fingerprintFrom(response(115, "2026-11-30 14:22:17.000", 110));
    assert.equal(fingerprintFrom(response(115, "2026-11-30 14:22:17.000", 110)), base);
    assert.notEqual(fingerprintFrom(response(115, "2026-11-30 15:01:00.000", 110)), base);
    assert.notEqual(fingerprintFrom(response(114, "2026-11-30 14:22:17.000", 110)), base);
    assert.notEqual(fingerprintFrom(response(115, "2026-11-30 14:22:17.000", 109)), base);
  });

  it("tolerates missing aggregations", () => {
    assert.equal(fingerprintFrom({}), "0||0");
  });
});
