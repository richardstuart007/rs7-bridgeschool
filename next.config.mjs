/** @type {import('next').NextConfig} */
const config = {
  transpilePackages: ['rs7-shared'],
  cacheComponents: false,
  allowedDevOrigins: ['192.168.1.23'],
  env: {
    CUSTOM_ENV: process.env.CUSTOM_ENV,
    POSTGRES_URL: process.env.POSTGRES_URL
  },

  // Your existing redirects configuration
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [
          {
            type: 'host',
            value: 'nextjs-bridgeschool.vercel.app'
          }
        ],
        destination: 'https://next-bridgeschool.vercel.app/:path*',
        permanent: true
      },
      {
        source: '/:path*',
        has: [
          {
            type: 'host',
            value: 'nextjs14-bridgeschool.vercel.app'
          }
        ],
        destination: 'https://next-bridgeschool.vercel.app/:path*',
        permanent: true
      },
      {
        source: '/:path*',
        has: [
          {
            type: 'host',
            value: 'nextjs15-bridgeschool.vercel.app'
          }
        ],
        destination: 'https://next-bridgeschool.vercel.app/:path*',
        permanent: true
      }
    ]
  }
}

export default config
