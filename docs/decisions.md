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
