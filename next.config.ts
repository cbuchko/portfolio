import type { NextConfig } from 'next'
import { GAMES } from './app/game-sites'

const POSTHOG_PROXY = '/factor-relay'

const isDev = process.env.NODE_ENV === 'development'

/*
 * Everything Group Chat Replay is allowed to talk to. A chat stays on the device it is on, and this
 * has the browser hold every script to that, ours and other people's. The sites are for posts that
 * were shared in the chat. Pictures can come from anywhere, since links bring their own.
 */
const REPLAY_POLICY = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "media-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self' data: blob: https://www.youtube.com https://publish.twitter.com https://publish.x.com${isDev ? ' ws:' : ''}`,
  'frame-src https://platform.twitter.com https://platform.x.com https://www.instagram.com https://www.youtube.com',
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ')
const replayHeaders = [
  { key: 'Content-Security-Policy', value: REPLAY_POLICY },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
]
// Headers go by the address asked for, so on its own domain Replay's pages need naming again.
const replay = GAMES.find((game) => game.path === '/group-chat-replay')!
const replayDomainHeaders = ['/', ...(replay.pages ?? [])].map((source) => ({
  source,
  has: [{ type: 'host' as const, value: replay.host! }],
  headers: replayHeaders,
}))

const nextConfig: NextConfig = {
  reactStrictMode: true,
  skipTrailingSlashRedirect: true,
  // The sitemap is made on request and lists the posts, so they have to be deployed with it.
  outputFileTracingIncludes: { '/sitemap.xml': ['./posts/**/*.md'] },
  async headers() {
    return [
      ...replayDomainHeaders,
      { source: '/group-chat-replay', headers: replayHeaders },
      { source: '/group-chat-replay/:path*', headers: replayHeaders },
      // A worker goes by the rules its own file came with, not the page's.
      { source: '/_next/static/:path*', headers: replayHeaders },
    ]
  },
  async redirects() {
    return [
      // What the game used to be called. Its old sounds and pictures are still under there.
      { source: '/idle_game', destination: '/this-page-is-blank', permanent: true },
      { source: '/idle_game/', destination: '/this-page-is-blank', permanent: true },
    ]
  },
  async rewrites() {
    return [
      {
        source: `${POSTHOG_PROXY}/static/:path*`,
        destination: 'https://us-assets.i.posthog.com/static/:path*',
      },
      {
        source: `${POSTHOG_PROXY}/array/:path*`,
        destination: 'https://us-assets.i.posthog.com/array/:path*',
      },
      {
        source: `${POSTHOG_PROXY}/:path*`,
        destination: 'https://us.i.posthog.com/:path*',
      },
    ]
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'cdn3.iconfinder.com',
        port: '',
        pathname: '/data/icons/spring-23/32/leaf-spring-plant-ecology-green-512.png',
      },
    ],
  },
  webpack(config) {
    const fileLoaderRule = config.module.rules.find(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (rule: any) => rule.test instanceof RegExp && rule.test.test('.svg')
    )

    if (fileLoaderRule) {
      fileLoaderRule.exclude = /\.svg$/i
    }

    config.module.rules.push({
      test: /\.svg$/i,
      issuer: /\.[jt]sx?$/,
      use: ['@svgr/webpack'],
    })

    return config
  },
  turbopack: {},
}

export default nextConfig
