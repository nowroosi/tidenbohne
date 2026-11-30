# Fortschritt

| Phase | Thema               | Status        |
| ----- | ------------------- | ------------- |
| 0     | Setup               | abgeschlossen |
| 1     | Shopware            | abgeschlossen |
| 2     | Storefront          | abgeschlossen |
| 3     | KI-Kaufberater      | abgeschlossen |
| 4     | Qualität und Launch | abgeschlossen |

## Phase 0 – Setup (abgeschlossen 2026-11-29)

**Gebaut**

- Monorepo mit pnpm Workspaces (`storefront/`, `advisor/`), `infra/` und `docs/`
- Storefront: Next.js 16.4 (App Router, TypeScript, Tailwind 4, Cache Components), deutsche Platzhalter-Startseite, neutrales Platzhalter-Theme über CSS-Variablen (Light/Dark)
- Advisor: TypeScript-Service (ESM) mit `GET /health`, Konfiguration über Env
- ESLint (Flat Config) und Prettier (inkl. Tailwind-Klassensortierung), Root-Skripte `dev`, `build`, `lint`, `typecheck`, `format`, `check`
- `.env.example` (Root) und `storefront/.env.example`, `.gitignore`, `.editorconfig`, `.nvmrc`
- Projektregeln für die Entwicklung, `README.md`, `LICENSE` (All rights reserved), `docs/design-system.md` (Platzhalter), `docs/decisions.md` (001–005)

**Geprüft**

- Saubere Neuinstallation mit `pnpm install --frozen-lockfile`
- `pnpm check` (Prettier, ESLint, TypeScript) und `pnpm build` grün
- Storefront ausgeliefert (`lang="de"`, Platzhalterseite), Advisor `/health` → `{"status":"ok"}`

**Offen**

- Design System steht noch aus (Platzhalter-Theme aktiv)
- Noch kein Git-Remote (bewusst lokal)

## Phase 1 – Shopware (abgeschlossen 2026-11-29)

**Gebaut**

- Shopware 6.7.16.2 über `dockware/shopware` (Docker Compose, Port 8090, persistente Volumes, Cron-Worker für Queue und Scheduled Tasks)
- Anleitung `docs/shopware-setup.md`: Headless-Sales-Channel, Integration, Seed, Tests, Fehlerbehebung
- Katalogstruktur (`docs/catalog.md`): 8 Kategorien, 6 Eigenschaftsgruppen, Kaffee als Varianten (250 g / 500 g / 1 kg) mit Grundpreis pro kg, MwSt. 7 % / 19 %
- 40 fiktive Produkte mit deutschen Texten in `tools/shopware/data/products.csv`
- Seed-Skript (`pnpm shopware:seed`): CSV-Validierung, deterministische IDs, ein Sync-Request, arbeitet die Indexierungs-Queue ab, setzt die Navigation des Sales Channels
- Tests: 13 Unit-Tests (CSV, Payload) und 13 Store-API-Integrationstests (Navigation, Listing/Filter/Sortierung, Detail/Varianten/Grundpreis/Verfügbarkeit, Suche, Warenkorb)

**Geprüft**

- Seed gegen den echten Sales Channel „Tidenbohne Headless“, zweiter Lauf ohne Duplikate (131 Produkte = 16 Demo + 40 + 75 Varianten)
- `pnpm shopware:test`: 13/13 grün; `pnpm check` und `pnpm test` grün
- Daten überleben das Neuerstellen des Containers

**Nachträglich ergänzt**

- Vollständige Suche: Eigenschaften, Kategorien, Beschreibung und Synonyme (`searchKeywords`) sind durchsuchbar und gewichtet, inklusive Suggest. 10 neue Store-API-Tests (insgesamt 21)
- Demo-Daten von dockware entfernt (`pnpm shopware:remove-demo-data`), Instanz enthält nur noch den Tidenbohne-Katalog (115 Produkte = 40 + 75 Varianten)

**Offen**

- Produktbilder fehlen (Storefront zeigt vorerst Platzhalter)

## Design System übernommen (2026-11-29)

- `docs/design-system.md` angelegt (Brand Book, alle Tokens, 33 Komponenten, Assets, offene Punkte)
- Theme `storefront/src/app/tidenbohne.css` (Tailwind v4) und Schriften Fraunces / DM Sans über `next/font`; Platzhalter-Theme entfernt
- Offene Punkte zum Abgleich Design System ↔ Shop: siehe Ende von `docs/design-system.md`

## Phase 2 – Storefront (abgeschlossen 2026-11-29)

**Gebaut**

- Datenlayer: Server-Client für die Store API, eigene Domänentypen, Mapper (getestet gegen echte API-Antworten), Caching mit `"use cache"`
- Design-System-Komponenten in Tailwind: Icon, Logo, Button, Badge, Skeleton, Toast, Reveal, PhotoSlot, ProductImage, Marquee, BenefitList, QuantityStepper, WeightSelector, TasteProfile, FilterChip, SortSelect, ProductCard, CartDrawer u. a.
- Seiten: Startseite, Kategorien (Filter, Sortierung, Paginierung, mobiles Filter-Panel), Produktseite (Gewicht, Menge, Geschmacksprofil, „Passt gut zu“), Suche (Live-Vorschläge per Tastatur, Ergebnisseite), Warenkorb als Drawer, Service- und Rechtsseiten (Platzhalter), 404 und Fehlerseite
- Shopware-Seed erweitert: Badges (Tags), URL-Slugs (Zusatzfeld), Versandkosten 4,90 € unter 39 €, korrekte Sortierung der Eigenschaften

