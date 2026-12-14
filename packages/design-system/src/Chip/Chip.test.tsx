import { composeStories } from '@storybook/react-vite';
import { describe, expect, it } from 'vitest';
import * as stories from './Chip.stories';
import { chipVariants } from './Chip.variants';

const { Default } = composeStories(stories);

describe('chipVariants', () => {
  it('Tab 으로 포커스가 간다', async () => {
    await Default.run();
  });

  it('고른 칩과 아닌 칩의 바탕이 다르다', () => {
    expect(chipVariants({ isSelected: true })).toContain('bg-action-primary');
    expect(chipVariants()).toContain('bg-action-secondary');
  });
});
