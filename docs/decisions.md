# Architekturentscheidungen

Kurznotizen zu wichtigen Entscheidungen, Grundlage für die Case Study. Format: Kontext → Entscheidung → Begründung.

## 001 – Monorepo mit pnpm Workspaces

- **Kontext:** Storefront, Advisor und Infra gehören zusammen und werden gemeinsam entwickelt.
- **Entscheidung:** Ein Repository, pnpm Workspaces (`storefront`, `advisor`), Infra und Doku als Ordner.
- **Begründung:** Ein Ort für Doku, Konfiguration und CI; gemeinsame Tooling-Skripte (`pnpm lint`, `pnpm build`). pnpm ist schnell, spart durch den Content-Addressable Store Speicher und erzwingt saubere Abhängigkeiten (keine Phantom-Dependencies). Ein Build-System wie Turborepo ist bei zwei Paketen noch unnötig.

## 002 – Next.js 16 App Router mit Cache Components

- **Kontext:** Die Storefront soll schnell (Lighthouse 95+) und SEO-freundlich sein.
- **Entscheidung:** App Router mit Server Components; die Next-16-Standards `cacheComponents` und `partialPrefetching` bleiben aktiv.
- **Begründung:** Produktdaten werden serverseitig geladen, der Access Key bleibt auf dem Server, und es geht wenig JavaScript an den Client. Cache Components erlauben explizites Caching (`"use cache"`) pro Komponente, passend für Katalogdaten, die sich selten ändern.

## 003 – Design-Tokens über CSS-Variablen und Tailwind `@theme`

- **Kontext:** Das Design System entsteht parallel und wird nachgeliefert.
- **Entscheidung:** Alle Farben laufen über CSS-Variablen (Light/Dark), die per Tailwind-4-`@theme` als Utilities verfügbar sind. Bis zur Lieferung gibt es neutrale `--placeholder-*`-Variablen.
- **Begründung:** Das Theme lässt sich zentral austauschen, ohne Komponenten anzufassen. Dark Mode funktioniert ohne doppelte Klassen. Komponenten kennen nur Token-Namen.

## 004 – Getrennte Env-Dateien für Storefront und Backend-Services

- **Kontext:** Next.js liest Env-Dateien nur aus dem eigenen Paketordner; Storefront (Vercel) und Shopware/Advisor (VPS) werden getrennt deployt.
- **Entscheidung:** Root-`.env` für Infra und Advisor, `storefront/.env.local` für Next.js, jeweils mit `.env.example`.
- **Begründung:** Entspricht der späteren Deployment-Grenze, und jede Laufzeit sieht nur die Variablen, die sie braucht.

## 005 – Advisor zunächst ohne HTTP-Framework

- **Kontext:** In Phase 0 braucht der Advisor nur einen Health-Endpunkt.
- **Entscheidung:** `node:http` und TypeScript (ESM, `NodeNext`), `tsx` für den Dev-Modus, `tsc` für den Build. Das Framework (z. B. Fastify oder Hono) wird in Phase 3 gewählt.
- **Begründung:** Keine Abhängigkeit, bevor die Anforderungen (Streaming, Validierung) klar sind.

## 006 – `dockware/shopware` statt `dockware/dev`

- **Kontext:** `dockware/dev` und `dockware/play` werden seit September 2025 nicht mehr aktualisiert (letzter Stand Shopware 6.7.2.2).
- **Entscheidung:** Das aktiv gepflegte Nachfolge-Image `dockware/shopware` mit fester Version (6.7.16.2), Port 8090, benannte Volumes für Datenbank und Installation.
- **Begründung:** Aktuelle Shopware-Version mit Sicherheitsupdates. Die feste Version macht das Setup reproduzierbar, und die Volumes überleben das Neuerstellen des Containers. `SHOP_DOMAIN=localhost:8090` sorgt dafür, dass Shopware URLs (z. B. Medien) mit dem richtigen Port erzeugt.

