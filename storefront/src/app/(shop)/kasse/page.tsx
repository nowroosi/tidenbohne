import type { Metadata } from "next";
import { StaticPage } from "@/components/content/StaticPage";

export const metadata: Metadata = { title: "Kasse", robots: { index: false } };

export default function Page() {
  return (
    <StaticPage eyebrow="Checkout" title="Kasse">
      <p>Der Checkout ist in diesem Demo-Shop nicht aktiv. Dein Warenkorb bleibt erhalten.</p>
    </StaticPage>
  );
}
