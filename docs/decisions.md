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

## 019 – Claude Haiku 5.5 als LLM, Embeddings lokal

- **Kontext:** Für den Kaufberater braucht es ein LLM (Fragen verstehen, Antwort formulieren) und ein Embedding-Modell (semantische Suche). Geprüft wurden Mistral (EU), Anthropic (+ Voyage AI), OpenAI und lokale Modelle.
- **Entscheidung:** LLM ist **Claude Haiku 5.5** über die Anthropic API (0,10 $ / 0,50 $ pro Mio. Tokens). Embeddings laufen **lokal** im Advisor mit `multilingual-e5-small` (quantisiert, 145 MB, ca. 2 ms pro Frage) über `@huggingface/transformers`. Beide stecken hinter kleinen Schnittstellen (`AdvisorLlm`, `EmbeddingProvider`).
- **Begründung:** Der Gratis-Tarif von Mistral erlaubt die Nutzung von Anfragen zum Training, das passt nicht zu echten Kundenfragen. Anthropic bietet keine Embedding-API; ein zweiter Anbieter (Voyage AI) wäre ein weiterer Account und Key. Lokale Embeddings kosten nichts, und Produkttexte sowie die Suchanfrage verlassen den Server für diesen Schritt nicht. Die quantisierte Variante ordnete in Tests dieselben Produkte zuerst ein wie fp32, bei einem Drittel der Größe. Kosten pro Frage mit Haiku 5.5: Bruchteile eines Cents.

## 020 – Zweistufige RAG-Pipeline mit Wächter

- **Kontext:** Der Berater darf nur echte Produkte empfehlen und keine Preise oder Eigenschaften erfinden.
- **Entscheidung:** (1) Das LLM leitet harte Filter und eine Suchanfrage ab, per Structured Output mit einem Schema, das **dynamisch aus den Werten im Katalog** gebaut wird (es kann keinen Röstgrad erfinden, den es nicht gibt). Preisgrenzen ("unter 15 €") liest zusätzlich eine feste Regel, die Vorrang hat. (2) SQL-Filter plus Vektorsuche (pgvector, HNSW) liefern Kandidaten. (3) Das LLM wählt aus den Kandidaten und begründet. (4) Ein **Wächter** lässt nur Kennungen echter, verfügbarer Kandidaten durch; Produkte erscheinen im Prompt mit kurzen Schlüsseln (P1, A1, X1) statt IDs, die aus dem Antworttext entfernt werden.
- **Begründung:** Die Verantwortung ist klar geteilt: Sprache und Auswahl macht das LLM, Fakten kommen aus der Datenbank, und die Prüfung ist deterministischer Code. Erfundene Produkte können die Kundin nicht erreichen, egal was das Modell schreibt.

## 021 – Antwort als Ganzes statt Streaming

- **Kontext:** Streaming verkürzt die gefühlte Wartezeit, die Antwort enthält aber Produktkarten.
- **Entscheidung:** Der Advisor antwortet mit vollständigem JSON (Text, Produkte, Begründung), die Oberfläche zeigt bis dahin den Tipp-Indikator des Design Systems. Durchschnitt im Eval: ca. 3,3 s.
- **Begründung:** Nur so kann der Wächter jede Antwort prüfen, bevor sie angezeigt wird. Bei Streaming stünde ein erfundenes Produkt schon auf dem Bildschirm. Streaming bleibt eine mögliche spätere Optimierung (Backlog).

## 022 – Harte Anforderungen und weiche Vorlieben

