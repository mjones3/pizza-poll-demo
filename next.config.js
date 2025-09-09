/** @type {import('next').NextConfig} */
const nextConfig = {
  typedRoutes: true,
  eslint: {
    dirs: ['app', 'components', 'lib', 'hooks'],
  },
}

module.exports = nextConfig
