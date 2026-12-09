---
paths:
  - "apps/api/**"
---
# 서버 DDD 규칙 (apps/api)

## context 하나 = Django app 하나
`architecture.md` 의 bounded context 표가 진실원이다(`catalog`·`pricing`·`retirement`·`wishlist`·`alerting`·`community`·`display`·`accounts`).

```
apps/api/
├── config/                       # settings, urls, celery, asgi
├── shared/                       # 도메인 무관: 시간·ID·에러 기반 클래스·DataLoader 기반
└── contexts/{context}/
    ├── domain/                   # 엔티티·값 객체·도메인 서비스·도메인 이벤트·리포지토리 인터페이스
    ├── application/              # 유스케이스(커맨드·쿼리 핸들러), DTO, 트랜잭션 경계
    ├── infrastructure/           # Django 모델, 리포지토리 구현, 외부 API 어댑터, Celery 태스크
    ├── interfaces/
    │   ├── graphql/              # Strawberry 타입·resolver·DataLoader
    │   └── admin.py              # Django admin
    └── tests/{domain,application,infrastructure,interfaces}/
```

## 레이어 방향
```
interfaces → application → domain ← infrastructure
```
- **domain 은 아무것도 import 하지 않는다**: Django·Strawberry·Celery·requests 금지. 순수 파이썬 + `dataclass`/`enum`.
- application 은 domain 과 리포지토리 **인터페이스(Protocol)** 만 안다. ORM 모델을 직접 쓰지 않는다.
- infrastructure 가 인터페이스를 구현하고 ORM 모델 ↔ 도메인 엔티티를 변환한다.
- interfaces 는 application 만 부른다. resolver·admin·태스크에서 ORM 을 직접 고치지 않는다(admin 의 단순 CRUD 는 예외, 단 도메인 규칙이 있는 필드는 application 경유).
- 의존성 주입: `contexts/{context}/container.py` 에서 구현체를 묶는다. 테스트는 가짜 리포지토리로 바꿔 끼운다.
- 검사 훅: `.claude/hooks/ddd-layer-check.sh`.

## 모델링
- **엔티티**: ID 로 구분, 상태 변경은 메서드로(`retirement.confirm(checked_at)`). setter 를 열지 않는다.
- **값 객체**: 불변 `@dataclass(frozen=True)` — `Money(amount: int, currency='KRW')`, `SetNumber`, `Dimensions(w,d,h mm)`, `DDay`. 생성 시 검증.
- **집합(aggregate)**: 트랜잭션 하나 = 집합 하나. 다른 집합은 **ID 로만** 참조. 집합 경계 너머의 일관성은 도메인 이벤트로.
- **도메인 이벤트**: 과거형 이름(`PriceDropped`, `RetirementConfirmed`). 커밋 후 발행(`transaction.md` §on_commit).
- 돈은 `int` 원 단위. float 금지. 시각은 timezone-aware UTC, 화면 날짜는 Asia/Seoul 로 변환.

## 유스케이스
- 이름은 동사구 클래스 또는 함수: `RefreshSetPrices`, `add_wish(user_id, set_id)`.
- 입력 DTO → 검증 → 도메인 메서드 → 리포지토리 저장 → 이벤트 → 결과 DTO.
- 트랜잭션 경계는 유스케이스에서만 연다(`transaction.md`).
- 권한 확인은 유스케이스 첫 줄에서(인터페이스 레이어 데코레이터 + 유스케이스 단언, 이중).

## context 사이 통신
- 동기: 상대 context 의 application 서비스(공개 함수)만 부른다. 상대 domain·ORM 직접 import 금지.
- 비동기: 도메인 이벤트 → Celery 태스크. 예: `pricing.PriceDropped` → `alerting` 이 목표가 알림 생성.

## 금지
- domain 에 프레임워크 import, 서비스 계층에 ORM 쿼리 흩뿌리기, fat model 에 유스케이스 로직
- 다른 context 의 모델에 FK(예외: `accounts.User`), 순환 import
- 비즈니스 규칙을 Celery 태스크·resolver·admin 에 직접 쓰기
