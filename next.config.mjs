/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: {
    // ESLint is not part of this prototype's dependency set.
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
