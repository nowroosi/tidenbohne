import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readEnvValue, upsertEnv } from "../../src/env-file.js";

describe("upsertEnv", () => {
  it("replaces existing keys in place and appends missing ones", () => {
    const before = "# Shopware\nSHOPWARE_URL=http://x\nSHOPWARE_ACCESS_KEY=\nOTHER=1\n";
    assert.equal(
      upsertEnv(before, { SHOPWARE_ACCESS_KEY: "SWSCABC", SHOPWARE_ADMIN_CLIENT_ID: "SWIA1" }),
      "# Shopware\nSHOPWARE_URL=http://x\nSHOPWARE_ACCESS_KEY=SWSCABC\nOTHER=1\nSHOPWARE_ADMIN_CLIENT_ID=SWIA1\n",
    );
  });

  it("works on an empty file", () => {
    assert.equal(upsertEnv("", { A: "1" }), "A=1\n");
  });
});

describe("readEnvValue", () => {
  it("treats empty assignments as missing", () => {
    assert.equal(readEnvValue("A=\nB=2\n", "A"), undefined);
    assert.equal(readEnvValue("A=\nB=2\n", "B"), "2");
  });
});