## 007 – Katalog-Seed über die Admin-Sync-API statt CSV-Import im Admin

- **Kontext:** 40 Produkte mit Varianten, Eigenschaften und Kategorien sollen auf jeder frischen Instanz identisch entstehen.
- **Entscheidung:** Eigenes TypeScript-Skript (`pnpm shopware:seed`). Es liest ein gut lesbares CSV, validiert es gegen die im Code definierte Katalogstruktur und schreibt alles in einem Request über `POST /api/_action/sync`.
- **Begründung:** Reproduzierbar und versioniert. Deterministische IDs (MD5 aus fachlichen Schlüsseln wie der Artikelnummer) machen den Seed idempotent: Ein zweiter Lauf aktualisiert, statt zu duplizieren. Many-to-many-Zuordnungen werden vor dem Upsert per Criteria-Delete geleert, damit auch Entfernungen im CSV wirken. Das Shopware-Importprofil hätte Property- und Kategorie-IDs im CSV verlangt und lässt sich schlecht automatisieren.

## 008 – Gewicht als Variante, Grundpreis pro kg

- **Kontext:** Röstereien verkaufen denselben Kaffee in mehreren Größen.
- **Entscheidung:** Kaffee ist ein Hauptprodukt mit drei Varianten (250 g, 500 g, 1 kg) mit eigenem Preis. Im Listing erscheint nur das Hauptprodukt (`variantListingConfig.displayParent`). Jede Variante hat Maßeinheit, Inhalt und Bezugsmenge für den Grundpreis.
- **Begründung:** Realistisches Datenmodell und ein gutes Showcase für den Variantenwechsel auf der Produktseite. Der Grundpreis ist in Deutschland Pflicht (Preisangabenverordnung) und zeigt Agenturen, dass rechtliche Anforderungen mitgedacht sind. Kaffee wird mit 7 % besteuert, Zubehör mit 19 %.

## 009 – Message Queue headless abarbeiten

- **Kontext:** Shopware indexiert bei großen Schreibvorgängen nur einen Teil sofort und legt den Rest in die Message Queue. Ohne geöffneten Admin (Browser-Worker) lief kein Worker: Nach dem ersten Seed fehlten 27 von 40 Produkten in Listing und Suche. Gefunden haben das die Store-API-Tests.
- **Entscheidung:** (1) Der Seed arbeitet die Queue am Ende selbst ab (`POST /api/_action/message-queue/consume`), bis sie leer ist. (2) `SW_TASKS_ENABLED=1` startet im Container Cron-Jobs für `messenger:consume` und `scheduled-task:run`.
- **Begründung:** Der Seed ist deterministisch fertig, wenn er zurückkehrt. Der Cron-Worker entspricht dem empfohlenen Produktionsbetrieb (CLI-Worker statt Admin-Worker) und hält auch spätere Hintergrundaufgaben am Laufen.

## 010 – Store-API-Tests mit `node:test` und `@shopware/api-client`

- **Kontext:** Die Store API soll vor dem Bau der Storefront nachweisbar funktionieren.
- **Entscheidung:** Integrationstests mit dem eingebauten Node-Testrunner und demselben typisierten Client, den die Storefront nutzen wird. Die Erwartungen leiten die Tests aus `products.csv` ab. Dazu kommen Unit-Tests für CSV-Validierung und Payload-Aufbau ohne laufendes Shopware.
- **Begründung:** Kein zusätzliches Test-Framework nötig. Die Tests prüfen gleichzeitig die Client-Integration, und Katalogänderungen brechen sie nicht. Die Unit-Tests laufen in CI auch ohne Docker.

## 011 – Suchkonfiguration und Synonyme im Seed

