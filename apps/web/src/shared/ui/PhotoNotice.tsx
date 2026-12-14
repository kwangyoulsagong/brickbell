import { PHOTO_REMOVAL_URL } from '../config';

/** 제품 사진이 있는 화면에 저작권과 삭제 요청할 곳을 알린다 — legal.md §3 */
export function PhotoNotice() {
  return (
    <p className="text-13 text-secondary mt-2 leading-5">
      사진 저작권은 LEGO Group 에 있어요. BrickBell 은 LEGO Group 과 관계없는 독립 사이트예요.{' '}
      <a
        href={PHOTO_REMOVAL_URL}
        target="_blank"
        rel="noreferrer"
        // 글자는 한 줄이지만 누르는 높이는 44px 다. 위아래 글자는 밀리지 않는다
        className="text-link outline-focus relative whitespace-nowrap underline underline-offset-2 before:absolute before:-inset-x-1 before:-inset-y-4 focus-visible:outline-3 focus-visible:outline-offset-2"
      >
        사진 삭제 요청
      </a>
    </p>
  );
}
