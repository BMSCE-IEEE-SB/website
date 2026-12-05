import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dev only: let phones/laptops on the same Wi-Fi load the dev server by its LAN IP.
  allowedDevOrigins: ['10.*.*.*', '192.168.*.*', '172.*.*.*'],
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
      // IEEEXtreme 20.0 team registration is closed; old links and emails land on the member portal.
      {
        source: '/ieeextreme/register',
        destination: '/account',
        permanent: false,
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
