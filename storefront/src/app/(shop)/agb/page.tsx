import type { Metadata } from "next";
import { DemoNotice, StaticPage } from "@/components/content/StaticPage";

export const metadata: Metadata = {
  title: "Allgemeine Geschäftsbedingungen",
  alternates: { canonical: "/agb" },
};

export default function Page() {
  return (
    <StaticPage eyebrow="Rechtliches" title="Allgemeine Geschäftsbedingungen">
      <DemoNotice />
      <p>
        Weil Tidenbohne ein Demo-Shop ist, kommt mit einer Bestellung kein Kaufvertrag zustande. Es
        wird nichts berechnet und nichts geliefert. Bestellungen dienen nur dazu, den Ablauf im
        Shop-System zu zeigen, und werden nach 24 Stunden gelöscht.
      </p>
      <p>
        Ein echter Shop bräuchte an dieser Stelle AGB zu Vertragsschluss, Preisen, Lieferung,
        Zahlung, Eigentumsvorbehalt und Gewährleistung.
      </p>
    </StaticPage>
  );
}