- **Kontext:** Die Standard-Suche von Shopware durchsucht nur Name, Artikelnummer und Hersteller. Eine Suche nach „Schokolade“ oder „Kenia“ ergab 0 Treffer, obwohl der Katalog viele passende Produkte hat.
- **Entscheidung:** Der Seed setzt die Suchfelder pro Sprache (`product_search_config_field`): Eigenschaften, Kategorien und Beschreibung sind durchsuchbar und gewichtet. Dazu kommt eine optionale CSV-Spalte `searchKeywords` für Synonyme (z. B. „koffeinfrei“, „Kaffeemühle“). Die Suchkonfiguration wird vor den Produkten geschrieben, damit die Keywords direkt mit ihr entstehen. ODER-Logik mit Ranking statt UND.
- **Begründung:** Kunden suchen nach Geschmack, Herkunft und Zubereitung, nicht nach Produktnamen. Die Konfiguration im Code ist reproduzierbar statt Klickarbeit im Admin. ODER mit Ranking verzeiht natürliche Eingaben wie „Kaffee mit Schokolade“, und die besten Treffer stehen trotzdem oben. 10 Store-API-Tests sichern das Verhalten ab.

## 012 – Demo-Daten per Skript entfernen

- **Kontext:** Das dockware-Image enthält Demo-Produkte, -Kategorien, -Eigenschaften und einen Testkunden.
- **Entscheidung:** Das Skript `pnpm shopware:remove-demo-data` arbeitet mit engen, expliziten Kriterien: das Artikelnummer-Präfix `SWDEMO`, die Bilder und Hersteller dieser Produkte, Kinder fremder Wurzelkategorien, fremde Eigenschaftsgruppen und benannte Einzelfälle. Standardmäßig ist es ein Trockenlauf, erst `--apply` löscht. Installationsbestandteile (Wurzelkategorie, Sales Channels, CMS-Layouts, Theme-Medien) bleiben.
- **Begründung:** Nach einem Reset (`down -v`) ist das Ergebnis wieder reproduzierbar. Explizite Kriterien statt „alles Unbekannte löschen“ verhindern, dass später eigene, noch nicht zugeordnete Daten mitgelöscht werden. Der Trockenlauf macht sichtbar, was passiert, bevor etwas weg ist.

## 013 – Design System als Tailwind-v4-Theme übernommen

- **Kontext:** Das Design System liefert Tokens (Farben Hell/Dunkel, Typografie, Abstände, Radien, Schatten, Breakpoints, Maße, Bewegung), 33 Komponenten-Beschreibungen und ein fertiges Tailwind-v4-Theme.
- **Entscheidung:** `docs/design-system.md` ist die einzige Quelle der Wahrheit. Die Token-Tabellen sind per Skript direkt aus `tokens.json` erzeugt, nicht abgetippt. Das Theme (`tidenbohne.css`) ist wörtlich übernommen, nur die Schriften zeigen auf `next/font` (Fraunces, DM Sans, selbst gehostet). Dark Mode über `data-theme` mit Fallback auf `prefers-color-scheme`.
- **Begründung:** Gleiche Token-Namen in Design und Code (`bg-primary`, `text-h2`) machen Reviews und spätere Updates einfach. Ohne Abtippen gibt es keine Übertragungsfehler. `next/font` vermeidet Layout-Shift und externe Font-Requests (DSGVO, Lighthouse). Stellen, an denen das Design System Daten voraussetzt, die der Shop nicht hat (Bewertungen, Mahlgrad, „Körper“), stehen als offene Punkte im Dokument statt stillschweigend erfunden zu werden.

## 014 – Eigene Domänentypen und Mapper, getestet gegen echte API-Antworten

- **Kontext:** Die generierten Typen von `@shopware/api-client` sind an einigen Stellen ungenau (z. B. fehlt `translated.customFields`, `calculatedCheapestPrice` hat einen eigenen Typ, `GenericRecord` kennt keine Booleans).
- **Entscheidung:** UI-Komponenten kennen nur eigene Typen (`ProductSummary`, `ProductDetail`, `Cart` …). Mapper übersetzen Shopware-Entities und werden mit **echten, gespeicherten Store-API-Antworten** als Fixtures getestet. Abweichungen der generierten Typen werden an genau einer Stelle mit Kommentar gecastet.
- **Begründung:** Die Oberfläche hängt nicht an der Shopware-API, und der Kaufberater (Phase 3) nutzt dieselben Typen. Fixtures aus echten Antworten fangen Fehler, die erfundene Testdaten nicht zeigen (z. B. fehlender Grundpreis bei 1 kg).

