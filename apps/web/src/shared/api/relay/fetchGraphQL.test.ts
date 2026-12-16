import type { RequestParameters } from 'relay-runtime';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchGraphQL, hasErrorCode } from './fetchGraphQL';

const request = { name: 'HomeViewQuery', text: '{ health }' } as RequestParameters;

function answerWith(body: unknown, status = 200) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json(body, { status })),
  );
}

afterEach(() => vi.unstubAllGlobals());

describe('fetchGraphQL', () => {
  it('서버가 준 data 를 돌려준다', async () => {
    answerWith({ data: { health: 'ok' } });

    await expect(fetchGraphQL('/graphql', request, {})).resolves.toEqual({ data: { health: 'ok' } });
  });

  it('상태 코드가 200 이어도 errors 가 있으면 던진다', async () => {
    answerWith({ data: null, errors: [{ message: '필드가 없어요' }] });

    await expect(fetchGraphQL('/graphql', request, {})).rejects.toThrow('필드가 없어요');
  });

  it('errors 의 extensions.code 를 던진 에러에 담는다', async () => {
    answerWith({
      data: null,
      errors: [{ message: '처음부터 다시 봐 주세요', extensions: { code: 'INVALID_CURSOR' } }],
    });

    const error: unknown = await fetchGraphQL('/graphql', request, {}).catch((thrown: unknown) => thrown);

    expect(hasErrorCode(error, 'INVALID_CURSOR')).toBe(true);
  });

  it('서버가 500 으로 답하면 던진다', async () => {
    answerWith({}, 500);

    await expect(fetchGraphQL('/graphql', request, {})).rejects.toThrow('500');
  });
});