**Geprüft (Production-Build, `next start`)**

- Build grün, 64 Seiten vorgerendert (Partial Prerender), vorgerenderte Seiten ca. 20 ms
- Im echten Browser (headless Chrome) durchgespielt: Warenkorb (Hinzufügen, Toast, Menge, Versand 4,90 € → kostenlos ab 39 €, Neuladen behält Warenkorb, Entfernen, Escape), Produktseite (Gewicht per Klick und Pfeiltaste, Menge), Filter und Zurücksetzen, Sortierung, Live-Suche mit Tastatur, mobiles Menü und Filter-Panel; keine Konsolenfehler
- Hell und Dunkel, Desktop (1280 px) und mobil (390 px, ohne horizontalen Überlauf)
- 15 Storefront-Unit-Tests, 19 Seed-Unit-Tests, 26 Store-API-Tests grün; `pnpm check` grün

**Offen:** siehe Backlog

## Phase 3 – KI-Kaufberater (abgeschlossen 2026-11-30)

**Gebaut**

- Postgres mit pgvector (Docker, nur localhost), Migrationen
- Gemeinsames Paket `@tidenbohne/catalog` (Typen, Mapper, Advisor-Vertrag)
- Advisor-Service (Hono): Katalog-Sync mit lokalen Embeddings (stündlich + `pnpm advisor:sync`), Filter-Erkennung per LLM (Claude Haiku 5.5) und Regeln, SQL- und Vektorsuche, Lockerung weicher Vorlieben, Antwort mit Wächter, ehrliche Absage mit Alternativen, ausverkaufte Produkte ehrlich benannt; Zugriff per Secret, Validierung, Rate-Limit
- Storefront: Berater im Hero mit Tipp-Karte, Chat (Panel/Vollbild) mit Empfehlungskarten und „In den Korb“, schwebender Button, Hinweisboxen in Kategorie und Produktseite, KI-Kennzeichnung; Proxy-Route `/api/berater`, Verlauf nur im Browser
- Eval-Set (22 Fragen, regelbasiert geprüft), `--recheck` ohne Kosten

**Geprüft**

- 30 Advisor-Tests, 7 Katalog-Tests, 8 Storefront-Tests, 19 Seed-Tests grün; `pnpm check` grün
- Eval mit echtem LLM: 22/22 bestanden (Ø 3,2 s pro Frage, letzter Lauf 2026-11-30), alle Antworten zusätzlich gegengelesen; fünf Eval-Läufe, zusammen ca. 10–12 Cent
- Im Browser (headless Chrome): Frage im Hero, Empfehlungen, „In den Korb“ aus dem Chat landet im Shopware-Warenkorb, Nachfrage, Verlauf über Navigation, „Neues Gespräch“, Launcher-Logik (nicht über dem Hero, nicht auf der Kasse), Fehlerfall ohne Advisor, mobil im Vollbild; keine Konsolenfehler

## Phase 4 – Qualität und Launch (abgeschlossen 2026-11-30)

Live: https://tidenbohne.nowroosi.com (Shopware-Admin: https://tidenbohne-admin.nowroosi.com/admin)

**Gebaut**

- E2E- und Barrierefreiheits-Tests (Playwright, axe) gegen den Produktions-Build, Desktop und Mobil
- SEO: Titel-Template, Canonical-Links, Open Graph mit Vorschaubild, JSON-LD (Product, Breadcrumb, WebSite), Sitemap, robots.txt
- Sicherheit: CSP und Security-Header, Rate-Limit-Schlüssel aus `CF-Connecting-IP`, Tageslimit für den Berater, Secret-Scan der Historie
- Performance: Logo-Pfade gerundet (Startseite 153 → 77 KB gepackt, TBT 1.220 → 30 ms)
- Echter Gast-Checkout über die Store API (Vorkasse, Bestätigung), Demo-Hinweis mit Beispieldaten, Löschung nach 24 h
- Demo-Kennzeichnung in Footer und Rechtstexten, Datenschutz-Entwurf (Hosting, Cloudflare, Cookies, Checkout, Berater)
- Produktions-Setup: Shopware-Projekt `shop/` (offizielles Image, headless), Images für Storefront, Advisor und Tools, `infra/prod/compose.yml` hinter Cloudflare Tunnel ohne veröffentlichte Ports, `pnpm shopware:bootstrap`
- Öffentliches Repository, CI (Checks, E2E gegen eingerichtete Shopware, Images nach GHCR) und Deploy auf den Server mit festem Commit-Tag; Erstinstallation automatisch
- Berater folgt Katalogänderungen innerhalb einer Minute (Fingerabdruck statt Webhook, Entscheidung 034); Shopware Services abgeschaltet
- Doku: `docs/deployment.md`, README mit Live-Link, Entscheidungen 026–034

