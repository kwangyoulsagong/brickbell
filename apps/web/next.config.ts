import type { NextConfig } from 'next';

const API_ORIGIN = process.env.API_ORIGIN ?? 'http://127.0.0.1:4800';

const ONE_GIGABYTE = 1024 ** 3;

const nextConfig: NextConfig = {
  transpilePackages: ['design-system'],
  // 에이전트 지침은 루트 CLAUDE.md 하나만 쓴다. next dev 가 AGENTS.md 를 만들지 않게 둘 다 끈다.
  agentRules: false,
  experimental: { agentUpgrade: false },
  images: {
    // 다른 곳의 파일을 대신 받아 주지 않게 세트 사진 자리만 연다
    remotePatterns: [new URL('https://cdn.rebrickable.com/media/sets/**')],
    // 480px 보다 크게 만들지 않는다 — legal.md §3
    imageSizes: [160, 240, 320],
    deviceSizes: [480],
    maximumDiskCacheSize: ONE_GIGABYTE,
  },
  compiler: { relay: { src: './src', language: 'typescript' } },
  // 브라우저는 웹 주소만 안다. 로그인 쿠키가 그대로 통하고 CORS 가 필요 없다.
  rewrites: async () => [{ source: '/graphql', destination: `${API_ORIGIN}/graphql` }],
};

export default nextConfig;
