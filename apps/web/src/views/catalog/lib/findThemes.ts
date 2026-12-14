interface NamedTheme {
  name: string;
  sourceName: string;
}

/** 대소문자, 띄어쓰기, 악센트를 지운다. 떼어 낸 한글 자모는 NFC 로 다시 붙인다. */
function simplify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\p{M}\s]/gu, '')
    .normalize('NFC')
    .toLowerCase();
}

/** 한글 이름이나 영어 이름에 들어 있는 테마만 남긴다. 적은 것이 없으면 전부 준다. */
export function findThemes<Theme extends NamedTheme>(themes: readonly Theme[], keyword: string): readonly Theme[] {
  const wanted = simplify(keyword);
  if (!wanted) return themes;
  return themes.filter(
    ({ name, sourceName }) => simplify(name).includes(wanted) || simplify(sourceName).includes(wanted),
  );
}
