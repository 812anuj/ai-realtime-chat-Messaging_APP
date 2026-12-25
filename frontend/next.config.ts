
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */

  // Allow access from your local network IP
  allowedDevOrigins: ["192.168.0.154"],

  experimental: {
    agentFeedback: true,
  },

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
