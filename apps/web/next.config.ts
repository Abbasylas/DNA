import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@organism/engine'],
  turbopack: {
    rules: { '*.css': { loaders: ['@tailwindcss/turbopack'] } },
  },
};

export default nextConfig;
