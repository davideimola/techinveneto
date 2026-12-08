import type { NextConfig } from "next";

// Every page is generated at build from the repository (ADR-0001).
const nextConfig: NextConfig = {
  reactStrictMode: true,
  // One address for every page: the Vercel preview host sends visitors and search engines to
  // the canonical one (src/lib/site.ts).
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "techinveneto.vercel.app" }],
        destination: "https://www.techinveneto.it/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