- **Kontext:** Ein Testlauf im Browser zeigte: "kräftig, ohne Koffein, für den Siebträger" ergab keine Empfehlung, weil "kräftig" zum harten Filter "dunkel" wurde. Der Ebbe Decaf Espresso (mittel, Siebträger, schokoladig) wäre die richtige Antwort gewesen.
- **Entscheidung:** Preis, entkoffeiniert, Produktart und Zubereitung sind hart. Röstgrad und Säure gelten als weiche Vorlieben: Findet sich mit ihnen nichts, sucht der Berater ohne sie erneut und sagt offen, worin die Empfehlung abweicht. Erst danach kommt eine ehrliche Absage mit Alternativen.
- **Begründung:** So reagiert eine gute Verkäuferin: Sie nimmt Kompromisse transparent in Kauf, statt "haben wir nicht" zu sagen, solange die wirklich wichtigen Wünsche erfüllt sind.

## 023 – Eval-Set mit Regel-Checks

- **Kontext:** LLM-Antworten sind nicht deterministisch; Prompt-Änderungen können die Qualität unbemerkt verschlechtern.
- **Entscheidung:** `pnpm advisor:eval` stellt 22 typische Fragen an den echten Berater und prüft jede Antwort automatisch gegen die Produktdaten: Preisgrenze, Zubereitung, entkoffeiniert, Röstgrad, Säure, Herkunft, Verfügbarkeit, ehrliche Absage, höchstens drei Produkte, keine internen Begriffe, kein Siezen, kein Emoji, zu jedem empfohlenen Produkt eine Karte. `--recheck` prüft gespeicherte Antworten erneut, ohne LLM-Kosten.
- **Begründung:** Qualität wird messbar. Ein Lauf kostet ca. 2 Cent. Das Gegenlesen der Antworten deckte Probleme auf, die zuerst keine Regel erfasste (Schlüssel wie "(P1)" im Text, "Produktliste", ein ausverkauftes Produkt als "nicht im Sortiment" beschrieben, Siezen). Jedes davon ist jetzt eine feste Regel. Ergebnis zum Abschluss der Phase: 21/21 (Stand vor Aufnahme des 22. Falls).

## 024 – Advisor nicht öffentlich, Verlauf nur im Browser

- **Kontext:** Der Advisor ruft ein kostenpflichtiges LLM auf und verarbeitet Kundentext.
- **Entscheidung:** Der Browser spricht nur mit der Storefront (`/api/berater`). Die leitet serverseitig mit einem Shared Secret weiter und schickt statt der IP einen gesalzenen Hash für das Rate-Limit (20 Fragen pro 10 Minuten). Der Gesprächsverlauf liegt nur im sessionStorage des Browsers; der Advisor speichert und protokolliert keine Kundentexte. Nutzereingaben gelten im Prompt ausschließlich als Daten.
- **Begründung:** Kein öffentlicher Endpunkt, über den jemand LLM-Kosten erzeugen kann, keine personenbezogenen Daten auf dem Server, Schutz gegen Prompt-Injection auf mehreren Ebenen (Prompt, Structured Output, Wächter). Die KI-Kennzeichnung (EU AI Act) steht im Hero und im Chat.

## 025 – Gemeinsames Paket für Katalog-Typen und Mapper

- **Kontext:** Storefront und Advisor lesen dieselben Produkte aus der Store API.
- **Entscheidung:** Typen, Mapper und Formatierung liegen in `packages/catalog` (`@tidenbohne/catalog`), mit `tsc` nach `dist/` gebaut. Dort steht auch der Vertrag zwischen Storefront und Advisor (`AdvisorRequest`, `AdvisorResponse`).
- **Begründung:** Eine Quelle für Mapping-Logik und API-Vertrag; ein Feld, das die Storefront erwartet, kann der Advisor nicht anders liefern. Ein echtes Build-Artefakt statt roher TypeScript-Imports funktioniert in Next, tsx und Node gleich.

## 026 – E2E- und Barrierefreiheits-Tests mit Playwright und axe

