import type { NextConfig } from 'next';

const API_ORIGIN = process.env.API_ORIGIN ?? 'http://127.0.0.1:4800';

const nextConfig: NextConfig = {
  transpilePackages: ['design-system'],
  // 에이전트 지침은 루트 CLAUDE.md 하나만 쓴다. next dev 가 AGENTS.md 를 만들지 않게 둘 다 끈다.
  agentRules: false,
  experimental: { agentUpgrade: false },
  compiler: { relay: { src: './src', language: 'typescript' } },
  // 브라우저는 웹 주소만 안다. 로그인 쿠키가 그대로 통하고 CORS 가 필요 없다.
  rewrites: async () => [{ source: '/graphql', destination: `${API_ORIGIN}/graphql` }],
};

export default nextConfig;
