import type { Metadata } from "next";
import { DemoNotice, StaticPage } from "@/components/content/StaticPage";

export const metadata: Metadata = {
  title: "Impressum",
  alternates: { canonical: "/impressum" },
};

/** The operator's legal notice lives on their own site; its URL comes from the environment. */
const OPERATOR_IMPRINT_URL = process.env.NEXT_PUBLIC_OPERATOR_IMPRINT_URL;

export default function Page() {
  return (
    <StaticPage eyebrow="Rechtliches" title="Impressum">
      <DemoNotice />
      <p>
        Die Tidenbohne Kaffeerösterei aus Hamburg-Altona gibt es nicht. Marke, Produkte, Preise und
        Texte sind erfunden und dienen dazu, einen Headless-Shop mit Shopware 6, Next.js und einem
        KI-Kaufberater zu zeigen.
      </p>
      <h2>Betreiber dieser Website</h2>
      {OPERATOR_IMPRINT_URL ? (
        <p>
          Die Angaben nach § 5 DDG zum Betreiber dieser Website stehen im{" "}
          <a
            href={OPERATOR_IMPRINT_URL}
            className="underline underline-offset-[3px] hover:text-ink-muted focus-visible:focus-ring"
          >
            Impressum des Portfolios
          </a>
          .
        </p>
      ) : (
        <p>
          Die Angaben zum Betreiber dieser Website werden in der Server-Konfiguration hinterlegt.
        </p>
      )}
    </StaticPage>
  );
}