- **Kontext:** Unit-Tests prüfen Mapper und Logik, aber nicht, ob man im Browser wirklich einkaufen kann. Barrierefreiheit war bisher nur von Hand geprüft.
- **Entscheidung:** Playwright testet die Kernabläufe (Kategorie → Produkt → Gewicht → Warenkorb, Suche, Berater mit Nachfrage, Fehlerfälle) auf Desktop und Mobil gegen einen echten Shopware. Der Berater wird im Browser simuliert, die Tests kosten also nichts. axe prüft jede Seitenart und die geöffneten Dialoge nach WCAG 2.1 AA; ein weiterer Test schlägt bei Konsolenfehlern fehl (dort landen CSP-Verstöße und Hydration-Fehler).
- **Begründung:** Gefunden und behoben: Buttons, deren sichtbarer Text nicht im zugänglichen Namen stand (WCAG 2.5.3, Sprachsteuerung „Klick auf In den Korb“ ging ins Leere), und ein `aria-label` auf einem Element ohne Rolle. Beide Abhängigkeiten sind nur Entwicklungswerkzeuge.

## 027 – Unbekannte URLs: 404-Seite mit noindex statt immer Status 404

- **Kontext:** Mit Cache Components streamt Next die Seite. Ruft eine Seite `notFound()` auf, ist der Status 200 oft schon gesendet.
- **Entscheidung:** So belassen. Jede Antwort auf eine unbekannte URL trägt `noindex` und zeigt die 404-Seite; Crawler bekommen einen blockierenden Render und ab dem zweiten Aufruf einer URL einen echten 404. Ein E2E-Test sichert genau dieses Verhalten.
- **Begründung:** Indexiert wird so eine Seite nie. Die Alternative (Slug-Prüfung in `proxy.ts` vor jedem Seitenaufruf) kostet bei jedem Request eine Abfrage und dupliziert Wissen über die Routen.

## 028 – Content Security Policy ohne Nonces

- **Kontext:** Eine CSP mit Nonce ist die strengste Variante, erzwingt in Next aber dynamisches Rendern jeder Seite.
- **Entscheidung:** Strikte Same-Origin-CSP (keine fremden Quellen, kein `eval`, keine Frames, keine Plugins), Inline-Skripte bleiben erlaubt. Dazu `nosniff`, Referrer-Policy, Permissions-Policy, HSTS und kein `x-powered-by`.
- **Begründung:** Der Browser spricht nur mit der Storefront, Store API und Advisor werden serverseitig aufgerufen. Damit ist die Angriffsfläche für eingeschleuste Skripte klein, und die Seiten bleiben vorgerendert und schnell.

## 029 – Kostenschutz für den Berater

- **Kontext:** Das Rate-Limit pro Besucher nahm den ersten Eintrag von `X-Forwarded-For`, den jeder Client selbst setzen kann. Und gegen viele Adressen gleichzeitig gab es keine Grenze.
- **Entscheidung:** Die Storefront nimmt `CF-Connecting-IP` (setzt Cloudflare, nicht fälschbar, die Storefront ist nur über den Tunnel erreichbar), sonst den letzten Eintrag von `X-Forwarded-For`. Der Advisor hat zusätzlich ein Tageslimit für alle zusammen (`ADVISOR_DAILY_QUESTION_LIMIT`, Standard 500).
- **Begründung:** Bei ca. 0,1 Cent pro Frage sind die Kosten im schlimmsten Fall auf rund 50 Cent am Tag begrenzt. Ist das Limit erreicht, zeigt der Shop die normale Meldung „gerade nicht erreichbar“.

## 030 – Logo-Pfade gerundet

- **Kontext:** Lighthouse zeigte auf der Startseite 1,2 s blockierten Hauptthread. Ursache war das HTML (153 KB gepackt): Der Schriftzug im Logo hatte Koordinaten mit 16 Nachkommastellen, ca. 43 KB pro Logo, dreimal pro Seite und noch einmal im RSC-Payload.
- **Entscheidung:** Koordinaten auf 4 Nachkommastellen gerundet, alt und neu pixelgenau verglichen (höchstens 3 von 255 Stufen an Kantenpixeln).
- **Begründung:** Optisch identisch, HTML der Startseite halbiert (77 KB gepackt), blockierte Zeit 30 ms. Lighthouse mobil: Performance 90 mit simulierter Drosselung (LCP 3,6 s, die Simulation rechnet die Webfont in den kritischen Pfad), 100 mit echter Drosselung (LCP 1,5 s); Barrierefreiheit, Best Practices und SEO jeweils 100.

