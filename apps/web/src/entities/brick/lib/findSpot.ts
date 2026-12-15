import type { BrickDraft } from '../model/types';
import type { ConnectorShape } from './brickFile';
import type { BuildWorld, Hit } from './buildWorld';
import type { PartFace } from './faces';
import { solidOf, subtractSteps, turnBox } from './solid';
import { FACING_DOWN, FACING_UP, FACING_VECTORS, oppositeFacing, turnSteps, turnToward, type Steps } from './turns';

const PITCH = 200;
/** 이보다 먼 자리는 가리킨 곳이 아니다 */
const FARTHEST = 600;
/** 부품 가운데가 가리킨 곳에서 이 안에 오는 자리부터 본다 */
const CENTERED = 300;
/** 반 칸 밀린 자리는 가리킨 곳이 확실할 때만 고른다 */
const BETWEEN_PENALTY = 80;
/** 윗면을 가리켰는데 옆 스터드에 붙지 않게 한다 */
const OTHER_FACING_PENALTY = 200;
/** 가장 가까운 자리가 막혔으면 이만큼까지 옆으로 비켜 본다 */
const DODGE = 110;
const MOST_TRIES = 24;

export interface Hand {
  part: string;
  shape: ConnectorShape;
  isGround: boolean;
  color: string;
  face: PartFace;
  spin: number;
}

export interface Spot {
  draft: BrickDraft;
  fits: boolean;
}

type Target = Pick<Hit, 'point' | 'facing'>;

interface Candidate {
  draft: BrickDraft;
  score: number;
}

interface Connector {
  at: Steps;
  facing: number;
  isBetween: boolean;
}

const middleOf = (points: readonly Steps[]): Steps => {
  const middle = (axis: 0 | 1 | 2) => {
    const values = points.map((point) => point[axis]);
    return (values.reduce((a, b) => Math.min(a, b)) + values.reduce((a, b) => Math.max(a, b))) / 2;
  };
  return [middle(0), middle(1), middle(2)];
};

/** 손에 든 부품의 이번 면에 있는 자리들 */
function ownConnectors({ shape, face }: Hand): Connector[] {
  if (face.by === 'stud') {
    return shape.studs.filter(({ facing }) => facing === face.facing).map((stud) => ({ ...stud, isBetween: false }));
  }
  return shape.sockets.filter(({ facing, kind }) => facing === face.facing && kind !== 'loose');
}

/** 가리킨 곳 가까이에 있는, 짝이 되는 자리들 */
function targetsNear(world: BuildWorld, hand: Hand, point: Steps, reach: number): Connector[] {
  const corner = (side: -1 | 1): Steps => [point[0] + side * reach, point[1] + side * reach, point[2] + side * reach];
  const isNear = ({ at }: { at: Steps }) => at.every((value, axis) => Math.abs(value - (point[axis] ?? 0)) <= reach);
  return world.near({ low: corner(-1), high: corner(1) }).flatMap((solid): Connector[] => {
    if (hand.face.by === 'stud') return solid.sockets.filter((socket) => socket.kind !== 'loose' && isNear(socket));
    return solid.studs.filter(isNear).map((stud) => ({ ...stud, isBetween: false }));
  });
}

interface Search {
  /** 부품 가운데가 가리킨 곳에서 떨어져도 되는 거리 */
  aside: number;
  /** 가리킨 곳에서 이 안에 있는 자리만 짝으로 삼는다 */
  reach: number;
}

