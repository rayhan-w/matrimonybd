import type { NextConfig } from "next";

const isCpanelBuild = process.env.CPANEL_BUILD === "1";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  ...(isCpanelBuild
    ? {
        experimental: {
          cpus: 1,
          memoryBasedWorkersCount: true,
          turbopackPluginRuntimeStrategy: "workerThreads",
        },
      }
    : {}),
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
