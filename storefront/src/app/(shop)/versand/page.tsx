import type { Metadata } from "next";
import { StaticPage } from "@/components/content/StaticPage";

export const metadata: Metadata = {
  title: "Versand & Zahlung",
  alternates: { canonical: "/versand" },
};

export default function Page() {
  return (
    <StaticPage eyebrow="Service" title="Versand & Zahlung">
      <p>
        Wir rösten jeden Dienstag und verschicken innerhalb von 48 Stunden. Ab 39 € Bestellwert ist
        der Versand innerhalb Deutschlands kostenlos.
      </p>
      <p>
        Du zahlst per Vorkasse: Nach der Bestellung überweist du den Betrag, wir rösten und
        verschicken nach Zahlungseingang.
      </p>
      <p>
        In diesem Demo-Shop kannst du den Bestellablauf ausprobieren, es wird aber nichts berechnet
        und nichts verschickt.
      </p>
    </StaticPage>
  );
}
