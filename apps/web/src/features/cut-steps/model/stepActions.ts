import {
  assemblyIdOf,
  canCutStep,
  canSplitSection,
  countScene,
  cutStep,
  lastStep,
  placeOfStep,
  renameSection,
  splitSection,
  type BuildStore,
  type Scene,
} from '@/entities/brick';

/** 한 섹션이 이보다 많으면 나누라고 한 번 알려 준다. 큰 세트의 봉투 하나가 수백 개다 */
export const SECTION_TIP_COUNT = 800;
export const SECTION_TIP = '섹션을 나누면 찾기 쉬워요';

export interface SectionRow {
  index: number;
  name: string;
  /** 끼운 덩어리 안까지 센 브릭 수 */
  count: number;
  /** 이 섹션의 마지막 단계. 줄을 누르면 그리로 간다 */
  lastStep: number;
}

export function listSections(scenes: readonly Scene[], scene: Scene): SectionRow[] {
  const counted = new Map<number, number>();
  let first = 0;
  return scene.sections.map(({ name, steps }, index) => {
    const end = first + steps;
    const count = scene.bricks.reduce((sum, { part, step }) => {
      if (step < first || step >= end) return sum;
      const child = assemblyIdOf(part);
      return sum + (child === null ? 1 : countScene(scenes, child, counted));
    }, 0);
    const row = { index, name, count, lastStep: end - 1 };
    first = end;
    return row;
  });
}

export interface StepLabel {
  section: string;
  /** 섹션 안에서 1 부터 */
  step: number;
  steps: number;
  isPast: boolean;
  canCut: boolean;
  canSplit: boolean;
  isFirst: boolean;
  isLast: boolean;
}

export function labelStep(scene: Scene, step: number): StepLabel {
  const place = placeOfStep(scene, step);
  const last = lastStep(scene);
  return {
    section: scene.sections[place.section]?.name ?? '',
    step: place.step + 1,
    steps: place.steps,
    isPast: step < last,
    canCut: canCutStep(scene, step),
    canSplit: canSplitSection(scene, step),
    isFirst: step === 0,
    isLast: step === last,
  };
}

/** 빈 단계가 하나 생기고 그리로 간다 */
export function cutStepIn(store: BuildStore, scene: Scene) {
  store.commit(cutStep(store.getState().scenes, scene.id), { step: lastStep(scene) + 1 });
}

/** 지금 단계 뒤에서 나누고 새 섹션의 첫 단계로 간다 */
export function splitSectionAt(store: BuildStore, scene: Scene, step: number) {
  const { first, step: inside } = placeOfStep(scene, step);
  store.commit(splitSection(store.getState().scenes, scene.id, step), { step: first + inside + 1 });
}

export function renameSectionOf(store: BuildStore, scene: Scene, section: number, name: string) {
  store.commit(renameSection(store.getState().scenes, scene.id, section, name));
}
