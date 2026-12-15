import type { Steps } from '../lib/turns';

/** 놓인 브릭 하나 */
export interface Brick {
  /** 이 화면 안에서만 쓰는 번호. 저장하지 않는다 */
  key: number;
  part: string;
  color: string;
  at: Steps;
  /** 스물네 방향 중 몇 번째인지 */
  turn: number;
}

/** 새로 놓을 브릭. 아직 번호가 없다 */
export type BrickDraft = Omit<Brick, 'key'>;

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
