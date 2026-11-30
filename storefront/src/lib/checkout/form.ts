/**
 * Checkout form: reading, validation and mapping of Shopware validation
 * errors to fields. Pure functions, shared by the server action and tests.
 */

export const SALUTATIONS = [
  { key: "not_specified", label: "Keine Angabe" },
  { key: "mrs", label: "Frau" },
  { key: "mr", label: "Herr" },
] as const;

export type SalutationKey = (typeof SALUTATIONS)[number]["key"];

export interface CheckoutValues {
  email: string;
  salutation: SalutationKey;
  firstName: string;
  lastName: string;
  street: string;
  zipcode: string;
  city: string;
}

export type CheckoutField = keyof CheckoutValues;
export type FieldErrors = Partial<Record<CheckoutField, string>>;

export const EMPTY_VALUES: CheckoutValues = {
  email: "",
  salutation: "not_specified",
  firstName: "",
  lastName: "",
  street: "",
  zipcode: "",
  city: "",
};

/** Fictional address for the demo ("Beispieldaten einfügen"), example.com never receives mail. */
export const EXAMPLE_VALUES: CheckoutValues = {
  email: "erika.musterfrau@example.com",
  salutation: "not_specified",
  firstName: "Erika",
  lastName: "Musterfrau",
  street: "Große Elbstraße 12",
  zipcode: "22767",
  city: "Hamburg",
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ZIPCODE = /^\d{5}$/;

const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

export function readCheckoutForm(form: FormData): { values: CheckoutValues; errors: FieldErrors } {
  const salutation = text(form, "salutation");
  const values: CheckoutValues = {
    email: text(form, "email").toLowerCase(),
    salutation: SALUTATIONS.some((s) => s.key === salutation)
      ? (salutation as SalutationKey)
      : "not_specified",
    firstName: text(form, "firstName"),
    lastName: text(form, "lastName"),
    street: text(form, "street"),
    zipcode: text(form, "zipcode"),
    city: text(form, "city"),
  };

  const errors: FieldErrors = {};
  if (!EMAIL.test(values.email) || values.email.length > 254) {
    errors.email = "Bitte gib eine gültige E-Mail-Adresse ein, z. B. name@example.com.";
  }
  if (!values.firstName || values.firstName.length > 60)
    errors.firstName = "Bitte gib deinen Vornamen ein.";
  if (!values.lastName || values.lastName.length > 60)
    errors.lastName = "Bitte gib deinen Nachnamen ein.";
  if (values.street.length < 3 || values.street.length > 100 || !/\d/.test(values.street)) {
    errors.street = "Bitte gib Straße und Hausnummer ein.";
  }
  if (!ZIPCODE.test(values.zipcode)) errors.zipcode = "Die Postleitzahl hat fünf Ziffern.";
  if (values.city.length < 2 || values.city.length > 60) errors.city = "Bitte gib deinen Ort ein.";
  return { values, errors };
}

const POINTER_FIELDS: Record<string, CheckoutField> = {
  email: "email",
  firstName: "firstName",
  lastName: "lastName",
  street: "street",
  zipcode: "zipcode",
  city: "city",
  salutationId: "salutation",
};

/** Shopware validation errors carry a JSON pointer such as "/billingAddress/zipcode". */
export function fieldErrorsFromShopware(
  errors: Array<{ source?: { pointer?: string }; detail?: string }>,
): FieldErrors {
  const result: FieldErrors = {};
  for (const error of errors) {
    const segment = error.source?.pointer?.split("/").filter(Boolean).at(-1);
    const field = segment ? POINTER_FIELDS[segment] : undefined;
    if (field && !result[field]) result[field] = "Bitte prüf diese Angabe.";
  }
  return result;
}
