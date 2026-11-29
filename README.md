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

| Package       | Description                                                                 |
| ------------- | --------------------------------------------------------------------------- |
| `storefront/` | Next.js (App Router, TypeScript, Tailwind CSS), Shopware Store API client   |
| `advisor/`    | Node.js/TypeScript service: product sync, embeddings, retrieval, LLM answer |
| `infra/`      | Docker Compose for Shopware and PostgreSQL/pgvector                         |
| `docs/`       | Design system, progress, architecture decisions                             |

## Getting started

Requirements: Node.js 24, pnpm 9, Docker.

```bash
pnpm install
cp .env.example .env
cp storefront/.env.example storefront/.env.local
pnpm dev
```

- Storefront: http://localhost:3000
- Advisor health check: http://localhost:4000/health

Shopware setup follows in phase 1 (see `infra/README.md`).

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

- [Design system](docs/design-system.md)
- [Architecture decisions](docs/decisions.md)
- [Progress](docs/progress.md)

## License

Copyright © 2026 Ehsan Nowroosi. All rights reserved. See [LICENSE](LICENSE).
