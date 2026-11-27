/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      {
        source: '/socket.io/:path*',
        destination: `${process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:4000'}/socket.io/:path*`,
      },
    ];
  },
};

module.exports = nextConfig;
