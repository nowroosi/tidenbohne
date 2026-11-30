import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { GUEST_FILTER, olderThan, parseMaxAgeHours } from "../../src/cleanup.js";

describe("parseMaxAgeHours", () => {
  it("defaults to 24 hours and reads --older-than-hours", () => {
    assert.equal(parseMaxAgeHours([]), 24);
    assert.equal(parseMaxAgeHours(["--apply", "--older-than-hours=0"]), 0);
    assert.throws(() => parseMaxAgeHours(["--older-than-hours=-1"]));
    assert.throws(() => parseMaxAgeHours(["--older-than-hours=abc"]));
  });
});

describe("olderThan", () => {
  it("filters by creation time before the cutoff, plus extra filters", () => {
    const criteria = olderThan(new Date("2026-11-30T12:00:00Z"), 24, [GUEST_FILTER]);
    assert.deepEqual(criteria.filter, [
      { type: "range", field: "createdAt", parameters: { lt: "2026-11-29T12:00:00.000Z" } },
      { type: "equals", field: "guest", value: true },
    ]);
  });
});
