import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: '/meus-eventos', destination: '/meus-convites', permanent: true },
      // Só pro app de sempre — roda em next.config antes do middleware.ts,
      // então sem essa restrição de host ele intercepta "/" em qualquer
      // subdomínio de cidade (ex: bertioga.vaikeuvou.app) antes da
      // reescrita por host ter chance de agir.
      {
        source: '/',
        has: [{ type: 'host', value: 'live.vaikeuvou.app' }],
        destination: '/criar',
        permanent: true,
      },
    ]
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'lntgfqbuqfiukgnhdvxe.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
};

export default nextConfig;
