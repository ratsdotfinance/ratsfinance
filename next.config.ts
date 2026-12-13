import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server bundle for the Docker image (see Dockerfile).
  output: "standalone",
  // The only image is the small logo; skipping the optimizer keeps sharp out of the container.
  images: { unoptimized: true },
  cacheComponents: true,
  async rewrites() {
    return [{ source: "/frenzy", destination: "/frenzy/index.html" }];
  },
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
