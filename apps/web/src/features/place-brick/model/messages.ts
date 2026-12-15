import { BRICK_LIMIT } from '@/entities/brick';

export const MESSAGES = {
  start: '놓을 자리를 눌러 보세요',
  firstInAssembly: '첫 브릭은 어디에나 놓을 수 있어요',
  doesNotFit: '여기에는 들어가지 않아요',
  laterStep: '뒤 단계의 브릭에는 붙일 수 없어요',
  hiddenSection: '숨긴 섹션의 브릭과 겹쳐요',
  overlapsWhereAttached: '끼운 곳에서 다른 브릭과 겹쳐요',
  insideItself: '덩어리를 자기 안에 끼울 수 없어요',
  emptyAssembly: '브릭을 하나 이상 놓아 주세요',
  tooMany: `브릭은 ${BRICK_LIMIT.toLocaleString('ko-KR')}개까지 놓을 수 있어요`,
  partFailed: '부품을 불러오지 못했어요. 다시 눌러 주세요',
  savedPartsFailed: '브릭 몇 개를 불러오지 못했어요. 새로고침해 주세요',
  removeTopFirst: '위에 붙은 브릭부터 빼 주세요',
  pickColorFirst: '바꿀 색을 먼저 골라 주세요',
  removedWith: (count: number) => `위에 붙은 브릭 ${count}개도 같이 뺐어요`,
  alsoFallsWhereAttached: (count: number) =>
    `끼운 곳에서 브릭 ${count.toLocaleString('ko-KR')}개도 같이 빠져요. 뺄까요?`,
} as const;
