import type { GraphQLResponseWithData, RequestParameters, Variables } from 'relay-runtime';

/** GraphQL 요청 하나를 보낸다. 실패하면 던진다. 화면은 error.tsx 나 에러 경계가 맡는다. */
export async function fetchGraphQL(
  url: string,
  request: RequestParameters,
  variables: Variables,
  init?: RequestInit,
): Promise<GraphQLResponseWithData> {
  const response = await fetch(url, {
    ...init,
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query: request.text, variables }),
  });
  if (!response.ok) throw new Error(`${request.name}: 서버가 ${response.status} 로 답했다`);

  // 서버와 맞춘 GraphQL 응답 모양이다 (graphql-schema)
  const result = (await response.json()) as GraphQLResponseWithData;
  if (result.errors?.length) {
    throw new Error(`${request.name}: ${result.errors.map((error) => error.message).join(', ')}`);
  }
  return result;
}
