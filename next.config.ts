import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ['192.168.0.105', 'localhost', '127.0.0.1'],
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      ],
    }];
  },
  async rewrites() {
    return {
      beforeFiles: [
        { source: '/ieee-week', destination: '/ieee-week-landing.html' },
        { source: '/ieee-week/', destination: '/ieee-week-landing.html' },
      ],
    };
  },
  async redirects() {
    return [
      {
        source: '/chapters/pes',
        destination: '/chapters/pes-sc',
        permanent: true,
      },
      {
        source: '/chapters/sc',
        destination: '/chapters/pes-sc',
        permanent: true,
      },
      {
        source: '/chapters/pels',
        destination: '/chapters/pels-ies',
        permanent: true,
      },
      {
        source: '/xtreme',
        destination: '/ieeextreme',
        permanent: true,
      },
      {
        source: '/xtreme/:path*',
        destination: '/ieeextreme/:path*',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
