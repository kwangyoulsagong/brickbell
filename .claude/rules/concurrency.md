---
paths:
  - "apps/api/**"
  - "apps/web/src/features/**"
---
# 동시성 규칙

## 전제
- 같은 요청이 **두 번 이상** 올 수 있다(더블 클릭, 재시도, 네트워크 재전송).
- Celery 는 **최소 1회(at-least-once)** 실행이다. 같은 태스크가 두 번 돌 수 있다.
- 여러 워커·여러 인스턴스가 동시에 같은 데이터를 만진다.

## 멱등성
- 모든 mutation 과 태스크는 다시 실행해도 결과가 같아야 한다.
- 생성 mutation 은 클라이언트가 `clientMutationId`(UUID)를 보내고, 서버는 `(user_id, client_mutation_id)` 유니크로 중복을 막는다(관심 세트·댓글·제보).
- 태스크 인자는 ID 와 기준 시각만(객체 직렬화 금지). 처리 전 "이미 처리됨" 상태를 확인한다.
- 알림 발송: `deliveries` 에 `(subscription_id, trigger_key)` 유니크 — 같은 단종일·같은 목표가 도달로 두 번 보내지 않는다.
- 가격 기록: `(set_id, seller_id, captured_bucket)` 유니크로 같은 회차 중복 저장 방지.

## Celery
- `acks_late=True` + `reject_on_worker_lost=True`, 재시도는 지수 백오프 + 지터, 최대 횟수 명시.
- 실패해도 다시 시도하면 안 되는 오류(입력 오류, 403 차단)는 재시도하지 않고 기록만.
- 태스크 시간 제한(`soft_time_limit`)을 둔다. 긴 작업은 청크로 나눠 체인.
- 주기 작업(beat)은 실행 겹침을 락으로 막는다(`lock.md`).
- 큐 분리: `default`(가벼움) · `pricing`(외부 API, 동시성 1) · `alerts`(발송). 외부 호출 제한이 있는 큐는 동시성을 1로.

## 경쟁 상황 패턴
| 상황 | 해법 |
|---|---|
| 읽고 → 판단하고 → 쓰기 | 조건부 UPDATE 한 문장 또는 `select_for_update` |
| 없으면 만들기 | `get_or_create` 대신 유니크 제약 + `INSERT ... ON CONFLICT` |
| 카운터 | `F()` 원자 갱신 |
| 같은 외부 호출 몰림(새로고침) | single-flight 락 + 결과 캐시(`lock.md`) |
| 캐시 갱신 몰림 | 만료 직전 한 요청만 재계산(락) + 나머지는 이전 값 |

## 비동기 파이썬
- Django 뷰는 동기 기본. Strawberry 는 동기 resolver 를 쓴다(async 를 섞으면 ORM 호출이 `sync_to_async` 투성이가 된다). 외부 I/O 가 많은 곳(배치)만 `httpx` 비동기 + `asyncio.gather` 로 묶되 동시성 상한(`Semaphore`)을 둔다.

## 프론트
- mutation 진행 중 버튼 비활성(`isInFlight`). 빠른 연속 클릭(하트)은 마지막 상태만 보내도록 300ms 디바운스 + 낙관적 갱신.
- 응답 순서 역전: 오래된 응답이 새 상태를 덮지 않게 Relay 의 최신 요청만 반영(refetch 는 `fetchKey`).

## 테스트
- 같은 mutation 을 동시에 2번 보내 결과 1건, 같은 태스크를 2번 실행해 부수효과 1회를 단언한다.
