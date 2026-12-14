# BB-5 모든 테마를 공개하고 찾기 쉽게 묶기 — api

요구사항과 완료 조건: [README.md](README.md) · 쓰는 테이블: [db.md](db.md)

지금은 정해 둔 9개만 공개하고 하위 테마는 고를 수 없다. 모든 테마를 열고 묶음과 하위 테마를 스키마에 더한다.

## Domain Explanation (도메인 정의)

- 묶음은 일곱 개다. 코드에 정해 두고 운영자는 고르기만 한다.
- 처음 보는 맨 위 테마는 영어 이름, "그 밖에" 묶음으로 바로 공개한다. 이름표에 있는 테마는 한글 이름과 묶음을 같이 받는다.
- slug 는 영어 이름에서 만든다. `Super Heroes Marvel` 은 `super-heroes-marvel`, `Pokémon` 은 `pokemon` 이다. 이미 있으면 뒤에 원본 번호를 붙인다.
- 세트가 하나도 없는 테마는 첫 화면에 내지 않는다. 지금은 1개다. 주소로 열면 빈 테마 화면이 나온다.
- **하위 테마**는 맨 위 테마 바로 아래 단계만 고른다. 그 아래 단계의 세트는 거기에 더한다. 하위 테마 없이 맨 위에 바로 속한 세트는 "전체"에서만 보인다.

## Feature Description (기능 정의)

**가져오기에 더하는 일** — 새 테마와 아직 손대지 않은 테마에 이름 · 묶음 · slug 를 채우고 공개한다. 세트를 저장하는 트랜잭션 안에서 같이 한다.

새 제품이 나오면 이렇게 된다.

| 새로 생긴 것 | 저절로 되는 것 | 사람이 할 것 |
|---|---|---|
| 세트 | 다음 날 목록에 나온다 | 없다. 한글 이름은 BB-4 에서 채운다 |
| 테마 | 영어 이름으로 "그 밖에"에 나온다 | 한글 이름과 묶음을 정한다 |

**관리자 페이지** — 묶음을 고르는 칸을 더한다. 한글 이름이 없는 테마만 모아 보는 필터를 둔다. 하위 테마도 나오고, 거기서는 한글 이름만 고칠 수 있다.

**첫 화면 읽기** — 공개 테마를 묶음 순서, 그 안에서는 운영자가 정한 순서, 같으면 세트가 많은 순서로 준다.

### 이름표

2026-12-14 의 맨 위 테마 151개다. 괄호는 원본 이름과 번호다. 한글 이름은 우리가 붙인 것이고 공식 이름인지는 확인하지 않았다. 운영자가 관리자 페이지에서 고칠 수 있다.

