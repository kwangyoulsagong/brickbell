---
paths:
  - "apps/api/**"
---
# 락 규칙

## 고르는 순서 (위가 먼저)
1. **유니크 제약** — 중복 생성 방지는 이것으로 끝난다(관심 세트, 좋아요, 알림 구독).
2. **원자적 갱신** — `F()` 표현식, `UPDATE ... SET count = count + 1`. 읽고 더해 쓰지 않는다.
3. **낙관적 락** — 사람이 편집하는 것(게시글·관리자 입력 단종일): `version` 컬럼, `UPDATE ... WHERE id=? AND version=?` 0행이면 충돌 응답.
4. **비관적 락** — `select_for_update()`: 같은 행을 읽고 판단해 바꿔야 하는데 1~3 으로 안 될 때만. 트랜잭션 안에서, 짧게.
5. **advisory lock** — DB 행이 없는 작업 단위 직렬화(배치 1개만 실행): `pg_try_advisory_xact_lock(key)`.
6. **Redis 락** — 여러 프로세스에 걸친 짧은 상호배제·호출 제한(아래).

## 규칙
- `select_for_update(nowait=True)` 또는 `skip_locked=True` 를 기본으로 — 기다리며 쌓이지 않게. 대기가 필요하면 `lock_timeout` 3s.
- 여러 행을 잠글 때는 **항상 같은 순서**(id 오름차순)로 — 교착 방지.
- 락을 잡은 채 외부 호출·사용자 입력 대기 금지.
- 배치: 같은 태스크가 겹쳐 돌지 않게 advisory lock 또는 Redis 락(`SET key token NX PX ttl`). 해제는 토큰 비교 후 삭제(Lua).

## 이 서비스의 정해진 자리
| 자리 | 방법 |
|---|---|
| 쿠팡 API 호출 제한(사이트 전체 시간당 8회) | Redis 토큰 버킷(Lua 원자 연산). 토큰 없으면 대기열로, 403·429 오면 버킷을 비우고 1시간 차단 — `legal.md` §2 |
| 가격 새로고침 버튼(세트별 15~30분) | Redis `SET refresh:{set_id} 1 NX EX 1800` 성공한 요청만 수행(single-flight). 실패하면 남은 시간 응답 |
| 가격 갱신 배치 | `pg_try_advisory_lock(hash('pricing.refresh'))` 실패하면 이번 회차 건너뜀 |
| 관심 세트·좋아요 | 유니크 제약 + `ON CONFLICT DO NOTHING`(`bulk_create(ignore_conflicts=True)`) |
| 조회수·좋아요 수 | `F('count') + 1`, 정확도가 덜 중요하면 Redis INCR 후 주기 반영 |
| 단종일·게시글 편집 | 낙관적 락(`version`) |
| 알림 발송 | outbox 행 `select_for_update(skip_locked=True)` 로 워커끼리 나눠 가짐 |

## 테스트
- 경쟁 상황은 스레드 2개 + `TransactionTestCase` 로 재현하고, 결과가 1건인지 단언한다.
