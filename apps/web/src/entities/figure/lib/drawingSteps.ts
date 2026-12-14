import { colorName, PAPER_COLOR } from '../model/palette';
import type { FigureOperation } from '../model/types';

export const STEP_LIMIT = 6;

export interface DrawingStep {
  label: string;
  /** 처음부터 이만큼 그린 모습이 이 단계다 */
  operationCount: number;
}

interface Group {
  first: FigureOperation;
  size: number;
  isMerged: boolean;
}

const isSameStroke = (a: FigureOperation, b: FigureOperation) =>
  a.type === 'stroke' && b.type === 'stroke' && a.color === b.color;

function describe({ first, isMerged }: Group): string {
  if (isMerged) return '이어서';
  if (first.type === 'word') return `"${first.word}"`;
  if (first.color === PAPER_COLOR) return '지우기';
  return `${colorName(first.color)} ${first.type === 'sticker' ? first.sticker : '선'}`;
}

/** 이어 그린 같은 색은 한 단계다. 여섯을 넘으면 합쳤을 때 가장 작은 이웃부터 합친다 */
export function drawingSteps(operations: readonly FigureOperation[]): DrawingStep[] {
  const groups: Group[] = [];
  for (const operation of operations) {
    const last = groups.at(-1);
    if (last && isSameStroke(last.first, operation)) last.size += 1;
    else groups.push({ first: operation, size: 1, isMerged: false });
  }

  while (groups.length > STEP_LIMIT) {
    const pairSizes = groups.slice(1).map((group, index) => group.size + (groups[index]?.size ?? 0));
    const smallest = pairSizes.indexOf(Math.min(...pairSizes));
    const [before, after] = groups.slice(smallest, smallest + 2);
    if (!before || !after) break;
    groups.splice(smallest, 2, { first: before.first, size: before.size + after.size, isMerged: true });
  }

  let operationCount = 0;
  return groups.map((group) => {
    operationCount += group.size;
    return { label: describe(group), operationCount };
  });
}
