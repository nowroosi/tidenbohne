# Tidenbohne

Headless e-commerce demo for **Tidenbohne**, a fictional coffee roastery from Hamburg: Shopware 6 as the commerce backend, a Next.js storefront on its Store API, and an AI shopping advisor ("Frag die Tidenbohne") that answers customer questions using only real products from the shop.

**Live:** [tidenbohne.nowroosi.com](https://tidenbohne.nowroosi.com) · a demo: orders work end to end in Shopware, but nothing is charged or shipped, and demo orders are deleted after 24 hours.

![Tidenbohne: storefront and advisor chat](docs/media/cover.png)

## What it does

- **Headless Shopware 6.7** on the official Docker image: admin and Store API only, 40 products with weight variants and properties, plus clearly labeled example reviews, from an idempotent seed with stable IDs.
- **Next.js 16 storefront** (App Router, Cache Components): prerendered category and product pages, URL-based filters that work without JavaScript, cart and guest checkout (address, shipping, prepayment, confirmation) entirely through the Store API. Every color, size and spacing is a design-system token, light and dark.
- **Shopping advisor that cannot make things up:** an LLM turns the question into hard filters and soft preferences, PostgreSQL with pgvector finds matching products in stock (embeddings computed locally), the LLM picks and explains, and a guard in code lets through only products the search actually found. Honest refusals with alternatives when nothing fits. Measured with an eval set of 22 questions (22/22, about 3.2 s per answer).

| Advisor chat                                      | Mobile                                 |
| ------------------------------------------------- | -------------------------------------- |
| ![Advisor recommendation](docs/media/advisor.png) | ![Mobile views](docs/media/mobile.png) |

## Architecture

```
Internet ──▶ Cloudflare ──tunnel──▶ cloudflared ─┬─▶ storefront (Next.js) ──▶ shop-web (Shopware Store API)
                                                 │                        └─▶ advisor ──▶ LLM API
                                                 └─▶ shop-web (Shopware admin)      │
                                                                                    └─▶ PostgreSQL + pgvector
```

The browser only ever talks to the storefront. The storefront calls Shopware and the advisor server-side; the advisor keeps its index in sync with the catalog (change check every minute, full sync on change).

| Package             | Description                                                                          |
| ------------------- | ------------------------------------------------------------------------------------ |
| `storefront/`       | Next.js storefront (TypeScript, Tailwind CSS 4), Store API client, Playwright tests  |
| `advisor/`          | RAG service: catalog sync, local embeddings, retrieval, LLM answer, eval set         |
| `packages/catalog/` | Shared catalog types, Store API mappers and the storefront–advisor contract          |
| `shop/`             | Shopware project for the production image (headless, official FrankenPHP base image) |
| `tools/shopware/`   | Bootstrap, catalog seed, demo order cleanup, Store API tests                         |
| `infra/`            | Local Docker Compose (dockware, pgvector) and `infra/prod/` for the server           |
| `docs/`             | Design system, decisions, deployment, progress                                       |

## Quality

- 53 end-to-end tests with Playwright on desktop and mobile, against the production build and a Shopware set up like production; accessibility checks with axe (WCAG 2.1 AA) on every page type and open dialog
- Lighthouse (mobile): 100 for accessibility, best practices and SEO; structured data, sitemap, canonical URLs
- Content Security Policy and security headers, rate limits and a daily cost cap for the advisor
- CI on every push; on `main` it builds the images, deploys to the server pinned to the commit and smoke-tests the live site

## Getting started

Requirements: Node.js 24, pnpm 9, Docker.

```bash
pnpm install
cp .env.example .env
cp storefront/.env.example storefront/.env.local
pnpm infra:up                     # Shopware 6.7 (dockware) and PostgreSQL/pgvector
SHOPWARE_ADMIN_PASSWORD=shopware pnpm shopware:bootstrap -- --env-file=../../.env --env-file=../../storefront/.env.local
pnpm shopware:remove-demo-data -- --apply
pnpm shopware:seed                # 40 products, categories and properties
pnpm dev                          # storefront and advisor
```

- Storefront: http://localhost:3100
- Shopware admin: http://localhost:8090/admin (`admin` / `shopware`)
- Advisor health check: http://localhost:4000/health

The advisor needs `LLM_API_KEY` (an Anthropic API key) in `.env`; embeddings run locally. Details: [docs/shopware-setup.md](docs/shopware-setup.md).

## Scripts

| Command                        | Description                                                  |
| ------------------------------ | ------------------------------------------------------------ |
| `pnpm dev`                     | Run storefront and advisor                                   |
| `pnpm check`                   | Format check, lint and type check                            |
| `pnpm test`                    | Unit tests in all packages                                   |
| `pnpm test:e2e`                | Playwright and axe against the production build (port 3200)  |
| `pnpm build`                   | Build all packages                                           |
| `pnpm shopware:bootstrap`      | Sales channel and API integration in a fresh Shopware        |
| `pnpm shopware:seed`           | Import the catalog (idempotent)                              |
| `pnpm shopware:cleanup-orders` | Delete demo orders older than 24 hours (dry run by default)  |
| `pnpm advisor:sync`            | Index the catalog for the advisor                            |
| `pnpm advisor:eval`            | 22 test questions against the real LLM (costs about 2 cents) |

## Documentation

- [Deployment and pipeline](docs/deployment.md)
- [Architecture decisions](docs/decisions.md)
- [Design system](docs/design-system.md)
- [Shopware setup](docs/shopware-setup.md) · [Catalog](docs/catalog.md)
- [Progress](docs/progress.md)

## License

Copyright © 2026 Ehsan Nowroosi. All rights reserved. See [LICENSE](LICENSE).
