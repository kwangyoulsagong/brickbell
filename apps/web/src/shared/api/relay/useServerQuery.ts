'use client';

import { useMemo } from 'react';
import { useLazyLoadQuery, useRelayEnvironment } from 'react-relay';
import { createOperationDescriptor, getRequest, type GraphQLTaggedNode, type OperationType } from 'relay-runtime';
import type { ServerQuery } from './types';

/** 서버가 받아 둔 결과를 store 에 넣고 읽는다. 브라우저에서 같은 요청을 다시 보내지 않는다. */
export function useServerQuery<TQuery extends OperationType>(
  query: GraphQLTaggedNode,
  serverQuery: ServerQuery<TQuery>,
): TQuery['response'] {
  const environment = useRelayEnvironment();

  useMemo(() => {
    const operation = createOperationDescriptor(getRequest(query), serverQuery.variables);
    environment.commitPayload(operation, serverQuery.data as Parameters<typeof environment.commitPayload>[1]);
  }, [environment, query, serverQuery]);

  return useLazyLoadQuery<TQuery>(query, serverQuery.variables, { fetchPolicy: 'store-only' });
}
