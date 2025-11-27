import type { NextConfig } from "next";

// Get basePath from environment variable, default to empty string
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  // Enable static export for GitHub Pages
  output: process.env.NEXT_EXPORT === "true" ? "export" : undefined,
  images: { unoptimized: true },
  
  // Set basePath for GitHub Pages (empty for username.github.io, /repo-name for others)
  basePath: basePath,
  
  // Trailing slash is required for GitHub Pages
  trailingSlash: true,
  
  // Headers are not supported in static export, but we keep it for non-export builds
  // For static export, these headers should be set via meta tags or server configuration
  ...(process.env.NEXT_EXPORT !== "true" && {
    headers() {
      // Required by FHEVM
      return Promise.resolve([
        {
          source: "/:path*",
          headers: [
            { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
            { key: "Cross-Origin-Embedder-Policy", value: "require-corp" },
          ],
        },
        {
          source: "/:path*.wasm",
          headers: [
            { key: "Content-Type", value: "application/wasm" },
            { key: "Cross-Origin-Embedder-Policy", value: "require-corp" },
          ],
        },
      ]);
    }
  }),
};

export default nextConfig;

