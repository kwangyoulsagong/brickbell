/** 원시 토큰: 값에 이름만 붙인다. 화면 코드는 쓰지 않고 semantic.ts 만 쓴다 (design.md §토큰). */
export const primitive = {
  green: {
    50: '#EAF6F0',
    300: '#5FD08F',
    400: '#3DBB74',
    500: '#1E8E4E',
    600: '#1A7F45',
    700: '#156B39',
    800: '#10552D',
  },
  orange: { 50: '#FFF1E6', 300: '#FFBE8F', 400: '#FFA25C', 500: '#FF7A1A', 700: '#B54E08' },
  gray: {
    0: '#FFFFFF',
    100: '#F2F4F6',
    200: '#E5E8EB',
    500: '#8B95A1',
    600: '#646F7C',
    700: '#4E5968',
    900: '#191F28',
  },
  sky: { 300: '#8CBBF5', 500: '#2F80ED', 600: '#1B64C4' },
  paper: '#F6F4EE',
} as const;

export const fontSize = [13, 14, 16, 20, 22, 28, 38] as const;
export const radius = { sm: 8, md: 12, lg: 16, xl: 20 } as const;
