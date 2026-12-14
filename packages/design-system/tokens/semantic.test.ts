import { describe, expect, it } from 'vitest';
import { semantic, type ThemeName } from './semantic.ts';

const { background, text, border, color } = semantic;

const TEXT_CONTRAST = 4.5;
const GRAPHIC_CONTRAST = 3;

function luminance(hex: string): number {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5]
    .map((start) => parseInt(hex.slice(start, start + 2), 16) / 255)
    .map((channel) => (channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4));
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(first: string, second: string): number {
  const [lighter = 0, darker = 0] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

const textPairs = [
  ['본문', text.primary, background.default],
  ['보조 글자', text.secondary, background.default],
  ['옅은 글자', text.tertiary, background.default],
  ['카드 위 옅은 글자', text.tertiary, color['surface-card']],
  ['링크', text.link, background.default],
  ['주 버튼', text.inverse, color['action-primary']],
  ['주 버튼 hover', text.inverse, color['action-primary-hover']],
  ['주 버튼 눌림', text.inverse, color['action-primary-pressed']],
  ['보조 버튼', text.primary, color['action-secondary']],
  ['칩', text.secondary, color['action-secondary']],
  ['D-day', color['feedback-dday'], background.default],
  ['D-day 배지', color['feedback-dday'], color['feedback-dday-subtle']],
  ['가격 내림 배지', color['feedback-price-down'], color['feedback-price-down-subtle']],
  ['에러', color['feedback-error'], background.default],
] as const;

const brickPairs = [
  ['slate', color['brick-slate'], color['brick-slate-bg']],
  ['moss', color['brick-moss'], color['brick-moss-bg']],
  ['steel', color['brick-steel'], color['brick-steel-bg']],
  ['leaf', color['brick-leaf'], color['brick-leaf-bg']],
  ['umber', color['brick-umber'], color['brick-umber-bg']],
  ['graphite', color['brick-graphite'], color['brick-graphite-bg']],
  ['plum', color['brick-plum'], color['brick-plum-bg']],
  ['teal', color['brick-teal'], color['brick-teal-bg']],
] as const;

/** 세트 카드 그림에서 같이 쓰는 두 색. 짝은 apps/web 의 brickTone.ts 와 같다. */
const brickAccentPairs = [
  ['slate 위 teal', color['brick-teal'], color['brick-slate-bg']],
  ['moss 위 umber', color['brick-umber'], color['brick-moss-bg']],
  ['steel 위 plum', color['brick-plum'], color['brick-steel-bg']],
  ['leaf 위 graphite', color['brick-graphite'], color['brick-leaf-bg']],
  ['umber 위 steel', color['brick-steel'], color['brick-umber-bg']],
  ['graphite 위 leaf', color['brick-leaf'], color['brick-graphite-bg']],
  ['plum 위 moss', color['brick-moss'], color['brick-plum-bg']],
  ['teal 위 slate', color['brick-slate'], color['brick-teal-bg']],
] as const;

describe.each<ThemeName>(['light', 'dark'])('%s 대비', (theme) => {
  it.each(textPairs)('%s 글자는 4.5 를 넘는다', (_name, foreground, behind) => {
    expect(contrast(foreground[theme], behind[theme])).toBeGreaterThanOrEqual(TEXT_CONTRAST);
  });

  it.each([...brickPairs, ...brickAccentPairs])('%s 브릭 그림은 3 을 넘는다', (_name, brick, behind) => {
    expect(contrast(brick[theme], behind[theme])).toBeGreaterThanOrEqual(GRAPHIC_CONTRAST);
  });

  it('포커스 링은 3 을 넘는다', () => {
    expect(contrast(border.focus[theme], background.default[theme])).toBeGreaterThanOrEqual(GRAPHIC_CONTRAST);
  });
});
