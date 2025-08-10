import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  serverExternalPackages: ['puppeteer-core', '@sparticuz/chromium'],
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
// next.config.js
