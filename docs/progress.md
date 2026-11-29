# Fortschritt

| Phase | Thema               | Status        |
| ----- | ------------------- | ------------- |
| 0     | Setup               | abgeschlossen |
| 1     | Shopware            | in Arbeit     |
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
