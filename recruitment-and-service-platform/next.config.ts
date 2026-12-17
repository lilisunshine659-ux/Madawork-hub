import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The preview runs behind the platform HTTPS gateway (and a reverse proxy
  // in production). Allow Server Actions from the preview hostnames so the
  // CSRF origin check does not abort admin/member form submissions.
  experimental: {
    serverActions: {
      allowedOrigins: ["*.e2b.app", "*.e2b.dev", "localhost:3000"],
    },
  },
};

export default nextConfig;
