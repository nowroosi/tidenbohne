import type { Metadata } from "next";
import { PlaceholderNotice, StaticPage } from "@/components/content/StaticPage";

export const metadata: Metadata = {
  title: "Widerrufsbelehrung",
  alternates: { canonical: "/widerruf" },
};

export default function Page() {
  return (
    <StaticPage eyebrow="Rechtliches" title="Widerrufsbelehrung">
      <PlaceholderNotice />
      <p>Die Widerrufsbelehrung für Verbraucherinnen und Verbraucher folgt vor dem Launch.</p>
    </StaticPage>
  );
}
