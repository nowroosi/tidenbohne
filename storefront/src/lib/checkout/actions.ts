"use server";

import { ApiClientError } from "@shopware/api-client";
import { redirect } from "next/navigation";
import { createStoreClient } from "../shopware/client";
import { clearContextToken, readContextToken } from "../cart/session";
import {
  fieldErrorsFromShopware,
  readCheckoutForm,
  type CheckoutValues,
  type FieldErrors,
} from "./form";
import { writeLastOrder } from "./last-order";
import { getCheckoutOptions } from "./options";

export interface CheckoutState {
  values?: CheckoutValues;
  errors?: FieldErrors;
  /** Shown above the form (role="alert"). */
  message?: string;
}

const MESSAGES = {
  fields: "Bitte prüf die markierten Angaben.",
  emptyCart: "Dein Warenkorb ist leer. Leg zuerst etwas hinein.",
  cartProblem:
    "Im Warenkorb hat sich etwas geändert (z. B. ein Artikel ist ausverkauft). Bitte prüf ihn noch einmal.",
  failed: "Die Bestellung hat leider nicht geklappt. Versuch es bitte noch einmal.",
};

/**
 * Guest checkout with the Store API, all on the visitor's context token:
 * register a guest customer (billing = shipping address), set shipping and
 * payment, place the order, start the payment (prepayment: nothing to
 * redirect to). The session ends afterwards, so the next cart starts empty.
 */
export async function placeOrder(_previous: CheckoutState, form: FormData): Promise<CheckoutState> {
  const { values, errors } = readCheckoutForm(form);
  if (Object.keys(errors).length > 0) return { values, errors, message: MESSAGES.fields };

  const token = await readContextToken();
  if (!token) return { values, message: MESSAGES.emptyCart };

  try {
    const options = await getCheckoutOptions();
    const client = createStoreClient(token);

    const { data: cart } = await client.invoke("readCart get /checkout/cart");
    if (!cart.lineItems?.length) return { values, message: MESSAGES.emptyCart };
    if (cart.errors && Object.values(cart.errors).some((e) => e.level >= 20)) {
      return { values, message: MESSAGES.cartProblem };
    }

    // The generated body type requires the full address entity; a guest needs only these fields.
    const registration = {
      guest: true,
      email: values.email,
      salutationId: options.salutationIds[values.salutation],
      firstName: values.firstName,
      lastName: values.lastName,
      acceptedDataProtection: true,
      storefrontUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3100",
      billingAddress: {
        street: values.street,
        zipcode: values.zipcode,
        city: values.city,
        countryId: options.countryId,
      },
    };
    await client.invoke("register post /account/register", { body: registration as never });
    await client.invoke("updateContext patch /context", {
      body: { shippingMethodId: options.shipping.id, paymentMethodId: options.payment.id },
    });
    const { data: order } = await client.invoke("createOrder post /checkout/order", { body: {} });
    await client.invoke("handlePaymentMethod post /handle-payment", {
      body: { orderId: order.id },
    });

    await clearContextToken();
    await writeLastOrder({
      number: order.orderNumber ?? "",
      total: order.amountTotal ?? order.price?.totalPrice ?? 0,
      email: values.email,
      paymentName: options.payment.name,
    });
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 400) {
      const fieldErrors = fieldErrorsFromShopware(error.details?.errors ?? []);
      if (Object.keys(fieldErrors).length > 0) {
        return { values, errors: fieldErrors, message: MESSAGES.fields };
      }
    }
    return { values, message: MESSAGES.failed };
  }
  redirect("/kasse/bestaetigung");
}
