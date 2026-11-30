import "server-only";
import { createStoreClient } from "../shopware/client";

export interface CheckoutOptions {
  salutationIds: Record<string, string>;
  countryId: string;
  countryName: string;
  shipping: { id: string; name: string; deliveryTime?: string };
  payment: { id: string; name: string };
}

/**
 * Ids the guest checkout needs: salutations, the delivery country and the
 * shipping and payment method. The demo ships to Germany only and offers
 * prepayment (Vorkasse); both are configured in Shopware.
 *
 * Deliberately not cached: unlike products and categories (stable ids from
 * the seed), every Shopware installation generates its own ids for these.
 * A cached value would be computed against the build-time Shopware and baked
 * into the image (found in the production trial run: "Country not found").
 */
export async function getCheckoutOptions(): Promise<CheckoutOptions> {
  const client = createStoreClient();
  const [salutations, countries, shipping, payment] = await Promise.all([
    client.invoke("readSalutation post /salutation", { body: {} }),
    client.invoke("readCountry post /country", { body: {} }),
    client.invoke("readShippingMethod post /shipping-method", {
      query: { onlyAvailable: true },
      body: { associations: { deliveryTime: {} } },
    }),
    client.invoke("readPaymentMethod post /payment-method", {
      body: { onlyAvailable: true },
    }),
  ]);

  const country = (countries.data.elements ?? []).find((c) => c.iso === "DE");
  const standard = shipping.data.elements[0];
  const prepayment =
    (payment.data.elements ?? []).find((m) => m.technicalName === "payment_prepayment") ??
    payment.data.elements?.[0];
  if (!country || !standard || !prepayment) {
    throw new Error("Shopware checkout is not configured (country DE, shipping, payment).");
  }
  return {
    salutationIds: Object.fromEntries(
      (salutations.data.elements ?? []).map((s) => [s.salutationKey, s.id]),
    ),
    countryId: country.id,
    countryName: country.translated?.name ?? country.name ?? "Deutschland",
    shipping: {
      id: standard.id,
      name: standard.translated?.name ?? standard.name,
      deliveryTime: standard.deliveryTime?.translated?.name ?? standard.deliveryTime?.name,
    },
    payment: {
      id: prepayment.id,
      name: prepayment.translated?.name ?? prepayment.name,
    },
  };
}
