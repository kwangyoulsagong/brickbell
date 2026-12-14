import { connection } from 'next/server';
import { loadServerQuery } from '@/shared/api/relay/server';
import { HomeView, homeViewQuery } from '@/views/home';

export default async function HomePage() {
  // 서버가 지금 살아 있는지 보여 주는 화면이라 빌드할 때 미리 만들어 두지 않는다
  await connection();
  return <HomeView serverQuery={await loadServerQuery(homeViewQuery, {})} />;
}
