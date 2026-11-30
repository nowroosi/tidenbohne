import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { REDACTED, redactPersonalData } from "./redact.js";

describe("redactPersonalData", () => {
  it("removes e-mail addresses", () => {
    assert.equal(
      redactPersonalData("Schreib mir an max.mustermann+kaffee@example.de, danke"),
      `Schreib mir an ${REDACTED.email}, danke`,
    );
  });

  it("removes IBANs with and without spaces", () => {
    assert.equal(redactPersonalData("DE89370400440532013000"), REDACTED.iban);
    assert.equal(
      redactPersonalData("Meine IBAN: DE89 3704 0044 0532 0130 00 bitte"),
      `Meine IBAN: ${REDACTED.iban} bitte`,
    );
  });

  it("removes German and international phone numbers", () => {
    for (const number of [
      "040 1234567",
      "+49 40 123 456 78",
      "0049 (40) 12345-678",
      "0170/1234567",
    ]) {
      assert.equal(redactPersonalData(`Ruf an: ${number}.`), `Ruf an: ${REDACTED.phone}.`, number);
    }
  });

  it("keeps prices, weights, grind sizes and product names", () => {
    for (const text of [
      "Espresso unter 15 € für die Siebträgermaschine",
      "Bitte 1000 g, Mahlgrad Stufe 12",
      "Etwas zwischen 8,50 und 12,90 Euro",
      "Kaffee aus Äthiopien, Röstung 2025, 250 g",
      "Ich trinke 3 bis 4 Tassen am Tag",
      "Lieferung an 20095 Hamburg",
    ]) {
      assert.equal(redactPersonalData(text), text, text);
    }
  });
});
