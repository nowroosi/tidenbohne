import type { Metadata } from "next";
import { DemoNotice, StaticPage } from "@/components/content/StaticPage";

export const metadata: Metadata = {
  title: "Widerrufsbelehrung",
  alternates: { canonical: "/widerruf" },
};

export default function Page() {
  return (
    <StaticPage eyebrow="Rechtliches" title="Widerrufsbelehrung">
      <DemoNotice />
      <p>Da in diesem Demo-Shop keine Verträge geschlossen werden, gibt es nichts zu widerrufen.</p>
      <p>
        Ein echter Shop müsste Verbraucherinnen und Verbraucher hier über das 14-tägige
        Widerrufsrecht und das Muster-Widerrufsformular informieren.
      </p>
    </StaticPage>
  );
}
