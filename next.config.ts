import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "img.spoonacular.com",
        port: "",
        pathname: "/**", // allows any path under this hostname
      },
    ],
  },
  // stop `next dev` from generating AGENTS.md
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
