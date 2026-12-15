import { buildMetadata, BuildView } from '@/views/brick-builder';

export const metadata = buildMetadata;

export default function BuildPage() {
  return <BuildView />;
}
