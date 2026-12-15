import { BRICK_AUTHORS } from '@/entities/brick';
import { PartCredit } from '@/shared/ui';
import { BuildStudio } from './BuildStudio';

const LINK =
  'text-link outline-focus relative whitespace-nowrap underline underline-offset-2 before:absolute before:-inset-x-1 before:-inset-y-4 focus-visible:outline-3 focus-visible:outline-offset-2';

export function BuildView() {
  return (
    <>
      <noscript>
        <p className="mb-4 font-bold">이 화면은 자바스크립트가 필요해요</p>
      </noscript>
      <BuildStudio />
      <div className="mt-8 flex flex-col gap-2">
        <p className="text-13 text-secondary leading-5">
          만든 것은 이 기기에만 남아요. 실제 부품과 색이나 모양이 다를 수 있고, 실물로는 약해서 무너질 수 있어요.
          BrickBell 은 LEGO Group 과 관계없는 독립 사이트예요.
        </p>
        <PartCredit authors={BRICK_AUTHORS} />
        {/* 출처 표시는 CSV 를 쓰는 조건이다 — legal.md §2 */}
        <p className="text-13 text-secondary leading-5">
          테마별 부품 목록 출처:{' '}
          <a href="https://rebrickable.com" className={LINK}>
            Rebrickable
          </a>
        </p>
      </div>
    </>
  );
}
