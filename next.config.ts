import type { NextConfig } from "next";

const isGithubPages = process.env.GITHUB_PAGES === "1";
const rawBasePath = (process.env.NEXT_PUBLIC_BASE_PATH || "")
  .trim()
  .replace(/\/+$/, "");
const basePath =
  rawBasePath && !rawBasePath.startsWith("/")
    ? `/${rawBasePath}`
    : rawBasePath || undefined;

const nextConfig: NextConfig = {
  output: isGithubPages ? "export" : "standalone",
  ...(isGithubPages
    ? {
        trailingSlash: true,
        ...(basePath ? { basePath } : {}),
      }
    : {}),
  images: {
    unoptimized: true,
  },
  reactStrictMode: true,
};

export default nextConfig;
