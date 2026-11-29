import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Do not generate AGENTS.md on `next dev` (project rule: no tool-specific files).
  agentRules: false,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
