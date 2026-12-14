import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { chipVariants } from './Chip.variants';

interface ChipLinkProps {
  label: string;
  isSelected: boolean;
}

function ChipLink({ label, isSelected }: ChipLinkProps) {
  return (
    <a href="#theme" aria-current={isSelected ? 'page' : undefined} className={chipVariants({ isSelected })}>
      <span className="truncate">{label}</span>
    </a>
  );
}

const meta = {
  title: 'Design System/Action/Chip',
  component: ChipLink,
  args: { label: '캐슬', isSelected: false },
} satisfies Meta<typeof ChipLink>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    await expect(canvas.getByRole('link', { name: '캐슬' })).toHaveFocus();
  },
};

export const Selected: Story = { args: { isSelected: true } };

export const LongText: Story = {
  args: { label: '이름이 아주 길어서 한 줄에 다 들어가지 않는 테마' },
  decorators: [(renderStory) => <div className="w-60">{renderStory()}</div>],
};

export const Dark: Story = { args: { isSelected: true }, globals: { theme: 'dark' } };
