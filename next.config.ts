
import type {NextConfig} from 'next';

const pwaOptions = require('./pwa-options');
const withPWA = require('@ducanh2912/next-pwa').default;

const nextConfig: NextConfig = {
  /* config options here */
  serverExternalPackages: ['bcrypt'],
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [],
  },
};

// Only apply PWA plugin for production builds
const finalConfig = process.env.NODE_ENV === 'production' ? withPWA(pwaOptions)(nextConfig) : nextConfig;

export default finalConfig;
