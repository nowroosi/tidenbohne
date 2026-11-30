import type { Metadata } from "next";
import { PlaceholderNotice, StaticPage } from "@/components/content/StaticPage";

export const metadata: Metadata = {
  title: "Datenschutz",
  alternates: { canonical: "/datenschutz" },
};

export default function Page() {
  return (
    <StaticPage eyebrow="Rechtliches" title="Datenschutz">
      <PlaceholderNotice />
      <p>
        Dieser Demo-Shop speichert keine personenbezogenen Daten dauerhaft. Für den Warenkorb wird
        ein technisch notwendiges Cookie gesetzt, das die Sitzung beim Shop-System zuordnet.
      </p>
    </StaticPage>
  );
}
