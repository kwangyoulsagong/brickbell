import 'server-only';
import { unstable_cache } from 'next/cache';
import { getRequest, type GraphQLTaggedNode, type OperationType } from 'relay-runtime';
import { fetchGraphQL } from './fetchGraphQL';
import type { ServerQuery } from './types';

const API_ORIGIN = process.env.API_ORIGIN ?? 'http://127.0.0.1:4800';

/** 서버 컴포넌트에서 쿼리를 실행한다. 결과를 클라이언트 컴포넌트의 useServerQuery 에 넘긴다. */
export async function loadServerQuery<TQuery extends OperationType>(
  query: GraphQLTaggedNode,
  variables: TQuery['variables'],
): Promise<ServerQuery<TQuery>> {
  const result = await fetchGraphQL(`${API_ORIGIN}/graphql`, getRequest(query).params, variables);
  return { variables, data: result.data as TQuery['response'] };
}

/**
 * 누구에게나 같은 공개 데이터를 받아 revalidateSeconds 동안 다시 쓴다.
 * fetch 캐시는 200 으로 온 GraphQL 에러까지 담아 둔다. 여기서는 던져진 실패가 담기지 않는다.
 */
export async function loadCachedServerQuery<TQuery extends OperationType>(
  query: GraphQLTaggedNode,
  variables: TQuery['variables'],
  revalidateSeconds: number,
): Promise<ServerQuery<TQuery>> {
  // 개발 중에는 서버 코드가 자주 바뀐다. 옛 답이 남으면 이어 읽기가 실패한다.
  if (process.env.NODE_ENV === 'development') return loadServerQuery<TQuery>(query, variables);

  const cacheKey = ['relay', getRequest(query).params.text ?? '', JSON.stringify(variables)];
  return unstable_cache(() => loadServerQuery<TQuery>(query, variables), cacheKey, { revalidate: revalidateSeconds })();
}
