// 토큰에서 Tailwind 4 가 읽는 dist/theme.css 를 만든다.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fontSize, radius } from './primitive.ts';
import { cssVariableName, semantic, type SemanticGroup, type ThemeName } from './semantic.ts';

/** 묶음마다 Tailwind 가 읽는 자리. border 는 테두리와 포커스 링(outline) 양쪽에 쓴다. */
const TAILWIND_NAMESPACES: Record<SemanticGroup, string[]> = {
  background: ['--background-color'],
  text: ['--text-color'],
  border: ['--border-color', '--outline-color'],
  color: ['--color'],
};

const tokens = (Object.keys(semantic) as SemanticGroup[]).flatMap((group) =>
  Object.entries(semantic[group]).map(([name, value]) => ({ group, name, value })),
);

const variables = (theme: ThemeName) =>
  [
    `color-scheme: ${theme};`,
    ...tokens.map(({ group, name, value }) => `${cssVariableName(group, name)}: ${value[theme]};`),
  ].join('\n  ');

const tailwindColors = tokens.flatMap(({ group, name }) =>
  TAILWIND_NAMESPACES[group].map((namespace) => `${namespace}-${name}: var(${cssVariableName(group, name)});`),
);

const css = `/* 자동 생성: tokens/build.ts. 손으로 고치지 않는다. */
:root,
[data-theme='light'] {
  ${variables('light')}
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme='light']) {
  ${variables('dark')}
  }
}

[data-theme='dark'] {
  ${variables('dark')}
}

@theme inline {
  /* Tailwind 기본 색을 지운다. 시멘틱 이름만 쓸 수 있게 한다. */
  --color-*: initial;
  --color-transparent: transparent;
  --color-current: currentColor;
  ${tailwindColors.join('\n  ')}

  --font-sans: var(--font-pretendard, 'Pretendard Variable'), system-ui, sans-serif;
  --font-number: var(--font-outfit, 'Outfit Variable'), var(--font-pretendard, 'Pretendard Variable'), sans-serif;

  --text-*: initial;
  ${fontSize.map((size) => `--text-${size}: ${size}px;`).join('\n  ')}

  --radius-*: initial;
  ${Object.entries(radius)
    .map(([name, size]) => `--radius-${name}: ${size}px;`)
    .join('\n  ')}
}
`;

const outputDirectory = new URL('../dist/', import.meta.url);
mkdirSync(outputDirectory, { recursive: true });
writeFileSync(new URL('theme.css', outputDirectory), css);
