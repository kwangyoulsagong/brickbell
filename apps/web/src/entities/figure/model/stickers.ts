/** 우리가 그린 모양만 쓴다 — legal.md §10. 100×100 안의 경로다 */
export const STICKERS = {
  하트: 'M50 86C12 58 8 36 22 22c12-11 24-4 28 8 4-12 16-19 28-8 14 14 10 36-28 64z',
  별: 'M50 8l12 28 30 3-23 20 7 30-26-16-26 16 7-30L8 39l30-3z',
  번개: 'M58 6L22 56h22l-8 38 42-54H54z',
  단추: 'M50 22a28 28 0 1 0 .1 0zM40 42h.1a5 5 0 1 1-.1 0zM60 42h.1a5 5 0 1 1-.1 0zM40 60h.1a5 5 0 1 1-.1 0zM60 60h.1a5 5 0 1 1-.1 0z',
  나비넥타이: 'M50 44L16 24v52l34-20 34 20V24zM43 40h14v20H43z',
  잎: 'M16 84C14 34 44 12 86 14c2 44-22 72-58 62L16 84z',
  물결: 'M6 42q11-20 22 0t22 0 22 0 22 0v18q-11 20-22 0t-22 0-22 0-22 0z',
  주머니: 'M18 26h64v38L50 86 18 64zM18 26h64v10H18z',
} as const;

export type StickerName = keyof typeof STICKERS;
export const STICKER_NAMES = Object.keys(STICKERS) as StickerName[];
