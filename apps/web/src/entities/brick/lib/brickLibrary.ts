import { unzip } from '@/shared/lib';
import { brickFileUrl } from '../model/parts';
import { readBrickFile, type BrickShape } from './brickFile';

const loading = new Map<string, Promise<BrickShape>>();

/** 받은 부품은 다시 받지 않는다. 실패한 것은 잊어서 다시 누르면 다시 받는다 */
export function loadBrickShape(id: string): Promise<BrickShape> {
  const known = loading.get(id);
  if (known) return known;
  const request = fetch(brickFileUrl(id), { priority: 'high' }).then(async (response) => {
    if (!response.ok || !response.body) throw new Error(`부품 파일을 받지 못했다: ${response.status} ${id}`);
    return readBrickFile(await unzip(response.body));
  });
  loading.set(id, request);
  request.catch(() => loading.delete(id));
  return request;
}

export interface LoadedShapes {
  shapes: Map<string, BrickShape>;
  failed: string[];
}

export async function loadBrickShapes(ids: Iterable<string>): Promise<LoadedShapes> {
  const unique = [...new Set(ids)];
  const results = await Promise.allSettled(unique.map(loadBrickShape));
  const loaded: LoadedShapes = { shapes: new Map(), failed: [] };
  results.forEach((result, index) => {
    const id = unique[index] ?? '';
    if (result.status === 'fulfilled') loaded.shapes.set(id, result.value);
    else loaded.failed.push(id);
  });
  return loaded;
}
