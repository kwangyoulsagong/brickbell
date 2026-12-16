import type { GraphQLResponseWithData, RequestParameters, Variables } from 'relay-runtime';

// relay-runtime 의 PayloadError 에는 extensions 가 없다. 서버는 extensions.code 를 붙여 보낸다
type ServerResponse = Omit<GraphQLResponseWithData, 'errors'> & {
  errors?: { message: string; extensions?: unknown }[];
};

/** GraphQL 이 errors 로 답한 에러. 서버가 붙인 `extensions.code` 를 함께 들고 있다. */
type GraphQLResponseError = Error & { codes: readonly string[] };

function isGraphQLResponseError(error: unknown): error is GraphQLResponseError {
  return error instanceof Error && 'codes' in error && Array.isArray(error.codes);
}

/** 서버가 이 코드로 답해서 실패했는가 */
export function hasErrorCode(error: unknown, code: string): boolean {
  return isGraphQLResponseError(error) && error.codes.includes(code);
}

function readCode(extensions: unknown): string | null {
  if (typeof extensions !== 'object' || extensions === null || !('code' in extensions)) return null;
  return typeof extensions.code === 'string' ? extensions.code : null;
}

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
  const result = (await response.json()) as ServerResponse;
  if (result.errors?.length) {
    const message = `${request.name}: ${result.errors.map((error) => error.message).join(', ')}`;
    const codes = result.errors.map((error) => readCode(error.extensions)).filter((code) => code !== null);
    throw Object.assign(new Error(message), { codes }) satisfies GraphQLResponseError;
  }
  return result;
}
