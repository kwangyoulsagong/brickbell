import type { Meta, StoryObj } from '@storybook/react-vite';
import { fontSize, radius } from '../tokens/primitive.ts';
import { cssVariableName, semantic, type SemanticGroup } from '../tokens/semantic.ts';

/** 토큰 파일에서 바로 그린다. 값을 고치면 이 페이지도 따라 바뀐다. */
const meta = { title: 'Design System/Tokens' } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const groups = Object.keys(semantic) as SemanticGroup[];

function ColorGroup({ group }: { group: SemanticGroup }) {
  return (
    <section>
      <h2 className="text-20 mb-3 font-bold">{group}</h2>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3">
        {Object.entries(semantic[group]).map(([name, value]) => (
          <li key={name} className="flex items-center gap-3">
            <span
              className="border-default size-11 shrink-0 rounded-md border"
              style={{ background: `var(${cssVariableName(group, name)})` }}
            />
            <span>
              <span className="text-14 block font-bold">{name}</span>
              <span className="text-13 text-secondary block">
                {value.light} / {value.dark}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export const Color: Story = {
  render: () => (
    <div className="flex flex-col gap-8">
      {groups.map((group) => (
        <ColorGroup key={group} group={group} />
      ))}
    </div>
  ),
};

export const ColorDark: Story = { ...Color, globals: { theme: 'dark' } };

export const Typography: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {fontSize.map((size) => (
        <p key={size} style={{ fontSize: size }}>
          {size}px 단종까지 12일 남았어요 <span className="font-number font-extrabold">478,000원</span>
        </p>
      ))}
    </div>
  ),
};

export const Radius: Story = {
  render: () => (
    <div className="flex gap-4">
      {Object.entries(radius).map(([name, size]) => (
        <div key={name} className="bg-surface-card grid size-24 place-items-center" style={{ borderRadius: size }}>
          {name} {size}
        </div>
      ))}
    </div>
  ),
};
