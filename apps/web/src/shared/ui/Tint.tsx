/** 작은 그림의 가장 밝은 곳이 흰색보다 어둡다. 그만큼 밝혀야 고른 색과 비슷해진다 */
const BRIGHTEN = 1.1;

/** 밝기만 있는 그림에 고른 색을 곱한다. 색을 바꾸면 목록 전체가 함께 바뀐다 */
export function Tint({ id, color }: { id: string; color: string }) {
  const [red, green, blue] = [1, 3, 5].map((start) => (parseInt(color.slice(start, start + 2), 16) / 255) * BRIGHTEN);
  return (
    <svg className="absolute size-0" aria-hidden="true">
      <filter id={id} colorInterpolationFilters="sRGB">
        <feColorMatrix values={`${red} 0 0 0 .04 0 ${green} 0 0 .04 0 0 ${blue} 0 .04 0 0 0 1 0`} />
      </filter>
    </svg>
  );
}
