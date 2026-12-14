import { setProjectAnnotations } from '@storybook/react-vite';
import { beforeAll } from 'vitest';
import preview from './.storybook/preview';

// 스토리를 테스트로 돌릴 때도 스토리북과 같은 설정(테마 · 데코레이터)을 쓴다
const project = setProjectAnnotations(preview);

beforeAll(project.beforeAll);
