import type { Metadata } from "next";
import { PlaceholderNotice, StaticPage } from "@/components/content/StaticPage";

export const metadata: Metadata = {
  title: "Allgemeine Geschäftsbedingungen",
  alternates: { canonical: "/agb" },
};

export default function Page() {
  return (
    <StaticPage eyebrow="Rechtliches" title="Allgemeine Geschäftsbedingungen">
      <PlaceholderNotice />
      <p>
        In diesem Demo-Shop werden keine Bestellungen angenommen. Die AGB folgen vor dem Launch.
      </p>
    </StaticPage>
  );
}
