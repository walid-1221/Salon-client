import type { NextConfig } from "next";

// TEMPORARY migration bridge: /api/* groups not yet migrated to Route
// Handlers are proxied to the Express backend (filesystem Route
// Handlers take precedence over these rewrites). Remove each entry
// as its phase lands; remove all of them when migration completes.
const expressBackendUrl = (
  process.env.EXPRESS_BACKEND_URL || "http://localhost:8000"
).replace(/\/+$/, "");

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/appointments/:path*",
        destination: `${expressBackendUrl}/appointments/:path*`,
      },
      {
        source: "/api/payments/:path*",
        destination: `${expressBackendUrl}/payments/:path*`,
      },
      {
        source: "/api/users/:path*",
        destination: `${expressBackendUrl}/users/:path*`,
      },
      {
        source: "/api/admin/stats",
        destination: `${expressBackendUrl}/admin/stats`,
      },
      {
        source: "/api/admin/appointments/:path*",
        destination: `${expressBackendUrl}/admin/appointments/:path*`,
      },
      {
        source: "/api/admin/transactions/:path*",
        destination: `${expressBackendUrl}/admin/transactions/:path*`,
      },
      {
        source: "/api/admin/users/:path*",
        destination: `${expressBackendUrl}/admin/users/:path*`,
      },
      {
        source: "/api/reviews",
        destination: `${expressBackendUrl}/reviews`,
      },
      {
        source: "/api/booking-packages",
        destination: `${expressBackendUrl}/booking-packages`,
      },
      {
        source: "/api/bookings",
        destination: `${expressBackendUrl}/bookings`,
      },
    ];
  },
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "i.imgbb.com",
      },
      {
        protocol: "https",
        hostname: "i.imgur.com",
      },
    ],
  },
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
