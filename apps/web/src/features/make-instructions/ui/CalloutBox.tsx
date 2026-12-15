import { cn } from 'design-system';

interface CalloutBoxProps {
  name: string;
  count: number;
  /** 작은 단계 그림들 */
  pictures: readonly string[];
  side: 'left' | 'right' | 'below';
}

/** 작은 덩어리를 만드는 작은 설명서. 단계 그림 위에 겹치거나, 둘 다 가리면 그림 아래에 따로 놓인다 */
export function CalloutBox({ name, count, pictures, side }: CalloutBoxProps) {
  return (
    <figure
      aria-label={`${name} ${count}개를 먼저 만들어요`}
      className={cn(
        'bg-surface-photo border-default flex gap-2 rounded-md border-2 p-3',
        side === 'below' ? 'mt-3 w-fit' : 'absolute top-[88px]',
        side === 'left' ? 'left-3' : '',
        side === 'right' ? 'right-3' : '',
      )}
    >
      {pictures.map((source, index) => (
        <span key={source.slice(-24) + index} className="relative h-[90px] w-[120px] md:h-[150px] md:w-[200px]">
          {/* 장면을 그린 그림이라 next/image 로 줄일 것이 없다 */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={source} alt={`${index + 1}단계`} className="size-full" />
          <span className="font-number text-16 absolute top-1 left-2 font-extrabold text-[#191f28]">{index + 1}</span>
          {index === pictures.length - 1 ? (
            <span className="font-number text-14 absolute right-2 bottom-1 font-bold text-[#191f28]">×{count}</span>
          ) : null}
        </span>
      ))}
    </figure>
  );
}
