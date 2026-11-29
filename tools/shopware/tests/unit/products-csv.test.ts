import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";
import { CSV_COLUMNS, CsvValidationError, parseProductsCsv } from "../../src/products-csv.js";

const header = CSV_COLUMNS.join(";");
const csv = (...lines: string[]) => [header, ...lines].join("\n");

describe("parseProductsCsv", () => {
  it("parses the shipped catalog (40 products)", async () => {
    const content = await readFile(new URL("../../data/products.csv", import.meta.url), "utf8");
    const rows = parseProductsCsv(content);

    assert.equal(rows.length, 40);
    assert.equal(rows.filter((row) => row.type === "coffee").length, 25);
    assert.ok(
      rows.some((row) => row.stock === 0),
      "catalog contains out-of-stock products",
    );
  });

  it("maps a coffee row with weight prices and multi-value properties", () => {
    const [row] = parseProductsCsv(
      csv(
        "TB-T-1;coffee;Test;Espresso|Entkoffeiniert;dunkel;niedrig;Siebträger|Vollautomat;Blend;Nuss;9,90;18.50;34.90;;5;Text;koffeinfrei|Decaf;Neu",
      ),
    );

    assert.deepEqual(row?.categoryKeys, ["espresso", "decaf"]);
    assert.deepEqual(row?.properties.brewing, ["Siebträger", "Vollautomat"]);
    assert.deepEqual(row?.prices.byWeight, { "250": 9.9, "500": 18.5, "1000": 34.9 });
    assert.deepEqual(row?.searchKeywords, ["koffeinfrei", "Decaf"]);
    assert.deepEqual(row?.badges, ["Neu"]);
    assert.equal(row?.slug, "test");
  });

  it("parses quoted fields containing the delimiter", () => {
    const [row] = parseProductsCsv(
      csv('TB-T-1;accessory;Test;Mühlen;;;;;;;;;10;1;"Mit Semikolon; und ""Zitat""";;'),
    );
    assert.equal(row?.description, 'Mit Semikolon; und "Zitat"');
  });

  it("collects all problems with line numbers", () => {
    assert.throws(
      () =>
        parseProductsCsv(
          csv(
            "TB-T-1;coffee;Test;Espresso;extra-dunkel;niedrig;;Mars;;9.90;;34.90;;5;Text;;",
            "TB-T-1;gift;Test;Unbekannt;;;;;;;;;;-1;Text;;Sale",
          ),
        ),
      (error: unknown) => {
        assert.ok(error instanceof CsvValidationError);
        const text = error.problems.join("\n");
        assert.match(text, /line 2 .*unknown Röstgrad "extra-dunkel"/);
        assert.match(text, /line 2 .*unknown Herkunft "Mars"/);
        assert.match(text, /line 2 .*price500 is required/);
        assert.match(text, /line 3 .*duplicate productNumber/);
        assert.match(text, /line 3 .*unknown type "gift"/);
        assert.match(text, /line 3 .*unknown category "Unbekannt"/);
        assert.match(text, /line 3 .*stock must be a non-negative integer/);
        assert.match(text, /line 3 .*unknown badge "Sale"/);
        assert.match(text, /line 3 .*duplicate URL slug "test"/);
        return true;
      },
    );
  });

  it("derives URL slugs with transliterated umlauts", async () => {
    const content = await readFile(new URL("../../data/products.csv", import.meta.url), "utf8");
    const slugs = parseProductsCsv(content).map((p) => p.slug);
    assert.ok(slugs.includes("aethiopien-yirgacheffe"));
    assert.ok(slugs.includes("filterpapier-groesse-2-100-stueck"));
    assert.ok(slugs.every((slug) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)));
  });

  it("rejects a file with missing columns", () => {
    assert.throws(() => parseProductsCsv("productNumber;name\nA;B"), /missing columns/);
  });
});
