import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';
import { fontSize } from '../../tokens/primitive.ts';

// 글자 크기 이름(text-16)을 알려 주지 않으면 글자 색(text-primary)과 같은 것으로 보고 지운다.
const mergeTailwind = extendTailwindMerge({ extend: { theme: { text: fontSize.map(String) } } });

/** 클래스를 합친다. 겹치면 뒤에 온 것이 이긴다. */
export function cn(...classes: ClassValue[]): string {
  return mergeTailwind(clsx(classes));
}
