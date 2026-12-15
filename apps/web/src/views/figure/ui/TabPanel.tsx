import { useState } from 'react';
import { findPart, type DesignStore, type FigurePicks } from '@/entities/figure';
import { BodyPicker, PartPicker } from '@/features/pick-parts';
import { ChoiceChip } from '@/shared/ui';
import { STUDIO_TABS, type StudioSection, type StudioTab } from '../model/studioTabs';

interface TabPanelProps {
  tab: StudioTab;
  store: DesignStore;
  picks: FigurePicks;
}

/** 이미 고른 것이 있는 묶음부터 연다. 바꾸러 왔을 가능성이 크다 */
function firstSection(sections: readonly StudioSection[], picks: FigurePicks): StudioSection | undefined {
  const worn = Object.values(picks.parts).map(findPart);
  const isWorn = ({ kind, group }: StudioSection) =>
    worn.some((part) => part && part.kind === kind && (!group || part.group === group));
  return sections.find(isWorn) ?? sections[0];
}

export function TabPanel({ tab, store, picks }: TabPanelProps) {
  const sections = STUDIO_TABS.find(({ id }) => id === tab)?.sections ?? [];
  const [section, setSection] = useState(() => firstSection(sections, picks));
  if (!section) return null;

  return (
    <div className="flex flex-col gap-3 md:h-full md:min-h-0">
      {sections.length > 1 ? (
        <div
          role="group"
          aria-label="종류"
          className="-mx-4 flex shrink-0 [scrollbar-width:none] gap-2 overflow-x-auto px-4 py-1"
        >
          {sections.map((option) => (
            <ChoiceChip key={option.id} isSelected={option.id === section.id} onClick={() => setSection(option)}>
              {option.label}
            </ChoiceChip>
          ))}
        </div>
      ) : null}
      {section.kind ? (
        // 묶음을 바꾸면 맨 위부터 보여 준다
        <PartPicker
          key={section.id}
          store={store}
          picks={picks}
          kind={section.kind}
          group={section.group}
          label={section.label}
        />
      ) : (
        <BodyPicker store={store} picks={picks} />
      )}
    </div>
  );
}
