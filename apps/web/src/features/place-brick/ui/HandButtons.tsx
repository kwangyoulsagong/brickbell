import type { ReactNode } from 'react';
import type { Workbench, WorkbenchState } from '../model/workbench';

interface HandButtonsProps {
  workbench: Workbench;
  state: WorkbenchState;
}

function HandButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="bg-surface-card text-14 text-primary outline-focus h-11 shrink-0 cursor-pointer rounded-md px-3 font-bold whitespace-nowrap focus-visible:outline-3 focus-visible:outline-offset-2 active:scale-[.98] motion-reduce:active:scale-100"
    >
      {children}
    </button>
  );
}

/**
 * 손에 든 브릭이나 고른 브릭으로 할 수 있는 일. 장면 아래쪽 가운데에 뜬다.
 * 장면 바탕이 흰색이라 회색 면이라야 버튼으로 보인다
 */
export function HandButtons({ workbench, state }: HandButtonsProps) {
  if (state.question) {
    return (
      <div role="group" aria-label={state.question} className="flex gap-2">
        <HandButton onClick={() => workbench.answer(true)}>빼기</HandButton>
        <HandButton onClick={() => workbench.answer(false)}>그만두기</HandButton>
      </div>
    );
  }
  if (state.held) {
    return (
      <div role="group" aria-label="들고 있는 브릭" className="flex gap-2">
        <HandButton onClick={workbench.spinHand}>돌리기</HandButton>
        {state.canFlip && !state.isMoving ? <HandButton onClick={workbench.flipHand}>다른 면으로</HandButton> : null}
        <HandButton onClick={workbench.dropHand}>내려놓기</HandButton>
      </div>
    );
  }
  if (state.selected === null) return null;
  // 덩어리의 색은 덩어리 장면에서 바꾼다
  if (state.selectedAssembly !== null) {
    return (
      <div role="group" aria-label="고른 덩어리" className="flex gap-2">
        <HandButton onClick={workbench.moveSelected}>옮기기</HandButton>
        <HandButton onClick={workbench.turnSelected}>돌리기</HandButton>
        <HandButton onClick={workbench.removeSelected}>빼기</HandButton>
        <HandButton onClick={workbench.splitSelected}>따로 떼기</HandButton>
        <HandButton onClick={workbench.openSelected}>덩어리 열기</HandButton>
      </div>
    );
  }
  return (
    <div role="group" aria-label="고른 브릭" className="flex gap-2">
      <HandButton onClick={workbench.moveSelected}>옮기기</HandButton>
      <HandButton onClick={workbench.turnSelected}>돌리기</HandButton>
      <HandButton onClick={workbench.paintSelected}>색 바꾸기</HandButton>
      <HandButton onClick={workbench.removeSelected}>빼기</HandButton>
    </div>
  );
}
