import type { Metadata } from "next";
import { StaticPage } from "@/components/content/StaticPage";

export const metadata: Metadata = {
  title: "Kontakt",
  alternates: { canonical: "/kontakt" },
};

export default function Page() {
  return (
    <StaticPage eyebrow="Service" title="Kontakt">
      <p>
        Du hast Fragen zu unseren Kaffees oder zur Zubereitung? In diesem Demo-Shop gibt es keine
        echte Kontaktadresse.
      </p>
    </StaticPage>
  );
}
