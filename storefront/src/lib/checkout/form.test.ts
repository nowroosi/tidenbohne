import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { EXAMPLE_VALUES, fieldErrorsFromShopware, readCheckoutForm } from "./form";

const formData = (values: Record<string, string>) => {
  const form = new FormData();
  for (const [key, value] of Object.entries(values)) form.set(key, value);
  return form;
};

describe("readCheckoutForm", () => {
  it("accepts the example address and normalizes input", () => {
    const { values, errors } = readCheckoutForm(
      formData({ ...EXAMPLE_VALUES, email: "  Erika.Musterfrau@Example.com ", city: " Hamburg " }),
    );
    assert.deepEqual(errors, {});
    assert.equal(values.email, "erika.musterfrau@example.com");
    assert.equal(values.city, "Hamburg");
  });

  it("reports every invalid field", () => {
    const { errors } = readCheckoutForm(
      formData({
        email: "kein-at",
        firstName: "",
        lastName: "",
        street: "Elbchaussee",
        zipcode: "2276",
        city: "",
      }),
    );
    assert.deepEqual(Object.keys(errors).sort(), [
      "city",
      "email",
      "firstName",
      "lastName",
      "street",
      "zipcode",
    ]);
  });

  it("falls back to 'not specified' for unknown salutations", () => {
    const { values } = readCheckoutForm(formData({ ...EXAMPLE_VALUES, salutation: "dr" }));
    assert.equal(values.salutation, "not_specified");
  });
});

describe("fieldErrorsFromShopware", () => {
  it("maps JSON pointers to form fields and ignores unknown ones", () => {
    assert.deepEqual(
      fieldErrorsFromShopware([
        { source: { pointer: "/billingAddress/zipcode" } },
        { source: { pointer: "/email" } },
        { source: { pointer: "/storefrontUrl" } },
        {},
      ]),
      { zipcode: "Bitte prüf diese Angabe.", email: "Bitte prüf diese Angabe." },
    );
  });
});
