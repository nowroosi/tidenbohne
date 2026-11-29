# Fortschritt

| Phase | Thema               | Status        |
| ----- | ------------------- | ------------- |
| 0     | Setup               | abgeschlossen |
| 1     | Shopware            | abgeschlossen |
| 2     | Storefront          | offen         |
| 3     | KI-Kaufberater      | offen         |
| 4     | Qualität und Launch | offen         |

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
