import type { Metadata } from 'next';
import { connection } from 'next/server';
import { loadCachedServerQuery } from '@/shared/api/relay/server';
import { catalogMetadata, CatalogView, catalogViewQuery, NoThemesView, type CatalogViewQuery } from '@/views/catalog';

const REVALIDATE_SECONDS = 3600;

async function loadCatalog() {
  // 빌드할 때는 서버가 꺼져 있다. 요청이 온 뒤에 읽는다.
  await connection();
  return loadCachedServerQuery<CatalogViewQuery>(catalogViewQuery, {}, REVALIDATE_SECONDS);
}

export async function generateMetadata(): Promise<Metadata> {
  return catalogMetadata((await loadCatalog()).data.themes);
}

export default async function ThemesPage() {
  const serverQuery = await loadCatalog();
  return serverQuery.data.themes.length > 0 ? <CatalogView serverQuery={serverQuery} /> : <NoThemesView />;
}
