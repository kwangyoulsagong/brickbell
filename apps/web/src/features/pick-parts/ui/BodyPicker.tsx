'use client';

import { FacePicture, FACES, SKIN_COLORS, type DesignStore, type FigurePicks } from '@/entities/figure';
import { ColorSwatches, Tile } from '@/shared/ui';

export function BodyPicker({ store, picks }: { store: DesignStore; picks: FigurePicks }) {
  return (
    <div className="flex flex-col gap-4">
      <ColorSwatches
        label="피부색"
        colors={SKIN_COLORS}
        value={picks.skin}
        onChange={(skin) => store.changePicks({ skin })}
      />
      <div role="group" aria-label="표정" className="grid grid-cols-4 gap-3">
        {FACES.map((face) => (
          <Tile
            key={face}
            label={face}
            isSelected={face === picks.face && !picks.parts.skull}
            onClick={() =>
              // 특별한 얼굴을 쓴 채로 표정을 고르면 우리 얼굴로 돌아온다
              store.changePicks({ face, parts: { ...picks.parts, skull: null } })
            }
            className="p-2"
          >
            <FacePicture face={face} skin={picks.skin} />
          </Tile>
        ))}
      </div>
    </div>
  );
}
