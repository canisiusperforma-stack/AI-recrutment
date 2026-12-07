import type { NextConfig } from "next";

// `standalone` est activé uniquement pendant le build Docker (voir frontend/Dockerfile).
// En local, `next start` reste utilisable sans avertissement.
const standalone = process.env.NEXT_OUTPUT === "standalone";

const nextConfig: NextConfig = {
  ...(standalone ? { output: "standalone" as const } : {}),
  cacheComponents: true,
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
