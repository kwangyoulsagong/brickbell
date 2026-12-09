---
paths:
  - "apps/api/**"
---
# 트랜잭션 규칙

## 경계
- 트랜잭션은 **application 유스케이스에서만** 연다: `with transaction.atomic():`. resolver·태스크·도메인에서 열지 않는다.
- `ATOMIC_REQUESTS` 는 끈다(요청 전체를 트랜잭션으로 묶지 않는다). GraphQL 요청 하나에 여러 mutation 이 와도 각자 경계를 갖는다.
- 트랜잭션 하나 = 집합(aggregate) 하나가 기본. 여러 집합을 함께 바꿔야 하면 이벤트 + 최종 일관성으로 나눈다.

## 짧게
- 트랜잭션 안에서 **외부 호출 금지**: 쿠팡 API, 이메일·푸시 발송, R2 업로드, Celery 직접 발행. 외부 호출은 트랜잭션 밖에서 하고 결과만 안에서 저장한다.
- 목표: 트랜잭션 50ms 이내. 반복문 안의 개별 저장 대신 `bulk_create`/`bulk_update`.

## 커밋 후 실행
- 이벤트 발행·태스크 큐잉·캐시 무효화(`revalidateTag` 호출 포함)는 `transaction.on_commit(lambda: ...)` 로. 롤백되면 실행되지 않아야 한다.
- 커밋 후 작업이 실패해도 데이터는 이미 커밋됐다 → 재시도 가능한 태스크로 만든다(`concurrency.md` 멱등).

## 격리 수준
- 기본 READ COMMITTED. "읽고 판단하고 쓰기"가 경쟁하면 격리 수준을 올리지 말고 **락이나 유니크 제약**으로 푼다(`lock.md`).
- SERIALIZABLE 은 쓰지 않는다(재시도 처리 비용이 크다). 꼭 필요하면 스펙에 사유와 재시도 정책을 적는다.

## 중첩
- 중첩 `atomic()` 은 savepoint 가 된다. 부분 실패를 허용할 때만 의도적으로 쓰고, 예외를 삼키지 않는다.
- 트랜잭션 안에서 `IntegrityError` 를 잡아 계속 진행하려면 그 연산을 내부 `atomic()` 으로 감싼다(안 그러면 바깥 트랜잭션이 깨진다).

## Outbox (알림처럼 놓치면 안 되는 것)
- 같은 트랜잭션에서 `outbox` 행을 함께 쓰고, Celery beat 가 미발송 행을 읽어 보낸 뒤 표시한다. 브로커 장애에도 이벤트를 잃지 않는다.

## 테스트
- 커밋 후 동작은 `TestCase.captureOnCommitCallbacks(execute=True)` 로 검증.
- 롤백 시 부수효과(태스크·메일)가 없는지 단언한다.
