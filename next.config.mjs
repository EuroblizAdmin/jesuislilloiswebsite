/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // Include content files in Vercel's output file tracing
  outputFileTracingIncludes: {
    '/*': ['./content/**/*'],
  },
}

export default nextConfig
