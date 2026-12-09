---
id: BB-{번호}
title: DB > {테이블/무엇}
scope: db
related: [BB-{api 스펙}]
priority: medium
labels: []
created: YYYY-MM-DD
---

## Summary

지금은 {현재 상태}. {무엇을} {어떻게} 바꾼다.

---

## Table Explanation

<!-- 테이블 정의. 한 행이 무엇인지 사람 말로 먼저, 그다음 컬럼 표. -->

`{pricing_price_snapshots}` — {판매처 하나의 한 시점 가격}. {지우거나 고치지 않고 쌓기만 한다}.

| 컬럼 | 타입 | NULL | 기본값 | 설명 |
|---|---|:--:|---|---|
| id | bigint identity | | | |
| {set_id} | bigint | | | `catalog_lego_sets.id` (같은 context 아님 → FK 없이 ID 만) |
| {price} | integer | | | 원 단위. 0 이상 |
| {captured_at} | timestamptz | | now() | UTC |

---

## Feature Description

<!-- 데이터 규칙 정의. 제약 · 인덱스 · 보관 기간을 이유와 함께. -->

- 유니크 `uq_{table}_{cols}`: {같은 회차 중복 저장 방지}.
- 체크 `ck_{table}_{rule}`: {price >= 0}.
- 인덱스 `ix_{table}_{cols}`: {어떤 조회를 위해}.
- 보관: {1년 지나면 일 단위 집계로 롤업 후 삭제}.
- 개인정보: {없음 / 컬럼 — 탈퇴 시 처리}.

---

## Migration Specs

<!-- 마이그레이션 정의. 무중단 순서와 실제 SQL 요약. migration.md -->

| # | 마이그레이션 | 종류 | 잠금 위험 |
|---|---|---|---|
| 1 | `{0007_..._add_column}` | 스키마 — nullable 추가 | 없음 |
| 2 | `{0008_..._add_ix}` | `AddIndexConcurrently` (atomic=False) | 없음 |
| 3 | `{0009_..._backfill}` | 데이터 — 1,000행 배치, 멱등 | 없음 |

```sql
-- sqlmigrate 요약
```

- 되돌리기: {방법}.

---

## Integration

<!-- 이 테이블을 쓰는 곳 · 쿼리 패턴 · 락 · 검증 -->

### 1. 사용처
| context | 읽기/쓰기 | 쿼리 |
|---|---|---|
| `{pricing}` | 쓰기 | {배치가 회차마다 insert} |
| `{alerting}` | 읽기 | {set_id 별 최신 1건} |

### 2. 동시성 · 락
- {유니크 + ON CONFLICT DO NOTHING / select_for_update / 낙관적 version}.

### 3. 검증
- `makemigrations --check` 변경 없음, 빈 DB 전체 적용 + 마지막 되돌리기 → 재적용.
- 주요 쿼리 `EXPLAIN (ANALYZE)` — 인덱스 사용 확인(결과 붙이기).
