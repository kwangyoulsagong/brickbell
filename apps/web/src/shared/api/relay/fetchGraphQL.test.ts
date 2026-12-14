import type { RequestParameters } from 'relay-runtime';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchGraphQL } from './fetchGraphQL';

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

  it('서버가 500 으로 답하면 던진다', async () => {
    answerWith({}, 500);

    await expect(fetchGraphQL('/graphql', request, {})).rejects.toThrow('500');
  });
});
