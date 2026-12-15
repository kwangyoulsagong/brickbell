import { cn } from 'design-system';
import type { SceneChip } from '../model/sceneActions';

interface SceneBarProps {
  chips: readonly SceneChip[];
  sceneId: number;
  isDisabled: boolean;
  onOpen: (id: number) => void;
  onAdd: () => void;
}

/** 장면 위의 장면 줄. 본체, 덩어리들, 맨 끝에 `덩어리 더하기`. 한 줄이고 넘치면 옆으로 민다 */
export function SceneBar({ chips, sceneId, isDisabled, onOpen, onAdd }: SceneBarProps) {
  return (
    <nav aria-label="장면" className="h-11 shrink-0 [scrollbar-width:none] overflow-x-auto">
      <ul className="flex h-11 w-max items-center gap-2">
        {chips.map(({ id, name, count }) => {
          const isSelected = id === sceneId;
          return (
            <li key={id}>
              <button
                type="button"
                aria-pressed={isSelected}
                disabled={isDisabled}
                onClick={() => onOpen(id)}
                className={cn(
                  'text-14 outline-focus flex h-11 cursor-pointer items-center rounded-full px-4 font-bold whitespace-nowrap focus-visible:outline-3 focus-visible:outline-offset-2',
                  'transition-transform duration-100 active:scale-[.98] motion-reduce:transition-none motion-reduce:active:scale-100',
                  isSelected ? 'bg-action-primary text-inverse' : 'bg-default text-primary',
                )}
              >
                {/* 12자까지 보이고 넘치면 말줄임한다 */}
                <span className="max-w-[12em] truncate">{name}</span>
                <span className={cn('font-number text-13 ml-1.5', isSelected ? '' : 'text-secondary')}>
                  {count.toLocaleString('ko-KR')}
                </span>
              </button>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            disabled={isDisabled}
            onClick={onAdd}
            className="text-14 text-link outline-focus h-11 cursor-pointer rounded-md px-3 font-bold whitespace-nowrap focus-visible:outline-3 focus-visible:outline-offset-2"
          >
            덩어리 더하기
          </button>
        </li>
      </ul>
    </nav>
  );
}
