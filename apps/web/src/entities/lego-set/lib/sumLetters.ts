/** 같은 글자면 언제나 같은 수. 서버와 브라우저가 같은 그림을 고르게 한다. */
export function sumLetters(text: string): number {
  return Array.from(text).reduce((sum, letter) => sum + letter.charCodeAt(0), 0);
}
