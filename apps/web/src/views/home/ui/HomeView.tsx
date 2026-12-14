import { buttonVariants } from 'design-system';
import Image from 'next/image';
import Link from 'next/link';
import { CATALOG_PATH } from '@/entities/theme';
import { FIGURE_PATH } from '@/shared/config';
import { PageTitle } from '@/shared/ui';

interface HomeViewProps {
  todaysTheme: string;
  /** 움직이지 않는 그림 한 장. 여기서는 3D 를 받지 않는다 */
  figureImage: string;
}

export function HomeView({ todaysTheme, figureImage }: HomeViewProps) {
  return (
    <>
      <PageTitle>오늘은 어떤 피겨를 만들까요?</PageTitle>
      <p className="text-secondary mt-2">그리는 대로 3D 로 입혀 볼 수 있어요. 로그인하지 않아도 돼요.</p>
      <section className="bg-surface-card mt-6 flex flex-col items-center gap-4 rounded-xl p-5 md:flex-row md:justify-between md:p-8">
        <Image
          src={figureImage}
          alt=""
          width={200}
          height={213}
          unoptimized
          loading="eager"
          className="shrink-0 md:order-last"
        />
        <div className="w-full min-w-0">
          <p className="text-13 text-secondary">오늘의 주제</p>
          <p className="text-28 mt-1 leading-[1.25] font-extrabold tracking-[-0.025em] text-balance">{todaysTheme}</p>
          <Link href={FIGURE_PATH} className={buttonVariants({ size: 'lg', className: 'mt-4 w-full md:w-auto' })}>
            만들러 가기
          </Link>
        </div>
      </section>
      <section className="mt-10 flex items-center justify-between gap-4">
        <h2 className="text-20 font-extrabold tracking-[-0.025em]">세트 구경하기</h2>
        <Link href={CATALOG_PATH} className={buttonVariants({ variant: 'secondary' })}>
          카탈로그 보기
        </Link>
      </section>
    </>
  );
}
