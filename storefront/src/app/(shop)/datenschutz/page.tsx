import type { Metadata } from "next";
import Link from "next/link";
import { DemoNotice, StaticPage } from "@/components/content/StaticPage";

export const metadata: Metadata = {
  title: "Datenschutz",
  alternates: { canonical: "/datenschutz" },
};

const linkClass = "underline underline-offset-[3px] hover:text-ink-muted focus-visible:focus-ring";

export default function Page() {
  return (
    <StaticPage eyebrow="Rechtliches" title="Datenschutz">
      <DemoNotice draft />

      <h2>Verantwortlich</h2>
      <p>
        Verantwortlich ist der Betreiber dieser Website, siehe{" "}
        <Link href="/impressum" className={linkClass}>
          Impressum
        </Link>
        .
      </p>

      <h2>Hosting und Auslieferung</h2>
      <p>
        Die Website läuft auf einem gemieteten Server eines Hosting-Anbieters. Erreichbar ist sie
        über Cloudflare, das die Verbindung verschlüsselt und vor Angriffen schützt. Dabei
        verarbeiten Hosting-Anbieter und Cloudflare technisch notwendige Daten wie deine IP-Adresse
        als Auftragsverarbeiter. Cloudflare hat seinen Sitz in den USA und ist nach dem EU-US Data
        Privacy Framework zertifiziert. Rechtsgrundlage ist unser berechtigtes Interesse an einem
        sicheren Betrieb (Art. 6 Abs. 1 lit. f DSGVO).
      </p>

      <h2>Cookies und Speicher im Browser</h2>
      <p>Wir setzen nur technisch notwendige Cookies und keine Analyse- oder Werbe-Tools:</p>
      <ul className="list-disc pl-6">
        <li>
          <strong>tb_context</strong>: ordnet deinen Warenkorb deiner Sitzung im Shop-System zu (30
          Tage).
        </li>
        <li>
          <strong>tb_last_order</strong>: zeigt nach einer Bestellung die Bestätigung an (1 Stunde).
        </li>
        <li>
          Der Verlauf des Kaufberaters liegt nur im Sitzungsspeicher deines Browsers und wird beim
          Schließen des Tabs gelöscht.
        </li>
      </ul>

      <h2>Bestellungen</h2>
      <p>
        Was du an der Kasse eingibst (E-Mail, Name, Adresse), speichert das Shop-System, um die
        Bestellung anzulegen. Weil es ein Demo-Shop ist, bitten wir dich, keine echten Daten
        einzugeben. Bestellungen und Gastkonten werden nach 24 Stunden automatisch gelöscht. Es
        werden keine E-Mails verschickt.
      </p>

      <h2>KI-Kaufberater</h2>
      <p>
        Wenn du den Kaufberater nutzt, schicken wir deine Frage und den bisherigen Verlauf des
        Gesprächs an Anthropic, den Anbieter des Sprachmodells, damit es eine Antwort formulieren
        kann. Anthropic sitzt in den USA. Nach den Bedingungen für Geschäftskunden verwendet
        Anthropic die Eingaben nicht zum Training seiner Modelle. Wir selbst speichern und
        protokollieren die Texte nicht. Bitte gib im Chat keine persönlichen Daten ein.
        Rechtsgrundlage ist dein Wunsch nach einer Beratung (Art. 6 Abs. 1 lit. b DSGVO).
      </p>

      <h2>Deine Rechte</h2>
      <p>
        Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung,
        Datenübertragbarkeit und Widerspruch sowie auf Beschwerde bei einer
        Datenschutz-Aufsichtsbehörde.
      </p>
    </StaticPage>
  );
}
