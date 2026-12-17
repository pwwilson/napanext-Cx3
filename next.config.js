// A local presentation copy (the venue laptop) plays its media from disk and borrows the live room's
// data: with LIVE_UPSTREAM set at build time, every /api call is passed to the live site.
// Without it (Vercel, tests, ordinary dev) nothing changes.
const upstream = process.env.LIVE_UPSTREAM
module.exports = {
  async rewrites() {
    return upstream ? { beforeFiles: [{ source: '/api/:path*', destination: `${upstream}/api/:path*` }] } : []
  },
}