/** 자리를 맞췄을 때 부품 가운데가 가리킨 곳에서 얼마나 떨어지는지로 줄을 세운다 */
function listCandidates(world: BuildWorld, hand: Hand, target: Target, search: Search): Candidate[] {
  const own = ownConnectors(hand);
  if (own.length === 0) return [];
  const middle = middleOf(own.map(({ at }) => at));
  const candidates = new Map<string, Candidate>();
  const turned = [0, 1, 2, 3, 4, 5].map((facing) => {
    const turn = turnToward(hand.face.facing, oppositeFacing(facing), hand.spin);
    return { turn, middle: turnSteps(turn, middle), own: own.map(({ at }) => turnSteps(turn, at)) };
  });

  for (const { at, facing, isBetween } of targetsNear(world, hand, target.point, search.reach)) {
    const view = turned[facing];
    const out = FACING_VECTORS[facing];
    if (!view || !out) continue;
    const away = subtractSteps(at, target.point);
    const depth = Math.abs(away[0] * out[0] + away[1] * out[1] + away[2] * out[2]);
    const penalty = depth + (facing === target.facing ? 0 : OTHER_FACING_PENALTY) + (isBetween ? BETWEEN_PENALTY : 0);
    view.own.forEach((socket, index) => {
      const position = subtractSteps(at, socket);
      const aside = ([0, 1, 2] as const).map((axis) =>
        out[axis] === 0 ? position[axis] + view.middle[axis] - target.point[axis] : 0,
      );
      const distance = Math.hypot(...aside);
      if (distance > search.aside) return;
      const score = distance + penalty + (own[index]?.isBetween ? BETWEEN_PENALTY : 0);
      const key = `${position.join()},${view.turn}`;
      const known = candidates.get(key);
      if (known && known.score <= score) return;
      candidates.set(key, { draft: { part: hand.part, color: hand.color, at: position, turn: view.turn }, score });
    });
  }
  return [...candidates.values()].sort((a, b) => a.score - b.score);
}

/** 바닥판은 8mm 칸에 맞춰 놓아야 여러 장의 스터드가 이어진다 */
function spotOnGround(world: BuildWorld, hand: Hand, { point }: Target): Spot {
  const turn = turnToward(FACING_UP, FACING_UP, hand.spin);
  const { low, high } = turnBox(hand.shape.bounds, turn);
  const snap = (axis: 0 | 2) => Math.round((point[axis] - (high[axis] - low[axis]) / 2) / PITCH) * PITCH - low[axis];
  const draft: BrickDraft = { part: hand.part, color: hand.color, at: [snap(0), -low[1], snap(2)], turn };
  return { draft, fits: world.canPlace(solidOf(draft, hand.shape, true)) };
}

/** 빈 덩어리 장면의 첫 브릭. 든 면이 아래를 보게 해서 격자 위 8mm 칸에 맞춘다 */
export function spotOnGrid(hand: Hand, point: Steps): Spot {
  const turn = turnToward(hand.face.facing, FACING_DOWN, hand.spin);
  const { low, high } = turnBox(hand.shape.bounds, turn);
  const snap = (axis: 0 | 2) => Math.round((point[axis] - (high[axis] - low[axis]) / 2) / PITCH) * PITCH - low[axis];
  return { draft: { part: hand.part, color: hand.color, at: [snap(0), -low[1], snap(2)], turn }, fits: true };
}

/**
 * 가리킨 곳에서 가장 가까운 자리를 찾는다. 들어가지 않으면 가장 가까운 자리를 들어가지 않는다고 알려 준다.
 * 가운데를 맞출 수 없으면 가리킨 스터드를 덮는 다른 자리까지 본다.
 */
export function findSpot(world: BuildWorld, hand: Hand, target: Target, without?: number): Spot | null {
  if (hand.isGround) return spotOnGround(world, hand, target);
  const firstFit = (candidates: readonly Candidate[], farthestScore: number): Spot | null => {
    for (const { draft, score } of candidates.slice(0, MOST_TRIES)) {
      if (score > farthestScore) break;
      if (world.canPlace(solidOf(draft, hand.shape, false), without)) return { draft, fits: true };
    }
    return null;
  };

  const centered = listCandidates(world, hand, target, { aside: CENTERED, reach: FARTHEST });
  const spot = firstFit(centered, (centered[0]?.score ?? 0) + DODGE);
  if (spot) return spot;
  const hooked = listCandidates(world, hand, target, { aside: Infinity, reach: PITCH / 2 });
  const nearest = centered[0] ?? hooked[0];
  return firstFit(hooked, Infinity) ?? (nearest ? { draft: nearest.draft, fits: false } : null);
}
