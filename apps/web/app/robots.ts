import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  // 로봇이 목록을 따라가며 사진 2만 장을 한꺼번에 받지 않게 한다 — legal.md §3
  return { rules: { userAgent: '*', allow: '/', disallow: '/_next/image' } };
}
