'use client';

import { useState, type ReactNode } from 'react';
import { RelayEnvironmentProvider } from 'react-relay';
import { Environment, Network, RecordSource, Store } from 'relay-runtime';
import { fetchGraphQL } from './fetchGraphQL';

function createEnvironment(): Environment {
  return new Environment({
    // 지금은 공개 데이터만 읽는다. 관리자로 로그인한 브라우저에서 쿠키가 딸려 가면 서버가 CSRF 로 막는다.
    network: Network.create((request, variables) =>
      fetchGraphQL('/graphql', request, variables, { credentials: 'omit' }),
    ),
    store: new Store(new RecordSource()),
  });
}

/** 서버에서 그릴 때는 요청마다, 브라우저에서는 한 번만 store 를 만든다. 사용자끼리 데이터가 섞이지 않는다. */
export function RelayProvider({ children }: { children: ReactNode }) {
  const [environment] = useState(createEnvironment);
  return <RelayEnvironmentProvider environment={environment}>{children}</RelayEnvironmentProvider>;
}