## 015 – Warenkorb: Context-Token im httpOnly-Cookie, Server Actions, Streaming

- **Kontext:** Shopware ordnet den Warenkorb über ein Context-Token zu, der Access Key soll nie in den Browser.
- **Entscheidung:** Alle Store-API-Aufrufe laufen auf dem Server. Das Token liegt in einem `httpOnly`-, `SameSite=Lax`-Cookie. Hinzufügen, Ändern und Entfernen laufen als Server Actions mit Eingabeprüfung. Der Warenkorb wird hinter `<Suspense>` gestreamt, damit der Seitenrahmen statisch bleibt. Versandkosten (4,90 € unter 39 €) kommen aus Shopware (Seed), nicht aus der Storefront.
- **Begründung:** Kein Geheimnis im Client, kein XSS-Zugriff auf die Sitzung. Shopware bleibt die einzige Quelle für Preise und Summen, also stimmen Anzeige und Berechnung immer überein.

## 016 – Filter als GET-Formular, Facetten mit reduce-aggregations

- **Kontext:** Filter sollen teilbar, indexierbar und ohne JavaScript nutzbar sein; Chips ohne Treffer werden laut Design System deaktiviert.
- **Entscheidung:** Filter stehen in der URL (`?roestgrad=hell,mittel`) und sind ein GET-Formular aus Checkboxen in `fieldset`/`legend`, gestaltet als Chips. Verfügbarkeit: Shopware `reduce-aggregations` für Gruppen ohne Auswahl; in Gruppen mit Auswahl bleiben alle Optionen wählbar, weil eine weitere Option (ODER) nie zu 0 Treffern führt.
- **Begründung:** Semantisch korrekte Mehrfachauswahl, funktioniert ohne JavaScript, eine Anfrage pro Seitenaufruf statt einer pro Filtergruppe.

## 017 – Partial Prerendering und sofortige Navigation (Next 16)

- **Kontext:** Mit Cache Components und Partial Prefetching teilen sich alle Seiten einer Route eine App-Shell.
- **Entscheidung:** Katalogdaten werden mit `"use cache"` und dem Tag `catalog` gecacht. `params` und `searchParams` werden nur innerhalb von `<Suspense>` gelesen (Next-Empfehlung). Alle Kategorien und Produkte werden per `generateStaticParams` vorgerendert.
- **Begründung:** Vorgerenderte Seiten antworten in ca. 20 ms, und Navigation zeigt sofort einen Platzhalter. Bekannter Kompromiss (laut Next-Doku): Unbekannte URLs liefern eine 404-Seite mit `noindex`, aber Status 200. Ein echter 404-Status per `proxy.ts` steht im Backlog (Phase 4).

## 018 – Slugs als Zusatzfeld, Badges als Tags, übersetzte Positionen

- **Kontext:** Sprechende URLs (`/produkt/speicherstadt-espresso`), Badges „Neu“/„Bestseller“ und die Reihenfolge der Filter brauchen Daten in Shopware.
- **Entscheidung:** Der Seed schreibt den Slug in ein eigenes Zusatzfeld (`tidenbohne_slug`) und die Badges als Tags (CSV-Spalte `badges`). Positionen von Eigenschaften werden als übersetztes Feld geschrieben.
- **Begründung:** Ein Produkt lässt sich mit einer gefilterten Anfrage per URL finden, statt den ganzen Katalog zu laden. Tags und Zusatzfelder kann ein Shop-Betreiber im Admin selbst pflegen. Positionen sind in Shopware 6.7 pro Sprache gespeichert; vorher sortierten die Filter alphabetisch (dunkel, hell, mittel).