## 031 – Echter Gast-Checkout in der öffentlichen Demo

- **Kontext:** Ein Checkout über die Store API zeigt das Zusammenspiel mit Shopware am besten. In einer öffentlichen Demo würden Besucher dabei Name, Adresse und E-Mail eingeben.
- **Entscheidung:** Gastbestellung (Registrierung als Gast, Versand, Vorkasse, Bestellung, Zahlung starten) als Server Action, ohne JavaScript nutzbar. Die Kasse sagt deutlich „Demo, bitte keine echten Daten“ und bietet „Beispieldaten einfügen“. Bestellungen und Gastkonten werden täglich gelöscht, wenn sie älter als 24 Stunden sind (`pnpm shopware:cleanup-orders`). Shopware verschickt keine Mails, die Bestätigung erscheint als Seite. Die Gesamtsumme steht direkt über „Zahlungspflichtig bestellen“ (§ 312j BGB).
- **Begründung:** Der vollständige Ablauf ist im Shopware-Admin nachvollziehbar, personenbezogene Daten bleiben höchstens einen Tag. Das Layout der Kasse ist aus vorhandenen Komponenten zusammengesetzt und im Design System als Vorschlag markiert.

## 032 – Gecachte Daten werden beim Build ins Image gebacken

- **Kontext:** Next rendert beim Build vor und speichert die Ergebnisse von `"use cache"`-Funktionen im Image. Die Storefront wird in der CI gegen eine dort laufende Shopware gebaut.
- **Entscheidung:** Gecacht werden nur Daten mit stabilen IDs (Produkte, Kategorien, Eigenschaften: der Seed vergibt sie deterministisch). Was jede Installation selbst erzeugt (Land, Zahlungs- und Versandart), wird zur Laufzeit geholt.
- **Begründung:** Im lokalen Probelauf schickte die Produktions-Storefront die Land-ID der Build-Shopware: „Country not found“. Die Regel steht jetzt als Kommentar an `getCheckoutOptions`.

## 033 – Produktions-Setup: offizielles Shopware-Image, Tunnel, Deploy aus der CI

- **Kontext:** Ein Server mit anderen Projekten (Portfolio auf 80/443, weitere Dienste), 8 GB RAM. dockware ist ein Entwicklungs-Image.
- **Entscheidung:** Shopware als eigenes Projekt (`shop/`) auf dem offiziellen FrankenPHP-Image, headless ohne `shopware/storefront`, Installation und Updates über den Deployment Helper. Der Stack veröffentlicht keine Ports, Cloudflare Tunnel liefert HTTPS und saubere Adressen. Die CI baut alle Images, testet gegen eine wie in Produktion eingerichtete Shopware und deployt mit festem Commit-Tag; der erste Deploy richtet Shopware selbst ein (`bootstrap`, Seed).
- **Begründung:** Zeigt echtes Shopware-Hosting statt eines Dev-Containers, stört die Nachbarprojekte nicht, und jeder Deploy ist reproduzierbar. Lokal derselbe Stack mit `compose.local.yml`: Der Probelauf fand zwei Fehler, bevor sie den Server erreichten.

## 034 – Katalogänderungen per Fingerabdruck statt Webhook

