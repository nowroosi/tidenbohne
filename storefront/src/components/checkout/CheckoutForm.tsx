"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { SelectField } from "@/components/ui/SelectField";
import { TextField } from "@/components/ui/TextField";
import { formatPrice } from "@tidenbohne/catalog";
import { placeOrder, type CheckoutState } from "@/lib/checkout/actions";
import {
  EMPTY_VALUES,
  EXAMPLE_VALUES,
  SALUTATIONS,
  type CheckoutValues,
} from "@/lib/checkout/form";

interface CheckoutFormProps {
  countryName: string;
  shipping: { name: string; deliveryTime?: string };
  payment: { name: string };
  /** Server-loaded totals; the live cart takes over once it is loaded. */
  initialTotal: number;
  initialShipping: number;
}

const linkClass = "underline underline-offset-[3px] hover:text-ink focus-visible:focus-ring";

/**
 * Guest checkout form (layout: proposal from existing components, see
 * docs/design-system.md). Works without JavaScript as a plain form post;
 * with JavaScript it keeps the input and focuses the first invalid field.
 */
export function CheckoutForm({
  countryName,
  shipping,
  payment,
  initialTotal,
  initialShipping,
}: CheckoutFormProps) {
  const { cart, loaded } = useCart();
  const total = loaded ? cart.total : initialTotal;
  const shippingCost = loaded ? cart.shipping : initialShipping;
  const [state, action, pending] = useActionState<CheckoutState, FormData>(placeOrder, {});
  const form = useRef<HTMLFormElement>(null);
  const values = state.values ?? EMPTY_VALUES;
  const errors = state.errors ?? {};

  useEffect(() => {
    if (!state.message) return;
    const invalid = form.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    (invalid ?? form.current?.querySelector<HTMLElement>("[data-checkout-message]"))?.focus();
  }, [state]);

  const fillExample = () => {
    const elements = form.current?.elements;
    if (!elements) return;
    for (const [name, value] of Object.entries(EXAMPLE_VALUES) as Array<
      [keyof CheckoutValues, string]
    >) {
      const field = elements.namedItem(name);
      if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement)
        field.value = value;
    }
  };

  return (
    <form ref={form} action={action} noValidate className="grid gap-10">
      <div className="grid gap-3 rounded-lg bg-warning-soft p-5 text-body text-ink">
        <p>
          <strong className="text-warning">Demo-Shop:</strong> Es wird nichts berechnet und nichts
          verschickt. Bitte gib keine echten Daten ein. Bestellungen werden nach 24 Stunden
          gelöscht.
        </p>
        <div>
          <Button type="button" variant="secondary" size="sm" onClick={fillExample}>
            Beispieldaten einfügen
          </Button>
        </div>
      </div>

      {state.message && (
        <p
          role="alert"
          tabIndex={-1}
          data-checkout-message
          className="flex items-start gap-2 rounded-lg bg-danger-soft p-4 text-body text-danger focus:outline-none"
        >
          <Icon name="alert-circle" size={20} className="mt-0.5 flex-none" />
          {state.message}
        </p>
      )}

      <Section title="Kontakt">
        <TextField
          name="email"
          type="email"
          label="E-Mail-Adresse"
          autoComplete="email"
          required
          defaultValue={values.email}
          error={errors.email}
          hint="Für die Bestellbestätigung. In der Demo wird keine E-Mail verschickt."
          className="sm:col-span-2"
        />
      </Section>

      <Section title="Lieferadresse">
        <SelectField
          name="salutation"
          label="Anrede"
          defaultValue={values.salutation}
          options={SALUTATIONS.map((s) => ({ value: s.key, label: s.label }))}
          className="sm:col-span-2 sm:max-w-[50%] sm:pr-2"
        />
        <TextField
          name="firstName"
          label="Vorname"
          autoComplete="given-name"
          required
          defaultValue={values.firstName}
          error={errors.firstName}
        />
        <TextField
          name="lastName"
          label="Nachname"
          autoComplete="family-name"
          required
          defaultValue={values.lastName}
          error={errors.lastName}
        />
        <TextField
          name="street"
          label="Straße und Hausnummer"
          autoComplete="street-address"
          required
          defaultValue={values.street}
          error={errors.street}
          className="sm:col-span-2"
        />
        <TextField
          name="zipcode"
          label="PLZ"
          autoComplete="postal-code"
          inputMode="numeric"
          maxLength={5}
          required
          defaultValue={values.zipcode}
          error={errors.zipcode}
        />
        <TextField
          name="city"
          label="Ort"
          autoComplete="address-level2"
          required
          defaultValue={values.city}
          error={errors.city}
        />
        <p className="text-body-sm text-ink-muted sm:col-span-2">
          Land: {countryName}. Wir liefern nur innerhalb von {countryName}.
        </p>
      </Section>

      <Section title="Versand und Zahlung">
        <MethodRow
          icon="truck"
          title={shipping.name}
          detail={shipping.deliveryTime}
          price={shippingCost > 0 ? formatPrice(shippingCost) : "kostenlos"}
        />
        <MethodRow
          icon="check-circle"
          title={payment.name}
          detail="Du überweist den Betrag nach der Bestellung, wir rösten und verschicken nach Zahlungseingang."
        />
      </Section>

      <div className="grid gap-4">
        <p className="text-body-sm text-ink-muted">
          Mit deiner Bestellung akzeptierst du unsere{" "}
          <Link href="/agb" className={linkClass}>
            AGB
          </Link>
          . Bitte beachte die{" "}
          <Link href="/widerruf" className={linkClass}>
            Widerrufsbelehrung
          </Link>{" "}
          und die{" "}
          <Link href="/datenschutz" className={linkClass}>
            Datenschutzerklärung
          </Link>
          .
        </p>
        {/* Total right before the order button (§ 312j BGB, "Button-Lösung"). */}
        <p className="tabular flex items-baseline justify-between border-t border-border pt-4 text-price">
          <span>Gesamt</span>
          <span>
            {formatPrice(total)}{" "}
            <span className="text-caption font-normal text-ink-muted">inkl. MwSt.</span>
          </span>
        </p>
        <Button type="submit" size="lg" fullWidth loading={pending}>
          Zahlungspflichtig bestellen
        </Button>
      </div>
    </form>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="m-0 grid min-w-0 gap-4 border-0 p-0 sm:grid-cols-2">
      <legend className="mb-4 p-0 font-serif text-h3">{title}</legend>
      {children}
    </fieldset>
  );
}

function MethodRow({
  icon,
  title,
  detail,
  price,
}: {
  icon: "truck" | "check-circle";
  title: string;
  detail?: string;
  price?: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-border bg-surface-raised p-4 sm:col-span-2">
      <Icon name={icon} size={22} className="mt-0.5 flex-none text-primary" />
      <div className="grid flex-1 gap-0.5">
        <span className="text-label font-bold">{title}</span>
        {detail && <span className="text-body-sm text-ink-muted">{detail}</span>}
      </div>
      {price && <span className="tabular text-label font-bold">{price}</span>}
    </div>
  );
}
