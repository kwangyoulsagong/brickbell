# 클린코드 규칙

> 적용 범위: 저장소 전역(TS·Python).

## 이름
- 무엇인지 드러나게: `retiringSets`, `lowestPrice`, `is_target_reached`. 약어·한 글자(`d`, `tmp`, `data2`) 금지(반복문 `i` 정도만).
- 함수는 동사로 시작(`refreshSetPrices`, `calculate_dday`), boolean 은 `is/has/can`.
- 같은 개념은 같은 이름: 저장소 전체에서 `set` = 레고 세트, `seller` = 판매처, `snapshot` = 한 시점 가격. 동의어를 섞지 않는다.

## 함수
- 한 가지 일. 20~30줄을 넘으면 나눌 이유를 찾는다. 들여쓰기 3단 이상이면 조기 반환으로 편다.
- 인자 3개 이하. 넘으면 객체(DTO) 하나로.
- 부수효과를 이름에 드러낸다(`saveAndNotify`). 조회 함수는 상태를 바꾸지 않는다.
- boolean 플래그 인자로 동작을 가르지 않는다 — 함수를 둘로.

## 구조
- 매직 넘버·문자열은 이름 있는 상수로(`REFRESH_COOLDOWN_SECONDS = 1800`). 단, 레이아웃 px 는 Tailwind 에 그대로.
- 중복은 세 번째에 추출한다(두 번은 참는다). 섣부른 추상화보다 중복이 낫다.
- 조건이 복잡하면 이름 있는 변수나 함수로(`const canRefresh = !isCoolingDown && isLoggedIn`).
- 에러는 삼키지 않는다. 잡았으면 처리하거나 의미 있는 에러로 바꿔 다시 던진다. 빈 `catch`/`except: pass` 금지.
- 죽은 코드·주석 처리된 코드는 지운다(git 이 기억한다).

## 주석
- **왜**를 쓴다. 무엇을 하는지는 코드로 드러낸다.
- 법·약관 때문에 이상해 보이는 코드에는 근거를 남긴다: `# 쿠팡 검색 API 시간당 10회 제한 — legal.md §2`.
- TODO 는 작업 ID 와 함께: `TODO(BB-31): …`. ID 없는 TODO 금지.

## 타입
- TS: `strict`, `any` 금지(`unknown` + 타입 가드), `as` 단언은 외부 경계에서만 근거 주석과 함께. `enum` 대신 `as const` 객체 + union.
- Python: 모든 공개 함수에 타입 힌트, `mypy --strict`(또는 pyright) 통과. `dict` 를 주고받지 말고 `dataclass`/`TypedDict`.

## 테스트
- 도메인·순수 함수는 단위 테스트 필수. 테스트 이름은 행동으로: `test_목표가_이하면_알림을_한번만_만든다`.
- 준비 · 실행 · 확인(AAA) 세 덩어리. 테스트 하나에 확인 하나의 개념.
- 외부 API 는 가짜(fake)로. 실제 네트워크를 타는 테스트는 따로 표시하고 CI 기본에서 뺀다.

## 리뷰 체크
읽고 바로 이해되는가 · 이름이 거짓말하지 않는가 · 지울 수 있는 코드가 있는가 · 실패하면 어떻게 보이는가.
