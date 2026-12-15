import type { SectionSummary } from '../model/plan';

interface PdfChoiceProps {
  sections: readonly SectionSummary[];
  brickCount: number;
  /** null 이면 전체 */
  onChoose: (section: number | null) => void;
  onCancel: () => void;
}

const countText = (count: number) => `브릭 ${count.toLocaleString('ko-KR')}개`;

function ChoiceRow({ name, count, onClick }: { name: string; count: number; onClick: () => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="border-default outline-focus flex h-12 w-full cursor-pointer items-center gap-2 border-b text-left focus-visible:outline-3 focus-visible:outline-offset-2"
      >
        <span className="text-16 min-w-0 flex-1 truncate font-bold">{name}</span>
        <span className="font-number text-14 text-secondary shrink-0 whitespace-nowrap">{countText(count)}</span>
      </button>
    </li>
  );
}

/** 섹션이 둘 이상일 때 무엇을 저장할지 고른다 */
export function PdfChoice({ sections, brickCount, onChoose, onCancel }: PdfChoiceProps) {
  return (
    <div
      role="group"
      aria-labelledby="pdf-choice-title"
      className="bg-surface-raised border-default mb-2 rounded-lg border p-4"
    >
      <div className="flex items-center">
        <h3 id="pdf-choice-title" className="text-16 flex-1 font-extrabold">
          어느 것을 저장할까요?
        </h3>
        <button type="button" onClick={onCancel} className="text-14 text-secondary h-11 cursor-pointer px-2 font-bold">
          닫기
        </button>
      </div>
      <ul className="mt-1">
        <ChoiceRow name="전체" count={brickCount} onClick={() => onChoose(null)} />
        {sections.map(({ name, brickCount: count }, index) => (
          <ChoiceRow key={`${name}-${index}`} name={name} count={count} onClick={() => onChoose(index)} />
        ))}
      </ul>
    </div>
  );
}
