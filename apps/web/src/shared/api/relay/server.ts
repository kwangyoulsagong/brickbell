import 'server-only';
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
