import type { Steps } from '../lib/turns';

/** 놓인 브릭 하나. 끼운 덩어리도 한 줄이다 */
export interface Brick {
  /** 이 화면 안에서만 쓰는 번호. 저장하지 않는다 */
  key: number;
  /** 부품 번호. 끼운 덩어리면 `@` 와 장면 번호다 */
  part: string;
  color: string;
  at: Steps;
  /** 스물네 방향 중 몇 번째인지 */
  turn: number;
}

/** 새로 놓을 브릭. 아직 번호가 없다 */
export type BrickDraft = Omit<Brick, 'key'>;

/** 장면에 놓인 브릭. 어느 단계에 들어갔는지 안다 */
export interface SceneBrick extends Brick {
  /** 장면의 처음 단계부터 0, 1, 2 로 센다. 섹션이 바뀌어도 이어서 센다 */
  step: number;
}

/** 이름이 있는 단계 묶음 */
export interface Section {
  name: string;
  /** 이 섹션에 든 단계 수. 1 이상이다 */
  steps: number;
}

/** 본체나 덩어리 하나. 본체의 번호는 0 이다 */
export interface Scene {
  id: number;
  name: string;
  bricks: readonly SceneBrick[];
  sections: readonly Section[];
}

export const BRICK_KINDS = [
  { id: 'brick', label: '브릭' },
  { id: 'plate', label: '플레이트' },
  { id: 'tile', label: '타일' },
  { id: 'slope', label: '경사와 곡선' },
  { id: 'wedge', label: '쐐기' },
  { id: 'arch', label: '아치' },
  { id: 'panel', label: '패널과 울타리' },
  { id: 'round', label: '둥근 것' },
  { id: 'bracket', label: '브래킷' },
  { id: 'support', label: '기둥과 바위' },
  { id: 'baseplate', label: '바닥판' },
] as const;
export type BrickKind = (typeof BRICK_KINDS)[number]['id'];

export interface BrickPart {
  id: string;
  /** 원본 영어 이름 */
  name: string;
  kind: BrickKind;
}
