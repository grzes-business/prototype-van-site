import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server bundle for the Docker image (see Dockerfile).
  output: "standalone",
  experimental: {
    serverActions: {
      // Only needed behind a proxy that doesn't forward the public host (see README). Read at build time.
      allowedOrigins: process.env.SERVER_ACTIONS_ALLOWED_ORIGINS?.split(",").map((host) => host.trim()).filter(Boolean),
    },
  },
};

export default nextConfig;
