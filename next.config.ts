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
  agentRules: false, // stop `next dev` from generating AGENTS.md
};

export default nextConfig;
