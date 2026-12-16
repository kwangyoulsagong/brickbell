'use client';

import { useMemo } from 'react';
import { useLazyLoadQuery, useRelayEnvironment } from 'react-relay';
import {
  createOperationDescriptor,
  getRequest,
  type GraphQLTaggedNode,
  type IEnvironment,
  type OperationType,
} from 'relay-runtime';
import type { ServerQuery } from './types';

// 뒤로 오면 Next 가 같은 응답 객체로 화면을 다시 그린다. 다시 넣으면 이어 받은 목록이 첫 24개로 돌아간다.
const committedResponses = new WeakMap<IEnvironment, WeakSet<object>>();

function commitOnce(environment: IEnvironment, query: GraphQLTaggedNode, serverQuery: ServerQuery<OperationType>) {
  const committed = committedResponses.get(environment) ?? new WeakSet<object>();
  committedResponses.set(environment, committed);
  const operation = createOperationDescriptor(getRequest(query), serverQuery.variables);
  // store 가 그사이 비웠으면 다시 넣는다
  const isStillInStore = environment.check(operation).status === 'available';
  if (committed.has(serverQuery) && isStillInStore) return;

  environment.commitPayload(operation, serverQuery.data as Parameters<typeof environment.commitPayload>[1]);
  committed.add(serverQuery);
}

/** 서버가 받아 둔 결과를 store 에 한 번만 넣고 읽는다. 브라우저에서 같은 요청을 다시 보내지 않는다. */
export function useServerQuery<TQuery extends OperationType>(
  query: GraphQLTaggedNode,
  serverQuery: ServerQuery<TQuery>,
): TQuery['response'] {
  const environment = useRelayEnvironment();

  useMemo(() => commitOnce(environment, query, serverQuery), [environment, query, serverQuery]);

  return useLazyLoadQuery<TQuery>(query, serverQuery.variables, { fetchPolicy: 'store-only' });
}
