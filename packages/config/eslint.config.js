import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

/** 모든 TypeScript 패키지가 쓰는 규칙. clean-code.md §타입 */
export const baseConfig = tseslint.config(
  { ignores: ['dist/**', '.next/**', 'storybook-static/**', '**/__generated__/**', 'next-env.d.ts'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  { plugins: { 'react-hooks': reactHooks }, rules: reactHooks.configs.recommended.rules },
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'no-restricted-syntax': [
        'error',
        { selector: 'TSEnumDeclaration', message: 'enum 대신 as const 객체와 union 을 쓴다 (clean-code.md)' },
      ],
    },
  },
);
