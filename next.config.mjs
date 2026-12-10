export const BASE_PATH = '/markets';

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  basePath: BASE_PATH,
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  experimental: {
    optimizePackageImports: ['@base-ui/react', 'radix-ui', 'lucide-react', 'recharts'],
  },
};

export default nextConfig;
