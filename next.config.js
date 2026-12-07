/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.NODE_ENV === 'development' ? '.next-dev' : '.next',
  devIndicators: false,
  experimental: {
    // Client router cache for dynamic pages: revisiting a page within
    // 30s reuses its shell instantly instead of waiting for a server
    // roundtrip. Page data itself still comes from the client cache
    // in lib/api-cache.mjs with its own TTL and invalidation.
    staleTimes: {
      dynamic: 30,
    },
  },
  images: { unoptimized: true },
  async headers() {
    const securityHeaders = [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      ...(process.env.NODE_ENV === 'production'
        ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }]
        : []),
    ];

    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default nextConfig;
