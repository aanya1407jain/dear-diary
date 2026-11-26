import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every page is rendered per request: the CSP nonce and the auth cookie
  // both need it, so we don't use Cache Components / static prerendering.
  poweredByHeader: false,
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
