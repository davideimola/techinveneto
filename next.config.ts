import type { NextConfig } from "next";

// Every page is generated at build from the repository (ADR-0001); nothing else to configure.
const nextConfig: NextConfig = {
  reactStrictMode: true,
};

export default nextConfig;
