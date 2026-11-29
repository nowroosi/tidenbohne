import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import type { Schemas } from "@shopware/api-client/store-api-types";
import { buildFilterGroups, parseFilterSelection, resolveSort, selectedOptionIds } from "./listing";

/** Real aggregations of the "Kaffee" category: unfiltered and filtered by Röstgrad "hell". */
const fixture = JSON.parse(
  readFileSync(join(__dirname, "__fixtures__", "aggregations.json"), "utf8"),
) as { definitions: Schemas["PropertyGroup"][]; reducedHell: Schemas["PropertyGroup"][] };

describe("parseFilterSelection", () => {
  it("reads known params, splits comma lists and ignores unknown params", () => {
    assert.deepEqual(
      parseFilterSelection({
        roestgrad: "hell,mittel",
        herkunft: ["kenia"],
        foo: "bar",
        saeure: "",
      }),
      { roestgrad: ["hell", "mittel"], herkunft: ["kenia"] },
    );
  });
});

describe("resolveSort", () => {
  it("falls back to the default for unknown values", () => {
    assert.equal(resolveSort("price-desc"), "price-desc");
    assert.equal(resolveSort("drop table"), "name-asc");
    assert.equal(resolveSort(undefined), "name-asc");
  });
});

describe("filters", () => {
  const selection = { roestgrad: ["hell"] };

  it("maps selected slugs to Shopware option IDs", () => {
    assert.equal(selectedOptionIds(fixture.definitions, selection).length, 1);
    assert.deepEqual(
      selectedOptionIds(fixture.definitions, { herkunft: ["aethiopien", "kenia"] }).length,
      2,
    );
  });

  it("orders groups and options as in the catalog, without the weight group", () => {
    const groups = buildFilterGroups(fixture.definitions, null, {});
    assert.deepEqual(
      groups.map((g) => g.name),
      ["Röstgrad", "Säure", "Zubereitung", "Herkunft", "Geschmack"],
    );
    assert.deepEqual(
      groups[0]?.options.map((o) => o.value),
      ["hell", "mittel", "dunkel"],
    );
    assert.ok(groups.every((g) => g.options.every((o) => o.available && !o.selected)));
  });

  it("keeps alternatives of an active group available and disables dead ends elsewhere", () => {
    const groups = buildFilterGroups(fixture.definitions, fixture.reducedHell, selection);
    const roast = groups.find((g) => g.key === "roastLevel")!;
    assert.deepEqual(
      roast.options.map((o) => [o.value, o.selected, o.available]),
      [
        ["hell", true, true],
        ["mittel", false, true],
        ["dunkel", false, true],
      ],
    );
    const origin = groups.find((g) => g.key === "origin")!;
    const available = origin.options.filter((o) => o.available).map((o) => o.value);
    assert.deepEqual(available, ["aethiopien", "kenia", "ruanda"]);
  });
});
