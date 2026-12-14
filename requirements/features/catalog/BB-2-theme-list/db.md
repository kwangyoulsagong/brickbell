# BB-2 세트 데이터 가져오기와 테마별 목록 — db

요구사항과 완료 조건: [README.md](README.md)

지금은 세트를 둘 테이블이 없다. 테마, 세트, 가져온 기록 테이블을 새로 만든다.
아래 숫자는 2026-12-14 에 받은 CSV 를 직접 세어 본 값이다.

## Table Explanation (테이블 정의)

### `catalog_themes`

한 행은 "Rebrickable 테마 하나"다. 499개이고, 그중 맨 위 테마가 151개다. 깊이는 최대 3단이다.
앞의 세 컬럼은 가져오기만 쓰고, 뒤의 네 컬럼은 운영자만 쓴다.

| 컬럼 | 타입 | NULL | 설명 |
|---|---|:--:|---|
| `id` | bigint identity | | |
| `source_id` | integer | | Rebrickable 테마 번호. 캐슬은 186 |
| `source_name` | text | | 원본 영어 이름 |
| `parent_id` | bigint FK | ✓ | 위 테마. 맨 위 테마면 null |
| `korean_name` | text | ✓ | 화면에 보이는 이름. 정하지 않았으면 null |
| `slug` | text | ✓ | 주소에 쓰는 이름. `castle` |
| `display_order` | integer | | 작은 숫자가 앞에 온다. 기본값 1000 |
| `is_public` | boolean | | 화면에 보이는지. 기본값 false |
| `missing_since` | date | ✓ | 원본에서 사라진 날. 있으면 null |

### `catalog_sets`

한 행은 "세트 하나"다. 28,891개를 모두 저장한다.

| 컬럼 | 타입 | NULL | 설명 |
|---|---|:--:|---|
| `id` | bigint identity | | 다른 context 는 이 번호로 세트를 가리킨다 |
| `set_number` | text | | 원본 번호 그대로. `10305-1` |
| `name` | text | | 원본 영어 이름. 가장 긴 것은 93자다 |
| `released_year` | integer | | 나온 해. 1949~2027 이 들어 있다 |
| `part_count` | integer | | 부품 수. 0 이면 목록에 나오지 않는다 |
| `theme_id` | bigint FK | | 원본이 정한 테마. 하위 테마일 수 있다 |
| `root_theme_id` | bigint FK | | 그 테마의 맨 위 테마. 목록은 이 값으로 찾는다 |
| `missing_since` | date | ✓ | 원본에서 사라진 날. 화면에는 그대로 나온다 |

원본에는 이미지 주소 컬럼(`img_url`)도 있다. 공식 제품 사진이라 저장하지 않는다 (legal.md §3).

### `catalog_imports`

한 행은 "하루치 가져오기 시도"다. 하루에 한 행만 생긴다.

| 컬럼 | 타입 | NULL | 설명 |
|---|---|:--:|---|
| `id` | bigint identity | | |
| `run_on` | date | | 한국 날짜 |
| `status` | text | | `running` · `succeeded` · `failed` |
| `started_at` | timestamptz | | |
| `finished_at` | timestamptz | ✓ | 아직 도는 중이거나 중간에 꺼졌으면 null |
| `set_count` | integer | ✓ | 파일에 있던 세트 수. 파일을 못 읽었으면 null |
| `failure_reason` | text | ✓ | 실패한 이유. 운영자가 관리자 페이지에서 읽는다 |

## Feature Description (데이터 규칙 정의)

- 유니크 `uq_catalog_themes_source_id`, `uq_catalog_sets_set_number` — 같은 파일을 다시 저장해도 행이 늘지 않는다.
- 유니크 `uq_catalog_themes_slug` — 주소 하나에 테마 하나.
- 유니크 `uq_catalog_imports_run_on` — **하루 한 번을 DB 가 지킨다.** 파일을 받기 전에 오늘 행을 먼저 넣는다. 못 넣으면 누가 이미 시도한 것이다.
- 체크 `ck_catalog_themes_public_has_name` — 공개하려면 한글 이름과 slug 가 있어야 한다.
- 체크 `ck_catalog_sets_part_count` — 0 이상. `ck_catalog_imports_status` — 정해 둔 세 값만.
- 인덱스 `ix_catalog_sets_root_year` — `part_count > 0` 인 행만 담는다. 최신순과 오래된순이 이 인덱스 하나를 앞뒤로 읽는다. 같은 해 안의 부품 수 순서는 읽은 뒤에 맞춘다. 한 테마에서 한 해에 나온 세트가 많아야 백여 개라서 인덱스를 정렬마다 따로 두지 않는다.

`root_theme_id` 는 `theme_id` 를 따라 올라가면 알 수 있는 값이다. 그래도 저장한다. 테마 세 단을 합쳐서 정렬하면 24개를 읽을 때마다 그 테마의 세트를 전부 읽어야 한다. 원본에서 테마가 옮겨지면 가져올 때 다시 계산한다.

세트와 테마는 지우지 않는다. 가져온 기록도 지우지 않는다. 1년에 365행이다.
개인정보는 없다.

## Migration Specs (마이그레이션 정의)

| # | 하는 일 | 종류 | 잠금 위험 |
|---|---|---|---|
| 1 | 테이블 3개 · 유니크 4개 · 체크 3개 · 인덱스 1개 | 스키마 — 새 테이블 | 없음 (빈 테이블) |

- 데이터 마이그레이션은 없다. 처음 공개할 9개의 한글 이름과 순서는 첫 가져오기가 넣는다.
- 되돌리기: 테이블 셋을 지운다. 세트는 다시 받으면 되지만 **운영자가 정한 한글 이름과 순서는 사라진다.** 관심 세트가 생긴 뒤에는 세트 번호(`id`)가 바뀌므로 되돌리지 않는다.

## Integration (사용처 · 락)

- `catalog` 만 쓰고 읽는다. 다른 context 는 세트 `id` 만 들고 `catalog` 에 묻는다.
- 가져오기와 운영자는 서로 다른 컬럼을 고친다. 그래서 같은 테마를 동시에 고쳐도 덮어쓰지 않는다. 저장할 때 자기 컬럼만 쓴다.
- 가져오기가 동시에 둘 실행되면 `uq_catalog_imports_run_on` 이 하나만 남긴다. 받아 둔 파일을 명령으로 넣는 것은 이 기록을 거치지 않는다. 그래서 저장하는 동안에는 advisory lock 을 잡아 한 번에 하나만 쓴다.
- 저장은 트랜잭션 하나로 한다. 첫날은 28,891행을 1,000행씩 넣어 길지만 그때는 읽는 사람이 없다. 다음 날부터는 어제와 비교해 **바뀐 행만** 쓴다.
