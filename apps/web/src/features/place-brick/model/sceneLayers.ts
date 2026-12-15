import { placeOfStep, type Scene, type SceneBrick } from '@/entities/brick';

/** 지금 보는 곳. 장면, 단계, 다른 섹션을 숨겼는지 */
export interface View {
  scene: Scene;
  step: number;
  hidesOthers: boolean;
}

export interface Sorted {
  /** 지금 섹션에서 지금 단계까지. 자세히 그린다 */
  current: SceneBrick[];
  /** 앞 섹션. 스터드와 모서리 선 없이 제 색으로 그린다 */
  before: SceneBrick[];
  /** 지금 단계 뒤. 단순하게, 15% 로 흐리게 그린다 */
  later: SceneBrick[];
}

/** 브릭마다 어떻게 그릴지 나눈다. 숨긴 섹션의 브릭은 어디에도 넣지 않는다 */
export function sortBricks({ scene, step, hidesOthers }: View): Sorted {
  const { first, steps } = placeOfStep(scene, step);
  const isInSection = (brick: SceneBrick) => brick.step >= first && brick.step < first + steps;
  const sorted: Sorted = { current: [], before: [], later: [] };
  for (const brick of scene.bricks) {
    const isOther = !isInSection(brick);
    if (isOther && hidesOthers) continue;
    if (brick.step > step) sorted.later.push(brick);
    else if (isOther) sorted.before.push(brick);
    else sorted.current.push(brick);
  }
  return sorted;
}

/** 붙일 수 있고 고를 수 있는지. 뒤 단계의 브릭과 숨긴 섹션의 브릭은 받침이 아니다 */
export function rulesFor(view: View) {
  const bricks = new Map(view.scene.bricks.map((brick) => [brick.key, brick]));
  const { first, steps } = placeOfStep(view.scene, view.step);
  const isOther = (brick: SceneBrick) => brick.step < first || brick.step >= first + steps;
  const isHidden = (key: number) => {
    const brick = bricks.get(key);
    return view.hidesOthers && brick !== undefined && isOther(brick);
  };
  return {
    canHold: (key: number) => {
      const brick = bricks.get(key);
      return brick !== undefined && brick.step <= view.step && !isHidden(key);
    },
    isHidden,
    /** 다른 섹션의 브릭은 고를 수 없다. 그 섹션으로 가서 고친다 */
    canSelect: (key: number) => {
      const brick = bricks.get(key);
      return brick !== undefined && brick.step <= view.step && !isOther(brick);
    },
    stepOf: (key: number) => bricks.get(key)?.step ?? null,
  };
}

/** 앞뒤로 바뀐 것이 없으면 다시 올리지 않는다. 브릭 하나를 놓을 때 다른 섹션 41,500개를 다시 모으지 않는다 */
export function isSameList<Item>(a: readonly Item[], b: readonly Item[]): boolean {
  return a.length === b.length && a.every((item, index) => item === b[index]);
}
