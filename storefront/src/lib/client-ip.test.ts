import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { clientIp } from "./client-ip";

describe("clientIp", () => {
  it("prefers the address Cloudflare sets", () => {
    const headers = new Headers({
      "cf-connecting-ip": "203.0.113.7",
      "x-forwarded-for": "1.1.1.1, 203.0.113.7",
    });
    assert.equal(clientIp(headers), "203.0.113.7");
  });

  it("ignores forged leading X-Forwarded-For entries", () => {
    const headers = new Headers({ "x-forwarded-for": "6.6.6.6, 198.51.100.4" });
    assert.equal(clientIp(headers), "198.51.100.4");
  });

  it("falls back to a fixed key without proxy headers", () => {
    assert.equal(clientIp(new Headers()), "local");
  });
});
