# BB-0 관심 세트 담기와 모아 보기 — api

맡는 완료 조건: AC-3, AC-7, AC-9, AC-10 · 루트: [README.md](README.md) · 쓰는 테이블: [db.md](db.md)

지금은 관심 세트를 다루는 코드가 없다. `wishlist` context 를 만들고 담기 · 빼기 · 목록을 연다.

## Domain Explanation (도메인 정의)

`Wish` 는 "한 사람이 세트 하나를 담았다"는 사실이다. 바뀌는 값이 없다. 생기거나 지워질 뿐이다.

- 한 사람이 같은 세트를 두 번 담을 수 없다.
- 단종된 세트도 담을 수 있다. 중고로 찾는 사람이 있다.
- 남의 관심 세트는 볼 수 없다. 공개 설정도 없다.
- 세트 이름 · 단종일 · 가격은 이 context 것이 아니다. 세트 ID 만 들고 `catalog` · `retirement` · `pricing` 에 묻는다.
- 최저가는 `pricing` 이 정한다. 제휴 판매처의 마지막 가격 중 가장 싼 값이고, 쿠팡은 약관을 확인할 때까지 뺀다 (legal.md §4).

## Feature Description (기능 정의)

**담기** — 로그인한 사용자가 세트 ID 를 보낸다. 세트가 있는지 `catalog` 에 확인하고 담는다. 이미 담은 세트면 새로 만들지 않고 있던 것을 돌려준다. 에러가 아니라 성공이다.

**빼기** — 담은 기록을 지운다. 담지 않은 세트를 빼도 성공이다. 두 번 눌린 요청이 에러로 보일 이유가 없다.

**목록** — 본인 것만 최근에 담은 순서로 20개씩 준다.

**탈퇴** — 회원이 지워지면 관심 세트도 함께 지운다.

## API Specs (스키마 정의)

```graphql
type Wish implements Node {
  id: ID!
  legoSet: LegoSet!
  createdAt: DateTime!
}

extend type LegoSet {
  viewerHasWished: Boolean     # 로그인 전이면 null
  lowestPrice: LowestPrice     # 지금 파는 제휴 판매처가 없으면 null
}

type LowestPrice {
  amount: Int!                 # 원
  sellerCount: Int!            # 비교한 제휴 판매처 수
  collectedAt: DateTime!       # 이 가격을 모은 시각
}

extend type Viewer {
  wishes(first: Int = 20, after: String): WishConnection!   # 최근에 담은 순
}

input AddWishInput    { setId: ID!  clientMutationId: String! }
input RemoveWishInput { setId: ID!  clientMutationId: String! }

type AddWishPayload    { wish: Wish  legoSet: LegoSet  errors: [UserError!]! }
type RemoveWishPayload { legoSet: LegoSet  errors: [UserError!]! }
```

| 언제 | code | 문구 |
|---|---|---|
| 로그인 안 함 | `UNAUTHENTICATED` | 로그인이 필요해요 |
| 없는 세트 | `SET_NOT_FOUND` | 세트를 찾을 수 없어요 |

## Integration (DB · 외부 연동)

- 목록 20개에 쿼리는 4번이다: 관심 1번, 세트 · 단종 · 가격 묶음이 1번씩. 테스트에서 개수를 못 박는다.
- 트랜잭션은 담기와 빼기 각각 하나다. 세트가 있는지는 트랜잭션 밖에서 먼저 본다.
- 같은 담기가 동시에 와도 락을 잡지 않는다. DB 유니크가 하나만 남긴다 ([db.md](db.md)).
- 외부 호출은 없다.
