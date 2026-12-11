/** @type {import('next').NextConfig} */
// Explicitly isolated qualification environment; never force production flags.
const isolatedHostedIdentity = process.env.VERCEL_ENV === "preview" &&
  process.env.NEXT_PUBLIC_SUPABASE_URL === "https://ofqqrryamslxoqkklraw.supabase.co";
const nextConfig = {
  ...(isolatedHostedIdentity ? { env: {
    NEXT_PUBLIC_JOBLY_MANAGED_ACTIVATION_ENABLED: "true",
    NEXT_PUBLIC_JOBLY_RECOVERY_CODE_ENABLED: "true",
  } } : {}),
  reactStrictMode: true,
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  // Keep native PDF parsing dependencies out of the webpack bundle.
  // @napi-rs/canvas contains platform-specific .node binaries that must
  // be loaded by Node at runtime, not parsed by webpack during next build.
  // ExcelJS uses Node ZIP streams; do not bundle optional S3 adapters.
  serverExternalPackages: ["pdf-parse", "@napi-rs/canvas", "exceljs"],
  outputFileTracingIncludes: {
    "/api/jia/timed-voice": ["./runtime/jia-voice/**/*"],
    "/api/jia/extension/download": ["./apps/jia-chrome-extension/**/*"],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=(self)" },
        ],
      },
      ...["/shared/analytics/:token", "/public/recruitment-listing/:token", "/cv/share/:token"].map(source => ({
        source,
        headers: [
          { key: "Cache-Control", value: "private, no-store, max-age=0, must-revalidate" },
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      })),
      {
        source: "/api/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store, max-age=0, must-revalidate" },
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
        ],
      },
    ];
  },
};

export default nextConfig;
