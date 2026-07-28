/** @type {import('next').NextConfig} */
const nextConfig = {
  // "standalone" produces a self-contained server build that is ideal for
  // Azure App Service (Node runtime) — it bundles only the files needed to run.
  output: "standalone",
  reactStrictMode: true,
  async headers() {
    return [
      {
        // Ensure the service worker is always revalidated so PWA updates land.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;