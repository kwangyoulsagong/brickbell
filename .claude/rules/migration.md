---
paths:
  - "apps/api/**/migrations/**"
  - "apps/api/**/models.py"
  - "apps/api/**/infrastructure/**"
---
# 마이그레이션 규칙

## 원칙
- 스키마 변경은 **Django 마이그레이션으로만.** 운영 DB 에 손으로 DDL 을 치지 않는다.
- 마이그레이션 하나 = 의미 하나. 스키마 변경과 데이터 변경을 **한 파일에 섞지 않는다.**
- 병합된 마이그레이션은 고치지 않는다 — 새 마이그레이션으로 되돌린다. 브랜치에서 생긴 충돌은 `makemigrations --merge` 대신 내 것을 다시 만든다.
- 파일 이름에 의미를 담는다: `0007_price_snapshots_add_ix_set_seller_captured.py` (`--name`).

## 무중단(Expand → Migrate → Contract)
배포 중 이전 코드와 새 코드가 함께 돈다고 가정한다.

| 하고 싶은 것 | 순서 |
|---|---|
| 컬럼 추가 | nullable 또는 DB default 로 추가 → 코드 배포 → (필요하면) 백필 → NOT NULL |
| 컬럼 이름 변경 | 새 컬럼 추가 → 양쪽 쓰기 → 백필 → 읽기 전환 → 옛 컬럼 삭제(다음 릴리스) |
| 컬럼 삭제 | 코드에서 참조 제거 배포 → 다음 릴리스에 삭제 |
| NOT NULL 추가 | `CHECK (col IS NOT NULL) NOT VALID` → `VALIDATE CONSTRAINT` → `SET NOT NULL` |
| 인덱스 | `AddIndexConcurrently`(`atomic = False` 마이그레이션) |
| FK·CHECK | `NOT VALID` 로 추가 → 별도 마이그레이션에서 `VALIDATE` |

- 큰 테이블(`price_snapshots`)에 테이블 재작성·전체 잠금을 일으키는 연산 금지: 타입 변경, default 있는 컬럼을 옛 PG 방식으로 추가 등.
- `lock_timeout` 을 짧게(예 3s) 걸고 실패하면 재시도 — 긴 잠금 대기로 서비스를 멈추지 않는다.

## 데이터 마이그레이션
- `RunPython` 은 **배치 단위**(1,000행)로, 멱등하게(다시 돌려도 결과 같음). `reverse_code` 를 둔다(불가하면 `noop` + 사유 주석).
- 수백만 행 백필은 마이그레이션이 아니라 Celery 관리 태스크로 나눠 돌리고 진행률을 남긴다.
- 마이그레이션 안에서 앱 모델을 import 하지 않는다 — `apps.get_model()`.

## 검증 (/bb-validate)
- `makemigrations --check --dry-run` 이 변경 없음.
- `sqlmigrate` 로 실제 SQL 을 확인하고 잠금 위험 연산이 없는지 본다(위험한 SQL 이 있으면 스펙 "데이터" 절에 요약).
- 빈 DB 에서 처음부터 전부 적용 + 마지막 마이그레이션 되돌리기 → 다시 적용이 통과.
