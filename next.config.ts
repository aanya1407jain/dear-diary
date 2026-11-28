import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every page is rendered per request: the CSP nonce and the auth cookie
  // both need it, so we don't use Cache Components / static prerendering.
  poweredByHeader: false,
  // Dev only: lets a second local address act as a second device when testing sync.
  allowedDevOrigins: ["127.0.0.1"],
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