**Geprüft**

- Lokaler Probelauf des kompletten Produktions-Stacks: 204/204 E2E-Durchläufe, ca. 1,2 GB RAM; fand zwei Fehler vor dem Server (Theme-Compile im Update, gecachte Installations-IDs in der Kasse)
- Gegen den Live-Shop: 53/53 E2E-Tests (nachdem Cloudflare Web Analytics für die Tidenbohne-Adressen abgeschaltet war, dessen Skript die CSP blockierte)
- Live gefunden und behoben: Seitenzahl jenseits der letzten Seite führte zu einem Serverfehler
- Lighthouse mobil: Barrierefreiheit, Best Practices, SEO 100; Performance 90 simuliert, 100 mit echter Drosselung
- Server: 9 Container gesund, ca. 1,25 GB RAM, die anderen Projekte unverändert

## Backlog (bewusst verschoben, nicht vergessen)

Vereinbart beim Plan für Phase 2 (2026-11-29). Vor jeder Phase prüfen, was davon dran ist.

| Punkt                                                                                                 | Stand                                                                                                                                                                                                                                                                                                              | Wann               |
| ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------ |
| Kaufberater im Hero (`AdvisorHero`), `AdvisorLauncher`, Chat                                          | erledigt in Phase 3                                                                                                                                                                                                                                                                                                | –                  |
| Bewertungen (`Rating`, `ReviewCard`, Abschnitt Startseite)                                            | ausgeblendet, bis echte Bewertungen in Shopware existieren                                                                                                                                                                                                                                                         | offen              |
| Mahlgrad auf der Produktseite                                                                         | weggelassen (wäre zweite Varianten-Dimension)                                                                                                                                                                                                                                                                      | offen              |
| „Körper“ im Geschmacksprofil                                                                          | weggelassen, nur Säure und Röstung                                                                                                                                                                                                                                                                                 | wenn Daten da sind |
| Mobile Schriftgrößen                                                                                  | erledigt: Werte aus dem Komponenten-Stylesheet des Design Systems übernommen (als Tokens im Design System wäre es noch sauberer)                                                                                                                                                                                   | –                  |
| Merkliste, Kundenkonto                                                                                | Icons im Header ausgeblendet                                                                                                                                                                                                                                                                                       | offen              |
| Checkout                                                                                              | erledigt in Phase 4: echter Gast-Checkout (Vorkasse), Demo-Bestellungen nach 24 h gelöscht                                                                                                                                                                                                                         | –                  |
| Newsletter                                                                                            | nur Oberfläche, kein Versand                                                                                                                                                                                                                                                                                       | offen              |
| Über uns, Blog, Nachhaltigkeit                                                                        | nicht in der Navigation                                                                                                                                                                                                                                                                                            | offen              |
| Rechtstexte (Impressum, Datenschutz, AGB, Widerruf)                                                   | erledigt: Demo-Kennzeichnung, Datenschutz-Entwurf, Impressum verlinkt auf https://nowroosi.com/impressum                                                                                                                                                                                                           | –                  |
| Produktbilder und Fotos                                                                               | bewusst nicht: Platzhalter (`ProductImage`, `PhotoSlot`) bleiben für die Demo                                                                                                                                                                                                                                      | –                  |
| Eval-Lauf mit den zwei zuletzt ergänzten Regeln (Fall „Unter 15 €“, Karte zu jedem genannten Produkt) | erledigt: 22/22 bestanden                                                                                                                                                                                                                                                                                          | –                  |
| Sync per Shopware-Webhook statt stündlich                                                             | erledigt anders: Fingerabdruck jede Minute (Entscheidung 034)                                                                                                                                                                                                                                                      | –                  |
| Datenschutz für den Kaufberater: Anthropic als Auftragsverarbeiter (AVV)                              | erledigt im Code: direkte API, Datenschutzerklärung nennt DPA, Standardvertragsklauseln, kein Training; E-Mail, Telefon, IBAN werden vor dem Senden entfernt (Entscheidung 035). Vor echtem Betrieb: kommerzielle Bedingungen in der Console bestätigen, DPA ablegen, Verarbeitungsverzeichnis, rechtliche Prüfung | vor echtem Betrieb |
| Deployment des Advisors                                                                               | erledigt in Phase 4 (Volume für das Modell, 1 GB Limit, ca. 550 MB genutzt)                                                                                                                                                                                                                                        | –                  |
| Streaming der Berater-Antworten                                                                       | bewusst nicht (Wächter prüft vor der Anzeige), Ø 3,2 s                                                                                                                                                                                                                                                             | optional           |
| Docker-Actions auf Versionen für Node 24 heben                                                        | erledigt: alle Actions auf ihren Node-24-Versionen, keine Warnungen mehr                                                                                                                                                                                                                                           | –                  |
| Live-Smoke-Test mit E2E nach jedem Deploy                                                             | Deploy prüft nur die Startseite                                                                                                                                                                                                                                                                                    | optional           |
