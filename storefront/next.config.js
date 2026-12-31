const checkEnvVariables = require("./check-env-variables")

checkEnvVariables()

/**
 * @type {import('next').NextConfig}
 */
const backendHost = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "https://api.cardle.lk"
// Search isn't launched: only allow its host when the feature is on.
const searchHost = process.env.NEXT_PUBLIC_FEATURE_SEARCH_ENABLED ? process.env.NEXT_PUBLIC_SEARCH_ENDPOINT || "" : ""

// Report-only: browsers log violations to the console but block nothing.
// Review the console on dev.cardle.lk across browse, cart and checkout, add any
// legitimate source that shows up, then switch the header key to
// "Content-Security-Policy" to enforce.
const cspReportOnly = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://connect.facebook.net https://www.googletagmanager.com https://analytics.tiktok.com https://js.stripe.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  `img-src 'self' data: blob: https://media.cardle.lk https://images.unsplash.com https://www.facebook.com https://www.google-analytics.com https://www.googletagmanager.com ${backendHost}`,
  `connect-src 'self' ${backendHost} ${searchHost} https://www.facebook.com https://connect.facebook.net https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://stats.g.doubleclick.net https://analytics.tiktok.com https://*.tiktokw.us https://*.tiktok.com https://api.stripe.com`,
  "frame-src 'self' https://js.stripe.com https://hooks.stripe.com https://www.facebook.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ")

const nextConfig = {
  reactStrictMode: true,
  // Smaller responses: gzip on (default), no X-Powered-By header.
  poweredByHeader: false,
  // Next 15 streams generateMetadata output into <body> for most user agents,
  // so product/category/blog pages shipped without <title>/<meta
  // name="description"> in <head> (seen live, even for Googlebot). Treat every
  // client as "HTML-limited" so metadata is always rendered in <head>.
  htmlLimitedBots: /.*/,
  experimental: {
    // Only bundle the @medusajs/ui / icons components a page actually uses,
    // instead of the whole library (it was one ~640KB chunk on mobile).
    optimizePackageImports: ["@medusajs/ui", "@medusajs/icons"],
  },
  eslint: {
    ignoreDuringBuilds: false,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  images: {
    // Was unoptimized:true — Next.js was serving every product photo (raw
    // ~1638x2048 uploads from the Medusa media bucket) at full resolution
    // and original format with no resizing/WebP-AVIF conversion, even
    // though the components already use next/image with a `sizes` prop.
    // This is what the "~6.2MB of oversized images" Lighthouse finding
    // was actually pointing at — flipping it on lets Next's built-in
    // optimizer do the resize/reformat work it was already set up for.
    formats: ["image/avif", "image/webp"],
    // Optimised images are cached for 7 days on the VPS and in the browser.
    // Product/CMS uploads get unique file names, so a changed image is a new
    // URL and never served stale.
    minimumCacheTTL: 604800,
    remotePatterns: [
      ...(process.env.NODE_ENV !== "production"
        ? [{ protocol: "http", hostname: "localhost" }]
        : []),
      ...(process.env.NEXT_PUBLIC_BASE_URL
        ? [{ // Note: needed to serve images from /public folder
            protocol: process.env.NEXT_PUBLIC_BASE_URL.startsWith("https") ? "https" : "http",
            hostname: process.env.NEXT_PUBLIC_BASE_URL.replace(/^https?:\/\//, ""),
          }]
        : []),
      ...(process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL
        ? [{ // Note: only needed when using local-file for product media
            protocol: process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL.startsWith("https") ? "https" : "http",
            hostname: process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL.replace(/^https?:\/\//, ""),
          }]
        : []),
      // Media bucket migration (bucket-uat-5fec.up.railway.app -> media.cardle.lk) is
      // finished and the old host is no longer allowed. Notes from the migration:
      // existing DB rows have the OLD host baked into their absolute image
      // URLs, so both hosts must stay allowed simultaneously through the
      // whole migration — switching NEXT_PUBLIC_MINIO_ENDPOINT alone made
      // the Next.js image optimizer 400 every pre-existing image the moment
      // the old host stopped being an allowed remotePattern. Hardcoded
      // (not just derived from the env var) so this doesn't silently regress
      // again the next time the env var changes.
      // TODO: remove "bucket-uat-5fec.up.railway.app" after 2026-10-01 once
      // the media.cardle.lk migration is confirmed stable.
      {
        protocol: "https",
        hostname: "media.cardle.lk",
      },
      ...(process.env.NEXT_PUBLIC_MINIO_ENDPOINT &&
      process.env.NEXT_PUBLIC_MINIO_ENDPOINT !== "bucket-uat-5fec.up.railway.app" &&
      process.env.NEXT_PUBLIC_MINIO_ENDPOINT !== "media.cardle.lk"
        ? [{ // Note: needed when using MinIO bucket storage for media (e.g. local dev pointing at a different endpoint)
            protocol: "https",
            hostname: process.env.NEXT_PUBLIC_MINIO_ENDPOINT,
          }]
        : []),
    ],
  },
  serverRuntimeConfig: {
    port: process.env.PORT || 3000
  },
  async redirects() {
    return [
      {
        // Home on www goes straight to the region page (one hop, not two).
        source: "/",
        has: [{ type: "host", value: "www.cardle.lk" }],
        destination: "https://cardle.lk/lk",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.cardle.lk" }],
        destination: "https://cardle.lk/:path*",
        permanent: true,
      },
    ]
  },
  async headers() {
    return [
      {
        // Baseline security headers on every response. A strict CSP is
        // deliberately left out until it has been tested against Stripe,
        // Meta Pixel and GA.
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Content-Security-Policy-Report-Only", value: cspReportOnly },
          // Dev/staging must never be indexed (NEXT_PUBLIC_BASE_URL host starts with dev.)
          ...(/\/\/(dev|staging)\./.test(process.env.NEXT_PUBLIC_BASE_URL || "")
            ? [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]
            : []),
        ],
      },
      {
        // Files in /public (logos, payment icons, OG images, fonts): cache in
        // the browser for a week, then refresh in the background. _next/static
        // is already immutable by default.
        source: "/:file((?!_next/).*\\.(?:png|jpg|jpeg|webp|avif|svg|ico|woff2?))",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, stale-while-revalidate=86400",
          },
        ],
      },
      {
        // Everything except _next/static, _next/image, and favicon.ico —
        // in particular every HTML document (the "/" region-redirect stub
        // included) must never be cached by Cloudflare or the browser, or a
        // stale pre-redirect / pre-deploy response gets served forever.
        source: "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|webp|avif|svg|ico|woff2?)$).*)",
        headers: [
          {
            // HTML is per-visitor (cart) and must be fresh after a deploy, so
            // the browser revalidates it every time and shared caches never
            // keep it. "no-cache" instead of "no-store" lets the browser's
            // back/forward cache work, so Back from a product is instant.
            key: "Cache-Control",
            value: "private, no-cache, must-revalidate",
          },
        ],
      },
    ]
  },
}

module.exports = nextConfig
