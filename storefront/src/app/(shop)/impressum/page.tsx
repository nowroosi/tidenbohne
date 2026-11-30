import type { Metadata } from "next";
import { PlaceholderNotice, StaticPage } from "@/components/content/StaticPage";

export const metadata: Metadata = {
  title: "Impressum",
  alternates: { canonical: "/impressum" },
};

export default function Page() {
  return (
    <StaticPage eyebrow="Rechtliches" title="Impressum">
      <PlaceholderNotice />
      <p>
        Tidenbohne Kaffeerösterei (fiktiv), Hamburg-Altona. Angaben gemäß § 5 DDG folgen vor dem
        Launch.
      </p>
    </StaticPage>
  );
}
