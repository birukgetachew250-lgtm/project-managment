
import type {NextConfig} from 'next';

const withPWA = require('@ducanh2912/next-pwa').default({
  dest: 'public',
  disable: process.env.NODE_ENV === 'development',
});

const nextConfig: NextConfig = {
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [],
  },
  experimental: {
    allowedDevOrigins: [
        "https://6000-firebase-studio-1765632566188.cluster-fbfjltn375c6wqxlhoehbz44sk.cloudworkstations.dev"
    ]
  }
};

export default withPWA(nextConfig);
