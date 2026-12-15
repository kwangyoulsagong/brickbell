'use client';

import { cn } from 'design-system';
import { useState, type ReactNode } from 'react';
import { NAME_LIMIT, type BuildStore, type Scene } from '@/entities/brick';
import { NameDialog } from '@/shared/ui';
import { deleteAssemblyScene, renameAssembly } from '../model/sceneActions';

interface AssemblyActionsProps {
  store: BuildStore;
  scene: Scene;
  /** 끼운 곳이 있으면 지울 수 없다 */
  isPlaced: boolean;
  onAttach: (id: number) => void;
  onMessage: (message: string) => void;
}

function ActionButton({
  children,
  isDimmed = false,
  onClick,
}: {
  children: ReactNode;
  isDimmed?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      // 비활성으로 보여도 누르면 까닭을 알려 준다
      aria-disabled={isDimmed || undefined}
      onClick={onClick}
      className={cn(
        'bg-surface-card text-14 text-primary outline-focus h-11 shrink-0 cursor-pointer rounded-md px-3 font-bold whitespace-nowrap focus-visible:outline-3 focus-visible:outline-offset-2',
        'active:scale-[.98] motion-reduce:active:scale-100',
        isDimmed ? 'opacity-40' : '',
      )}
    >
      {children}
    </button>
  );
}

/** 덩어리 장면에서 장면 위 왼쪽에 뜬다. `끼우기` · `이름 바꾸기` · `지우기` */
export function AssemblyActions({ store, scene, isPlaced, onAttach, onMessage }: AssemblyActionsProps) {
  const [isRenaming, setIsRenaming] = useState(false);
  return (
    <div role="group" aria-label={`${scene.name}로 할 일`} className="flex gap-2">
      <ActionButton onClick={() => onAttach(scene.id)}>끼우기</ActionButton>
      <ActionButton onClick={() => setIsRenaming(true)}>이름 바꾸기</ActionButton>
      <ActionButton isDimmed={isPlaced} onClick={() => onMessage(deleteAssemblyScene(store, scene.id))}>
        지우기
      </ActionButton>
      {isRenaming ? (
        <NameDialog
          title="덩어리 이름 바꾸기"
          name={scene.name}
          limit={NAME_LIMIT}
          onSave={(name) => renameAssembly(store, scene.id, name)}
          onClose={() => setIsRenaming(false)}
        />
      ) : null}
    </div>
  );
}
