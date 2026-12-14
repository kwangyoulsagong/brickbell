# BB-0 관심 세트 담기와 모아 보기 — db

맡는 완료 조건: AC-3, AC-10 · 루트: [README.md](README.md)

지금은 담은 기록을 둘 곳이 없다. 테이블 하나를 새로 만든다.

## Table Explanation (테이블 정의)

`wishlist_wishes` 한 행은 "한 사람이 세트 하나를 담았다"이다. 빼면 행을 지운다. 뺀 기록은 남기지 않는다.

| 컬럼 | 타입 | NULL | 설명 |
|---|---|:--:|---|
| `id` | bigint identity | | |
| `user_id` | bigint FK | | `accounts.User`. 탈퇴하면 함께 지운다 |
| `set_id` | bigint | | 세트 ID. 다른 context 라 FK 는 걸지 않는다 |
| `client_mutation_id` | uuid | | 같은 요청이 다시 왔는지 본다 |
| `created_at` | timestamptz | | 담은 시각, UTC |

## Feature Description (데이터 규칙 정의)

- 유니크 `uq_wishlist_wishes_user_id_set_id` — 같은 세트를 두 번 담는 것을 DB 가 막는다.
- 유니크 `uq_wishlist_wishes_user_id_client_mutation_id` — 재전송을 막는다 (concurrency.md).
- 인덱스 `ix_wishlist_wishes_user_id_created_at_id` — 내 목록을 최근 순으로 읽는다. 담은 시각이 같으면 `id` 로 순서를 가른다.
- 개인정보다. 누가 무엇을 원하는지 드러난다. 로그에 남기지 않고, 탈퇴하면 바로 지운다 (legal.md §7).

## Migration Specs (마이그레이션 정의)

| # | 하는 일 | 종류 | 잠금 위험 |
|---|---|---|---|
| 1 | `wishlist_wishes` 테이블 · 유니크 2개 · 인덱스 1개 | 스키마 — 새 테이블 | 없음 (빈 테이블) |

- 되돌리기: 테이블을 지운다. 공개한 뒤에는 담은 목록이 사라지므로 되돌리지 않는다.

## Integration (사용처 · 락)

- `wishlist` 만 쓰고 읽는다. 알림이 필요하면 `alerting` 이 이 테이블을 직접 읽지 않고 `wishlist` 에 묻는다.
- 같은 담기가 동시에 오면 `ON CONFLICT DO NOTHING` 으로 하나만 남는다. 락은 필요 없다.
