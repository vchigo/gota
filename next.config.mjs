/** @type {import('next').NextConfig} */
function toRemotePattern(value) {
  if (!value?.startsWith('http://') && !value?.startsWith('https://')) return null

  const url = new URL(value)
  return {
    protocol: url.protocol.replace(':', ''),
    hostname: url.hostname,
    port: url.port,
    pathname: '/**',
  }
}

const remotePatterns = [
  toRemotePattern(process.env.NEXT_PUBLIC_LOGO_HORIZONTAL_URL),
  toRemotePattern(process.env.NEXT_PUBLIC_LOGO_ICON_URL),
].filter(Boolean)

const nextConfig = {
  images: {
    dangerouslyAllowSVG: true,
    contentDispositionType: 'attachment',
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns,
  },
}

export default nextConfig
