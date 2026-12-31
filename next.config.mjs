import os from 'node:os';

const localDevOrigins = [...new Set(Object.values(os.networkInterfaces())
  .flat()
  .filter((address) => address?.family === 'IPv4' && !address.internal)
  .map((address) => address.address))];

/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: localDevOrigins,
  reactStrictMode: true,
  poweredByHeader: false,
  // node:sqlite is a runtime builtin; keep it out of the bundler graph.
  serverExternalPackages: ['node:sqlite'],
  images: {
    // AVIF primary, WebP fallback — section 6.
    formats: ['image/avif', 'image/webp'],
    // srcset widths from section 6, plus the sizes the grid actually requests.
    imageSizes: [48, 96, 320, 480, 640],
    deviceSizes: [640, 750, 960, 1080, 1280, 1600, 1920],
    qualities: [55, 70],
  },
};

export default nextConfig;
