/** 대소문자, 띄어쓰기, 악센트를 지운다 */
function simplify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\p{M}\s]/gu, '')
    .toLowerCase();
}

/** 적은 글자가 이름에 들어 있는 테마만 남긴다. 적은 것이 없으면 전부 준다. */
export function findThemes<Theme extends { name: string }>(
  themes: readonly Theme[],
  keyword: string,
): readonly Theme[] {
  const wanted = simplify(keyword);
  return wanted ? themes.filter(({ name }) => simplify(name).includes(wanted)) : themes;
}
