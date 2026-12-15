import { FIGURE_SHAPE, LDRAW_AUTHORS } from '@/entities/figure';
import { PartCredit } from '@/shared/ui';
import { FigureStudio } from './FigureStudio';

export function FigureView({ todaysTheme }: { todaysTheme: string }) {
  return (
    <>
      <noscript>
        <p className="mb-4 font-bold">이 화면은 자바스크립트가 필요해요</p>
      </noscript>
      <FigureStudio todaysTheme={todaysTheme} />
      <div className="mt-8 flex flex-col gap-2">
        <p className="text-13 text-secondary leading-5">
          다른 브랜드 로고, 유명인, 남의 캐릭터는 넣지 마세요. 그린 것은 이 기기에만 남아요. 실제 부품과 색이나 모양이
          다를 수 있어요. BrickBell 은 LEGO Group 과 관계없는 독립 사이트예요.
        </p>
        {FIGURE_SHAPE === 'minifigure' ? <PartCredit authors={LDRAW_AUTHORS} /> : null}
      </div>
    </>
  );
}
