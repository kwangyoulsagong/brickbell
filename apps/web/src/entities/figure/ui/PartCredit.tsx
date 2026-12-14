import { LDRAW_AUTHORS } from '../model/parts';
import { FIGURE_SHAPE } from '../model/shapeSetting';

// 글자는 한 줄이지만 누르는 높이는 44px 다. 위아래 글자는 밀리지 않는다
const LINK =
  'text-link outline-focus relative whitespace-nowrap underline underline-offset-2 before:absolute before:-inset-x-1 before:-inset-y-4 focus-visible:outline-3 focus-visible:outline-offset-2';

/** CC BY 4.0 이 요구하는 표시다. 만든 사람, 주소, 라이선스, 고쳤다는 사실 — legal.md §2 */
export function PartCredit() {
  if (FIGURE_SHAPE === 'doll') return null;

  return (
    <div className="text-13 text-secondary leading-5">
      <p>
        부품 모양:{' '}
        <a href="https://www.ldraw.org" className={LINK}>
          LDraw.org Parts Library
        </a>{' '}
        (
        <a href="https://creativecommons.org/licenses/by/4.0/" className={LINK}>
          CC BY 4.0
        </a>
        ). BrickBell 이 화면에 맞게 고치고 색을 입혔어요.
      </p>
      <details>
        <summary className="outline-focus flex min-h-11 w-fit cursor-pointer items-center font-bold focus-visible:outline-3">
          만든 사람 모두 보기
        </summary>
        <p lang="en">{LDRAW_AUTHORS.join(', ')}</p>
      </details>
    </div>
  );
}
