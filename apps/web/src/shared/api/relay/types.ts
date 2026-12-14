import type { OperationType } from 'relay-runtime';

/** 서버 컴포넌트가 클라이언트 컴포넌트로 넘기는 쿼리 결과. 그대로 직렬화된다. */
export interface ServerQuery<TQuery extends OperationType> {
  variables: TQuery['variables'];
  data: TQuery['response'];
}
