-- Product index for the shopping advisor: one row per shop product (parent),
-- hard-filter columns plus the embedding of a descriptive text.
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE products (
  id              text PRIMARY KEY,
  product_number  text NOT NULL,
  slug            text NOT NULL,
  name            text NOT NULL,
  kind            text NOT NULL CHECK (kind IN ('coffee', 'bundle', 'accessory')),
  -- Cheapest price (coffee: 250 g), gross EUR
  price           numeric(10, 2) NOT NULL,
  available       boolean NOT NULL,
  decaf           boolean NOT NULL DEFAULT false,
  roast_level     text,
  acidity         text,
  brewing         text[] NOT NULL DEFAULT '{}',
  origin          text[] NOT NULL DEFAULT '{}',
  flavor          text[] NOT NULL DEFAULT '{}',
  -- ProductSummary as returned to the storefront (cards in the chat)
  summary         jsonb NOT NULL,
  -- Text that was embedded, and its hash (re-embed only on change)
  document        text NOT NULL,
  content_hash    text NOT NULL,
  embedding       vector(384) NOT NULL,
  embedding_model text NOT NULL,
  synced_at       timestamptz NOT NULL DEFAULT now()
);

-- Approximate nearest neighbour search by cosine distance.
CREATE INDEX products_embedding_hnsw ON products USING hnsw (embedding vector_cosine_ops);
CREATE INDEX products_kind_available ON products (kind, available);
