import { findBrickPart, findColor, type PartCount } from '@/entities/brick';
import { PartThumb } from './PartThumb';

/** 섹션의 부품표. 끼운 덩어리는 펼쳐서 브릭으로 센다 */
export function PartsList({
  title,
  brickCount,
  parts,
}: {
  title: string;
  brickCount: number;
  parts: readonly PartCount[];
}) {
  return (
    <>
      <h3 className="text-20 font-extrabold">{title}</h3>
      <p className="text-14 text-secondary mt-1">모두 {brickCount.toLocaleString('ko-KR')}개</p>
      <ul className="mt-3 flex flex-col">
        {parts.map(({ part, color, count }) => (
          <li key={`${part} ${color}`} className="border-default flex items-center gap-3 border-b py-2">
            <PartThumb part={part} color={color} size={56} />
            <div className="min-w-0 flex-1">
              <p lang="en" className="text-14 line-clamp-2 font-bold">
                {findBrickPart(part)?.name ?? part}
              </p>
              <p lang="en" className="text-13 text-secondary">
                {findColor(color)?.name}
              </p>
            </div>
            <span className="font-number text-16 shrink-0 font-extrabold">×{count}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
