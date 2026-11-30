# Tidenbohne

Headless e-commerce demo for **Tidenbohne**, a fictional coffee roastery from Hamburg: a Shopware 6 backend, a Next.js storefront and an AI shopping advisor ("Frag die Tidenbohne") that answers customer questions using only real products from the shop.

> **Status:** Work in progress. See [docs/progress.md](docs/progress.md).

## Architecture

```
┌──────────────────┐     Store API      ┌──────────────────┐
│  storefront/     │ ─────────────────▶ │  Shopware 6      │
│  Next.js 16      │                    │  (dockware)      │
│  App Router      │                    └────────┬─────────┘
│                  │                             │ product sync
│                  │   advisor API      ┌────────▼─────────┐
│                  │ ─────────────────▶ │  advisor/        │
└──────────────────┘                    │  RAG service     │
                                        │  PostgreSQL +    │
                                        │  pgvector        │
                                        └──────────────────┘
```

| Package           | Description                                                                 |
| ----------------- | --------------------------------------------------------------------------- |
| `storefront/`     | Next.js (App Router, TypeScript, Tailwind CSS), Shopware Store API client   |
| `advisor/`        | Node.js/TypeScript service: product sync, embeddings, retrieval, LLM answer |
| `infra/`          | Docker Compose for Shopware and PostgreSQL/pgvector                         |
| `tools/shopware/` | Catalog seed (Admin Sync API) and Store API tests                           |
| `docs/`           | Design system, progress, architecture decisions                             |

## Getting started

Requirements: Node.js 24, pnpm 9, Docker.

```bash
pnpm install
cp .env.example .env
cp storefront/.env.example storefront/.env.local
pnpm dev
```

- Storefront: http://localhost:3100
- Advisor health check: http://localhost:4000/health

Shopping advisor (needs `LLM_API_KEY`, an Anthropic API key, in `.env`):

```bash
pnpm advisor:sync     # index the catalog (embeddings run locally)
pnpm advisor:eval     # 22 test questions against the real LLM (~2 cents)
```

How it works: the LLM extracts hard filters from the question (structured output, values from the catalog), PostgreSQL/pgvector finds matching available products, the LLM picks and explains, and a guard lets only found products through. See `docs/decisions.md` (019–025).

Shopware (http://localhost:8090/admin):

```bash
pnpm infra:up         # start Shopware 6.7 (dockware)
# create the headless sales channel + integration: docs/shopware-setup.md
pnpm shopware:remove-demo-data -- --apply   # remove dockware demo data
pnpm shopware:seed    # import 40 products, categories and properties
pnpm shopware:test    # Store API tests against the running instance
```

## Scripts

| Command          | Description                       |
| ---------------- | --------------------------------- |
| `pnpm dev`       | Run storefront and advisor        |
| `pnpm build`     | Build all packages                |
| `pnpm lint`      | Lint all packages                 |
| `pnpm typecheck` | Type-check all packages           |
| `pnpm format`    | Format with Prettier              |
| `pnpm check`     | Format check, lint and type check |

## Documentation

- [Shopware setup](docs/shopware-setup.md)
- [Catalog](docs/catalog.md)
- [Design system](docs/design-system.md)
- [Architecture decisions](docs/decisions.md)
- [Progress](docs/progress.md)

## License

Copyright © 2026 Ehsan Nowroosi. All rights reserved. See [LICENSE](LICENSE).
