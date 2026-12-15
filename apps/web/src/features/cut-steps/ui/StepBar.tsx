'use client';

import { Button } from 'design-system';
import { useState } from 'react';
import { placeOfStep, type BuildStore, type Scene } from '@/entities/brick';
import { IconButton } from '@/shared/ui';
import { cutStepIn, labelStep } from '../model/stepActions';
import { SectionPanel } from './SectionPanel';

interface StepBarProps {
  store: BuildStore;
  scene: Scene;
  step: number;
  hidesOthers: boolean;
  /** 고른 브릭이 든 단계. 장면의 처음부터 센 번호다 */
  selectedStep: number | null;
  isDisabled: boolean;
}

/**
 * 장면 아래의 단계 줄. 왼쪽에 섹션 버튼, 가운데 이전 · "단계 3 / 5" · 다음, 오른쪽 끝에 `단계 끊기`.
 * 단계를 옮긴 것은 되돌리기에 남지 않는다
 */
export function StepBar({ store, scene, step, hidesOthers, selectedStep, isDisabled }: StepBarProps) {
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const label = labelStep(scene, step);
  const selected = selectedStep === null ? null : placeOfStep(scene, selectedStep);
  const selectedNote = selected ? `고른 브릭 · 단계 ${selected.step + 1}` : null;

  // 390px 에서 다섯 개가 한 줄에 들어가도록 모바일은 간격을 4px 로 줄인다
  return (
    <div className="relative flex h-11 shrink-0 items-center gap-1 md:gap-2">
      <button
        type="button"
        aria-expanded={isPanelOpen}
        aria-haspopup="dialog"
        disabled={isDisabled}
        onClick={() => setIsPanelOpen((isOpen) => !isOpen)}
        className="bg-default text-14 text-primary outline-focus h-11 max-w-24 min-w-11 shrink-0 cursor-pointer truncate rounded-md px-3 font-bold focus-visible:outline-3 focus-visible:outline-offset-2"
      >
        {label.section}
      </button>
      <IconButton
        icon="previous"
        label="이전 단계"
        isDisabled={isDisabled || label.isFirst}
        onClick={() => store.goToStep(step - 1)}
      />
      <p className="flex min-w-0 flex-col items-center px-1 leading-tight md:px-2" aria-live="polite">
        <span className="font-number text-16 font-extrabold whitespace-nowrap">
          <span className="font-sans">단계</span> {label.step} / {label.steps}
        </span>
        {label.isPast || selectedNote ? (
          <span className="text-13 text-secondary truncate">{selectedNote ?? '지난 단계'}</span>
        ) : null}
      </p>
      <IconButton
        icon="next"
        label="다음 단계"
        isDisabled={isDisabled || label.isLast}
        onClick={() => store.goToStep(step + 1)}
      />
      {/* 회색 카드 위라서 secondary 의 회색 바탕이 보이지 않는다. 흰 바탕으로 둔다 */}
      <Button
        variant="secondary"
        className="text-14 bg-default ml-auto shrink-0 px-3 md:px-4"
        isDisabled={isDisabled || !label.canCut}
        onClick={() => cutStepIn(store, scene)}
      >
        단계 끊기
      </Button>
      {isPanelOpen ? (
        <SectionPanel
          store={store}
          scene={scene}
          step={step}
          hidesOthers={hidesOthers}
          canSplit={label.canSplit}
          onClose={() => setIsPanelOpen(false)}
        />
      ) : null}
    </div>
  );
}
