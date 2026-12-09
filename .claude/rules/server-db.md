---
paths:
  - "apps/api/**"
---
# 서버 DB 규칙 (PostgreSQL)

## 이름
- 테이블: `{context}_{복수 명사}` — Django 기본(`pricing_price_snapshots` 는 `db_table` 명시).
- 컬럼 snake_case. FK 는 `{대상}_id`. boolean 은 `is_`/`has_`. 시각은 `_at`, 날짜는 `_on`.
- 인덱스 `ix_{table}_{cols}`, 유니크 `uq_{table}_{cols}`, 체크 `ck_{table}_{rule}` — 이름을 명시한다.

## 타입
| 값 | 타입 |
|---|---|
| ID | `bigint` identity(내부) + Relay 전역 ID 는 인코딩으로. 외부 노출 식별자는 `uuid` 별도 |
| 돈 | `integer`(원). `numeric`·`float` 금지 |
| 시각 | `timestamptz`(UTC 저장) |
| 열거 | `text` + CheckConstraint (Postgres enum 타입은 쓰지 않는다 — 값 추가가 마이그레이션을 막는다) |
| 치수 | `integer` mm |
| 자유 형식 | `jsonb` 는 외부 원본 보관용만. 조회 조건에 쓰는 값은 컬럼으로 |

## 무결성
- 규칙은 **DB 제약으로도** 건다: NOT NULL, FK(같은 context 안), UNIQUE, CHECK(`price >= 0`, `status in (...)`).
- 중복 방지는 애플리케이션 if 문이 아니라 유니크 제약 + `IntegrityError` 처리(`concurrency.md`).
- 소프트 삭제는 게시물·댓글에만(`deleted_at`). 개인정보는 탈퇴 시 하드 삭제 또는 익명화(`legal.md` §7).

## 조회
- N+1 금지: `select_related`/`prefetch_related` 또는 DataLoader. 테스트에서 `assertNumQueries` 로 고정.
- 목록은 커서(keyset) 페이지네이션: `(sort_key, id)` 복합 인덱스. `OFFSET` 큰 값 금지.
- 시계열(`price_snapshots`): `(set_id, seller_id, captured_at desc)` 인덱스. 1년 넘으면 일 단위 집계 테이블로 롤업 후 원본 삭제(배치).
- 한글 검색: `pg_trgm` GIN 인덱스(세트 이름·한글 이름). 커지면 Meilisearch.
- 풀스캔 위험 쿼리는 `EXPLAIN (ANALYZE, BUFFERS)` 결과를 스펙 Integration 에 붙인다.

## 연결·성능
- 커넥션 풀(pgbouncer transaction mode 또는 Django `CONN_MAX_AGE`). Celery worker 는 동시성 × 1 커넥션을 넘지 않게.
- `statement_timeout` 기본 5s(배치는 태스크별로 늘림), `idle_in_transaction_session_timeout` 30s.

## 데이터
- 운영 DB 에 직접 쿼리로 데이터를 고치지 않는다 — 데이터 마이그레이션 또는 관리 명령으로(`migration.md`).
- 백업: 일 1회 스냅샷 + PITR. 복구 리허설을 분기마다.
- 개인정보 컬럼은 최소화하고 로그·에러 리포트에 남기지 않는다.
