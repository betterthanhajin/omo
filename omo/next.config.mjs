/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [{ source: "/", destination: "/capsule/index.html" }];
  },
};

export default nextConfig;