- **Kontext:** Der Berater-Index soll Shopware-Änderungen schnell folgen, nicht erst beim stündlichen Sync. Geplant war ein Webhook aus einer Shopware-App an den Advisor.
- **Entscheidung:** Der Advisor fragt jede Minute mit einer einzigen Store-API-Anfrage einen Fingerabdruck des Katalogs ab (Anzahl Produkte inkl. Varianten, letzte Änderung, Anzahl lieferbarer Produkte). Nur wenn er sich ändert, läuft der volle Sync. Der stündliche Sync bleibt als Sicherheitsnetz; alle Syncs laufen nacheinander.
- **Begründung:** Shopware 6.7 registriert App-Webhooks nur für Apps mit App-Server (App-Secret), und seine Prüfung von Webhook-Zielen blockiert unverschlüsseltes HTTP an private Adressen, also genau den Advisor im Docker-Netz. Diesen Schutz zu lockern oder einen App-Server nur dafür zu betreiben, lohnt sich nicht. Gemessen im Probelauf: Änderung nach 48 Sekunden im Berater. Nebenbei abgeschaltet: Shopware Services (`ENABLE_SERVICES=false`), die sich sonst bei externen Servern registrieren wollen.

## 035 – Kaufberater: direkte API, persönliche Daten vor dem Senden entfernen

- **Kontext:** Die Fragen an den Kaufberater gehen an das Sprachmodell von Anthropic in den USA. Für einen echten Betrieb braucht es einen Vertrag zur Auftragsverarbeitung und eine Grundlage für die Übermittlung. Alternativen wären ein Zugang über einen EU-Cloud-Anbieter oder ein selbst betriebenes Modell.
- **Entscheidung:** Der Berater bleibt bei der direkten API. Das Data Processing Addendum von Anthropic gilt mit den kommerziellen Bedingungen und enthält die Standardvertragsklauseln. Zusätzlich entfernt der Advisor E-Mail-Adressen, Telefonnummern und IBANs aus Frage und Verlauf, bevor etwas das Modell erreicht (`advisor/src/privacy/redact.ts`). Die Muster sind bewusst eng, damit Preise, Gewichte und Mahlstufen als Filter erhalten bleiben. Die Datenschutzerklärung (Entwurf) beschreibt beides.
- **Begründung:** Für einen Demo-Shop ohne echte Kunden lohnt sich ein zusätzlicher Cloud-Anbieter nicht, und ein lokales Modell würde den Server sprengen. Was der Berater nicht braucht, soll das Haus gar nicht erst verlassen (Datenminimierung, Art. 5 und 25 DSGVO); Hinweise allein verhindern das nicht.

## 036 – Beispielbewertungen statt leerer Bewertungsbereiche

- **Kontext:** Das Design System sieht Sterne an Karten und Produktseite sowie einen Bewertungsabschnitt vor, verlangt aber „nur echte Bewertungen“. Ein Demo-Shop hat keine Kundschaft; ohne Daten blieben die Komponenten unsichtbar.
- **Entscheidung:** Der Seed legt 65 ausgedachte Bewertungen für Kaffees und Probierpakete als echte Shopware-Bewertungen an (`tools/shopware/data/reviews.json`, Custom Field `tidenbohne_review_example`). Die Storefront zeigt sie mit Hinweis „Beispielbewertungen“ über dem Abschnitt und Badge „Beispiel“ auf jeder Karte. Zubehör bleibt ohne Bewertungen und zeigt so den leeren Zustand. Keine `AggregateRating`-Daten für Suchmaschinen, und der Kaufberater liest keine Bewertungen.
- **Begründung:** So ist der vollständige Weg sichtbar (Shopware-Daten, Store API, Komponenten), ohne Kundschaft vorzutäuschen: Erfundene Bewertungen, die echt wirken, wären in einem echten Shop unzulässig (UWG) und verstoßen gegen die Richtlinien von Suchmaschinen. Das Badge an jeder Karte hält auch einzelne Screenshots eindeutig. Echte Bewertungen kämen ohne Codeänderung dazu: Ohne das Custom Field gelten sie als echt und erscheinen ohne Badge.