**영화와 캐릭터** (`CHARACTERS`, 44개) — 스타워즈 (Star Wars, 158) · 마블 (Super Heroes Marvel, 696) · 디즈니 (Disney, 608) · DC (Super Heroes DC, 695) · 마인크래프트 (Minecraft, 577) · 해리 포터 (Harry Potter, 246) · 슈퍼 마리오 (Super Mario, 690) · 쥬라기 월드 (Jurassic World, 602) · 레고 무비 (The LEGO Movie, 578) · 디멘션스 (Dimensions, 604) · 반지의 제왕과 호빗 (The Hobbit and Lord of the Rings, 561) · 포켓몬 (Pokémon, 776) · 소닉 (Sonic The Hedgehog, 747) · 카 (Cars, 269) · 닌자 거북이 (Teenage Mutant Ninja Turtles, 570) · 유니키티 (Unikitty!, 625) · 인디아나 존스 (Indiana Jones, 264) · 동물의 숲 (Animal Crossing, 752) · 원피스 (One Piece, 775) · 포트나이트 (Fortnite, 766) · 스폰지밥 (SpongeBob SquarePants, 272) · 오버워치 (Overwatch, 669) · 개비의 매직 하우스 (Gabby's Dollhouse, 748) · DC 슈퍼히어로 걸스 (DC Super Hero Girls, 617) · 위키드 (Wicked, 765) · 스쿠비 두 (Scooby-Doo, 603) · 아바타 (Avatar, 724) · 블루이 (Bluey, 772) · 트롤: 월드 투어 (Trolls: World Tour, 682) · 론 레인저 (The Lone Ranger, 575) · 미니언즈 (Minions, 689) · 웬즈데이 (Wednesday, 768) · 벤 10 (Ben 10, 270) · 앵그리 버드 (Angry Birds, 606) · 슈퍼배드 4 (Despicable Me 4, 763) · 스피드 레이서 (Speed Racer, 717) · 기묘한 이야기 (Stranger Things, 680) · 아바타: 아앙의 전설 (Avatar: The Last Airbender, 317) · 고스트버스터즈 (Ghostbusters, 607) · 젤다의 전설 (The Legend of Zelda, 764) · 파워퍼프걸 (The Powerpuff Girls, 654) · 슈렉 (Shrek, 796) · 호라이즌 어드벤처스 (Horizon Adventures, 770) · 케이팝 데몬 헌터스 (KPop Demon Hunters, 792)

**성과 모험** (`ADVENTURE`, 24개) — 닌자고 (Ninjago, 435) · 캐슬 (Castle, 186) · 키마의 전설 (Legends of Chima, 571) · 넥소 나이츠 (Nexo Knights, 605) · 해적 (Pirates, 147) · 어드벤처러스 (Adventurers, 296) · 드림즈 (Dreamzzz, 749) · 몽키 키드 (Monkie Kid, 693) · 엘프 (Elves, 600) · 닌자 (Ninja, 434) · 아쿠아존 (Aquazone, 307) · 히든 사이드 (Hidden Side, 676) · 알파 팀 (Alpha Team, 304) · 에이전트 (Agents, 302) · 아틀란티스 (Atlantis, 315) · 웨스턴 (Western, 475) · 공룡 (Dinosaurs, 386) · 몬스터 파이터즈 (Monster Fighters, 558) · 아일랜드 익스트림 스턴트 (Island Xtreme Stunts, 407) · 디노 어택 (Dino Attack / Dino 2010, 385) · 바이킹 (Vikings, 474) · 파라오의 모험 (Pharaoh's Quest, 437) · 타임 크루저스 (Time Cruisers, 464) · 디노 (Dino, 481)

**우주와 로봇** (`SPACE`, 9개) — 바이오니클 (Bionicle, 324) · 우주 (Space, 126) · 히어로 팩토리 (Hero Factory, 400) · 마인드스톰 (Mindstorms, 258) · 엑소포스 (Exo-Force, 389) · 파워 마이너스 (Power Miners, 439) · 갈리도르 (Galidor, 685) · 록 레이더스 (Rock Raiders, 442) · 스파이보틱스 (Spybotics, 463)

**도시와 탈것** (`CITY`, 9개) — 시티 (City, 52) · 타운 (Town, 50) · 테크닉 (Technic, 1) · 레이서 (Racers, 112) · 기차 (Train, 233) · 레고랜드 (옛 시리즈) (Legoland, 411) · 스피드 챔피언 (Speed Champions, 601) · 보트 (Boat, 363) · 모델 팀 (Model Team, 278)

**전시와 취미** (`DISPLAY`, 22개) — 미니피겨 시리즈 (Collectible Minifigures, 535) · 크리에이터 (Creator, 22) · 시즌 (Seasonal, 206) · 브릭헤즈 (Brickheadz, 610) · 스포츠 (Sports, 458) · 아이디어 (LEGO Ideas and CUUSOO, 576) · 아이콘 (Icons, 721) · 도트 (DOTS, 688) · 한정판 (LEGO Exclusive, 599) · 브릭링크 디자이너 프로그램 (BrickLink Designer Program, 719) · 아키텍처 (Architecture, 252) · 보태니컬 (Botanicals, 769) · 중국 전통 명절 (Chinese Traditional Festivals, 686) · 아트 (LEGO Art, 709) · 에디션 (Editions, 787) · 모듈러 빌딩 (Modular Buildings, 155) · 조각상 (Sculptures, 276) · 하비 세트 (Hobby Sets, 404) · 브릭 스케치 (Brick Sketches, 694) · 나이키 (Nike, 785) · 포르마 (Forma, 671) · 오리지널 (LEGO Originals, 683)

**어린이** (`KIDS`, 17개) — 듀플로 (Duplo, 504) · 프렌즈 (Friends, 494) · 프리모 (Primo, 440) · 파뷸랜드 (Fabuland, 390) · 메이크 앤 크리에이트 (Make & Create, 34) · 벨빌 (Belville, 318) · 클리키츠 (Clikits, 500) · 믹셀 (Mixels, 580) · 클래식 (Classic, 621) · 스칼라 (Scala, 668) · 주니어 (Juniors, 591) · 프리스타일 (Freestyle, 399) · 4 주니어 (4 Juniors, 279) · 보드게임 (Games, 502) · 비디요 (VIDIYO, 713) · 콰트로 (Quatro, 441) · 큐트링 (Cutelings, 801)

**그 밖에** (`OTHER`, 26개) — 교육용 (Educational and Dacta, 507) · 생활용품 (Gear, 501) · 책 (Books, 497) · 브랜드 스토어 (LEGO Brand Store, 408) · 서비스 팩 (Service Packs, 443) · 시스템 (System, 365) · 유니버설 빌딩 세트 (Universal Building Set, 465) · 프로모션 (Promotional, 598) · 기타 (Other, 301) · 낱개 부품 (Bulk Bricks, 254) · 퍼스트 레고 리그 (FIRST LEGO League, 398) · 레고랜드 파크 (Legoland Parks, 425) · 스튜디오 (Studios, 273) · 파워 펑션 (Power Functions, 438) · 모듈렉스 (Modulex, 716) · 홈메이커 (Homemaker, 405) · 사람이 있는 빌딩 세트 (Building Set with People, 364) · 엑스트라 (Xtra, 646) · 즈냅 (Znap, 480) · 미니탈리아 (Minitalia, 433) · 마스터 빌더 아카데미 (Master Builder Academy, 432) · 팩토리 (Factory, 397) · 디스커버리 (Discovery, 387) · 퓨전 (Fusion, 590) · 유니버스 (Universe, 560) · 밸류 팩 (Value Packs, 559)

하위 테마에는 한글 이름표를 두지 않는다. 다만 반지의 제왕(The Lord of the Rings) · 호빗(The Hobbit)은 한글로 넣는다. 나머지는 운영자가 필요할 때 붙인다.

## API Specs (스키마 정의)

```graphql
enum ThemeGroup { CHARACTERS ADVENTURE SPACE CITY DISPLAY KIDS OTHER }

extend type Theme {
  sourceName: String!               # 원본 영어 이름
  group: ThemeGroup!
  subThemes: [SubTheme!]!           # 세트가 있는 바로 아래 단계. 세트가 많은 순서. 없으면 빈 목록
}

type SubTheme {
  code: Int!                        # 원본 번호. 주소에 쓴다
  name: String!                     # 한글 이름. 없으면 영어 이름
  setCount: Int!
}
```

- `Theme.sets` 에 `subTheme: Int` 인자를 더한다. 비우면 전체다. 그 테마의 하위가 아닌 번호면 빈 목록을 준다.
- `Theme.name` 은 한글 이름이 없으면 영어 이름이다. null 이 되지 않는다.

## Integration (DB · 외부 연동)

- 첫 화면은 DB 조회 2번이다: 공개 테마, 세트 수. 테마가 늘어도 같다.
- 테마 화면은 하위 테마를 읽느라 늘어 5번이다. 하위 테마를 고르면 그 아래 단계를 찾느라 6번이다.
- 외부 호출은 늘지 않는다.
