import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.discordapp.com",
      },
    ],
  },
  async redirects() {
    return [
      {
        source: "/admin/applications",
        destination: "/staff/review",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
