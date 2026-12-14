import {
  FIGURE_PARTS,
  findPart,
  type BodyArea,
  type FigurePicks,
  type HandheldGroup,
  type PartKind,
} from '@/entities/figure';
import type { IconName } from '@/shared/ui';

export type StudioTab = 'torso' | 'face' | 'hair' | 'hat' | 'body' | 'legs' | 'hand';

/** 탭 안의 한 묶음. kind 가 없으면 표정과 피부다 */
export interface StudioSection {
  id: string;
  label: string;
  kind?: PartKind;
  group?: HandheldGroup;
}

interface TabContent {
  id: StudioTab;
  label: string;
  icon: IconName;
  sections: readonly StudioSection[];
}

const held = (group: HandheldGroup, label: string): StudioSection => ({ id: group, label, kind: 'handheld', group });

const ALL_TABS: readonly TabContent[] = [
  { id: 'torso', label: '상체', icon: 'torso', sections: [] },
  {
    id: 'face',
    label: '얼굴',
    icon: 'face',
    sections: [
      { id: 'expression', label: '표정과 피부' },
      { id: 'skull', label: '특별한 얼굴', kind: 'skull' },
    ],
  },
  { id: 'hair', label: '머리', icon: 'hair', sections: [{ id: 'hair', label: '머리카락', kind: 'hair' }] },
  {
    id: 'hat',
    label: '모자',
    icon: 'hat',
    sections: [
      { id: 'headwear', label: '모자와 투구', kind: 'headwear' },
      { id: 'extra', label: '장식', kind: 'extra' },
    ],
  },
  {
    id: 'body',
    label: '몸',
    icon: 'cape',
    sections: [
      { id: 'neckwear', label: '망토와 등', kind: 'neckwear' },
      { id: 'arms', label: '팔', kind: 'arms' },
      { id: 'hips', label: '허리', kind: 'hips' },
    ],
  },
  {
    id: 'legs',
    label: '다리',
    icon: 'legs',
    sections: [
      { id: 'legs', label: '다리', kind: 'legs' },
      { id: 'feet', label: '신발', kind: 'feet' },
    ],
  },
  {
    id: 'hand',
    label: '손',
    icon: 'hand',
    sections: [
      held('tool', '도구'),
      held('food', '음식'),
      held('play', '악기와 놀이'),
      held('blade', '무기와 방패'),
      held('effect', '불꽃'),
      { id: 'beside', label: '옆에 두기', kind: 'beside' },
    ],
  },
];

/** 인형 모양일 때는 비어 있는 묶음이 있다. 다리는 부품이 없어도 색을 고른다 */
const hasChoices = ({ kind, group }: StudioSection) =>
  !kind || kind === 'legs' || FIGURE_PARTS.some((part) => part.kind === kind && (!group || part.group === group));

export const STUDIO_TABS: readonly TabContent[] = ALL_TABS.map((tab) => ({
  ...tab,
  sections: tab.sections.filter(hasChoices),
}));

/** 피겨에서 누른 곳을 바꾸는 탭. 모자를 썼으면 머리를 눌렀을 때 모자가 열린다 */
export function tabForArea(area: BodyArea, picks: FigurePicks): StudioTab {
  if (area !== 'head') return area;
  if (picks.parts.skull) return 'face';
  return findPart(picks.parts.head)?.kind === 'headwear' ? 'hat' : 'hair';
}

/** 주소의 ?tab 에서 읽는다. 모르는 값이면 상체를 연다 */
export function readTab(value: string | null): StudioTab {
  return STUDIO_TABS.find(({ id }) => id === value)?.id ?? 'torso';
}
