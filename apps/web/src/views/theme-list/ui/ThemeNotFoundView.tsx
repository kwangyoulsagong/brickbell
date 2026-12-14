import { buttonVariants } from 'design-system';
import Link from 'next/link';
import { CATALOG_PATH } from '../lib/themeAddress';
import { PageTitle } from './PageTitle';

export function ThemeNotFoundView() {
  return (
    <div className="flex flex-col items-start gap-4">
      <PageTitle>찾는 테마가 없어요</PageTitle>
      <Link href={CATALOG_PATH} className={buttonVariants()}>
        카탈로그 보기
      </Link>
    </div>
  );
}
