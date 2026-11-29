"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";

/**
 * Newsletter sign-up, UI only in this demo (see backlog): nothing is stored or
 * sent, and the form says so instead of pretending.
 */
export function NewsletterForm({ variant = "footer" }: { variant?: "footer" | "band" }) {
  const band = variant === "band";
  const [sent, setSent] = useState(false);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setSent(true);
      }}
      className={band ? "flex w-full flex-wrap gap-2" : "flex max-w-[400px] flex-wrap gap-2"}
    >
      <input
        type="email"
        required
        aria-label="E-Mail-Adresse"
        placeholder="deine@email.de"
        className={
          (band
            ? "h-(--control-lg) border-border-strong px-5 "
            : "h-(--control-md) border-transparent px-4 ") +
          "min-w-0 flex-1 rounded-full border bg-surface-raised text-body text-ink placeholder:text-ink-muted focus-visible:border-focus focus-visible:outline-none"
        }
      />
      <Button type="submit" variant={band ? "primary" : "light"} size={band ? "lg" : "md"}>
        Anmelden
      </Button>
      <p role="status" className="basis-full text-body-sm opacity-90">
        {sent ? "Danke! In dieser Demo wird keine E-Mail-Adresse gespeichert." : ""}
      </p>
    </form>
  );
}
