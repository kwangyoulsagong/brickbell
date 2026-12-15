'use client';

import { cn } from 'design-system';
import { useEffect, useRef, useState } from 'react';
import { NAME_LIMIT, type BuildStore, type Scene } from '@/entities/brick';
import { NameDialog } from '@/shared/ui';
import { listSections, renameSectionOf, splitSectionAt } from '../model/stepActions';

interface SectionPanelProps {
  store: BuildStore;
  scene: Scene;
  step: number;
  hidesOthers: boolean;
  canSplit: boolean;
  onClose: () => void;
}

const ROW =
  'text-16 outline-focus flex h-12 w-full cursor-pointer items-center gap-2 rounded-md px-3 text-left focus-visible:outline-3 focus-visible:-outline-offset-3';

/**
 * 섹션 버튼 위로 뜨는 작은 창. PC 는 버튼 위에 280px 폭으로, 모바일은 아래에서 올라온다.
 * 바깥을 누르거나 Esc 를 누르면 닫힌다
 */
export function SectionPanel({ store, scene, step, hidesOthers, canSplit, onClose }: SectionPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [isRenaming, setIsRenaming] = useState(false);
  const rows = listSections(store.getState().scenes, scene);
  const current = rows.find(({ lastStep }, index) => step <= lastStep && step > (rows[index - 1]?.lastStep ?? -1));

  useEffect(() => {
    const handleDown = (event: PointerEvent) => {
      const isInside = event.target instanceof Node && panelRef.current?.contains(event.target);
      if (isRenaming || isInside) return;
      onClose();
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isRenaming) onClose();
    };
    window.addEventListener('pointerdown', handleDown);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('pointerdown', handleDown);
      window.removeEventListener('keydown', handleKey);
    };
  }, [isRenaming, onClose]);

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="섹션"
      className={cn(
        'bg-surface-raised text-primary z-30 flex flex-col overflow-y-auto p-2',
        'border-default fixed inset-x-0 bottom-0 max-h-[60dvh] rounded-t-lg border',
        'md:absolute md:inset-x-auto md:bottom-full md:left-0 md:mb-2 md:max-h-[400px] md:w-[280px] md:rounded-lg',
      )}
    >
      <ul aria-label="섹션 목록">
        {rows.map(({ index, name, count, lastStep }) => (
          <li key={index}>
            <button
              type="button"
              aria-current={current?.index === index || undefined}
              onClick={() => {
                store.goToStep(lastStep);
                onClose();
              }}
              className={cn(ROW, current?.index === index ? 'bg-surface-card font-bold' : '')}
            >
              <span className="min-w-0 truncate">{name}</span>
              <span className="text-14 text-secondary shrink-0 whitespace-nowrap">
                · 브릭 <span className="font-number">{count.toLocaleString('ko-KR')}</span>개
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="border-default mt-2 flex flex-col border-t pt-2">
        {canSplit ? (
          <button
            type="button"
            className={cn(ROW, 'text-link font-bold')}
            onClick={() => {
              splitSectionAt(store, scene, step);
              onClose();
            }}
          >
            섹션 나누기
          </button>
        ) : null}
        <button type="button" className={ROW} onClick={() => setIsRenaming(true)}>
          이름 바꾸기
        </button>
        <label className={cn(ROW, 'justify-between')}>
          다른 섹션 숨기기
          <input
            type="checkbox"
            checked={hidesOthers}
            onChange={(event) => store.setHidesOthers(event.target.checked)}
            className="accent-action-primary size-5"
          />
        </label>
      </div>
      {isRenaming && current ? (
        <NameDialog
          title="섹션 이름 바꾸기"
          name={current.name}
          limit={NAME_LIMIT}
          onSave={(name) => renameSectionOf(store, scene, current.index, name)}
          onClose={() => setIsRenaming(false)}
        />
      ) : null}
    </div>
  );
}
