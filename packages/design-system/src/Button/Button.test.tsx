import { composeStories } from '@storybook/react-vite';
import { describe, expect, it } from 'vitest';
import { cn } from '../lib/cn';
import * as stories from './Button.stories';

const { Default, Loading } = composeStories(stories);

describe('Button', () => {
  it('누르면 onClick 을 한 번 부른다', async () => {
    await Default.run();
  });

  it('로딩 중에는 눌러도 onClick 을 부르지 않는다', async () => {
    await Loading.run();
  });
});

describe('cn', () => {
  it('글자 크기와 글자 색을 함께 남긴다', () => {
    expect(cn('text-16 text-inverse', 'text-primary')).toBe('text-16 text-primary');
  });
});
