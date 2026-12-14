# BB-5 모든 테마를 공개하고 찾기 쉽게 묶기 — api

요구사항과 완료 조건: [README.md](README.md) · 쓰는 테이블: [db.md](db.md)

지금은 정해 둔 9개만 공개하고 하위 테마는 고를 수 없다. 모든 테마를 열고 묶음과 하위 테마를 스키마에 더한다.

## Domain Explanation (도메인 정의)

- 묶음은 일곱 개다. 코드에 정해 두고 운영자는 고르기만 한다.
- 처음 보는 맨 위 테마는 "그 밖에" 묶음으로 바로 공개한다. 아래 묶음표에 있는 테마는 그 묶음으로 들어간다.
- slug 는 영어 이름에서 만든다. `Super Heroes Marvel` 은 `super-heroes-marvel`, `Pokémon` 은 `pokemon` 이다. 이미 있으면 뒤에 원본 번호를 붙인다.
- 세트가 하나도 없는 테마는 첫 화면에 내지 않는다. 지금은 1개다. 주소로 열면 빈 테마 화면이 나온다.
- **하위 테마**는 맨 위 테마 바로 아래 단계만 고른다. 그 아래 단계의 세트는 거기에 더한다. 하위 테마 없이 맨 위에 바로 속한 세트는 "전체"에서만 보인다.

## Feature Description (기능 정의)

**가져오기에 더하는 일** — 새 테마와 아직 손대지 않은 테마에 묶음 · slug 를 채우고 공개한다. 세트를 저장하는 트랜잭션 안에서 같이 한다.

새 제품이 나오면 이렇게 된다.

| 새로 생긴 것 | 저절로 되는 것 | 사람이 할 것 |
|---|---|---|
| 세트 | 다음 날 목록에 나온다 | 없다 |
| 테마 | "그 밖에"에 나온다 | 묶음을 정한다 |

**관리자 페이지** — 묶음을 고르는 칸을 더한다. 묶음별로 모아 보는 필터를 둔다.

**첫 화면 읽기** — 공개 테마를 묶음 순서, 그 안에서는 운영자가 정한 순서, 같으면 세트가 많은 순서로 준다.

### 묶음표

2026-12-14 의 맨 위 테마 151개다. 괄호는 원본 번호다. 묶음은 운영자가 관리자 페이지에서 고칠 수 있다.

**영화와 캐릭터** (`CHARACTERS`, 44개) — Star Wars (158) · Super Heroes Marvel (696) · Disney (608) · Super Heroes DC (695) · Minecraft (577) · Harry Potter (246) · Super Mario (690) · Jurassic World (602) · The LEGO Movie (578) · Dimensions (604) · The Hobbit and Lord of the Rings (561) · Pokémon (776) · Sonic The Hedgehog (747) · Cars (269) · Teenage Mutant Ninja Turtles (570) · Unikitty! (625) · Indiana Jones (264) · Animal Crossing (752) · One Piece (775) · Fortnite (766) · SpongeBob SquarePants (272) · Overwatch (669) · Gabby's Dollhouse (748) · DC Super Hero Girls (617) · Wicked (765) · Scooby-Doo (603) · Avatar (724) · Bluey (772) · Trolls: World Tour (682) · The Lone Ranger (575) · Minions (689) · Wednesday (768) · Ben 10 (270) · Angry Birds (606) · Despicable Me 4 (763) · Speed Racer (717) · Stranger Things (680) · Avatar: The Last Airbender (317) · Ghostbusters (607) · The Legend of Zelda (764) · The Powerpuff Girls (654) · Shrek (796) · Horizon Adventures (770) · KPop Demon Hunters (792)

**성과 모험** (`ADVENTURE`, 24개) — Ninjago (435) · Castle (186) · Legends of Chima (571) · Nexo Knights (605) · Pirates (147) · Adventurers (296) · Dreamzzz (749) · Monkie Kid (693) · Elves (600) · Ninja (434) · Aquazone (307) · Hidden Side (676) · Alpha Team (304) · Agents (302) · Atlantis (315) · Western (475) · Dinosaurs (386) · Monster Fighters (558) · Island Xtreme Stunts (407) · Dino Attack / Dino 2010 (385) · Vikings (474) · Pharaoh's Quest (437) · Time Cruisers (464) · Dino (481)

**우주와 로봇** (`SPACE`, 9개) — Bionicle (324) · Space (126) · Hero Factory (400) · Mindstorms (258) · Exo-Force (389) · Power Miners (439) · Galidor (685) · Rock Raiders (442) · Spybotics (463)

**도시와 탈것** (`CITY`, 9개) — City (52) · Town (50) · Technic (1) · Racers (112) · Train (233) · 옛 시리즈) (Legoland (411) · Speed Champions (601) · Boat (363) · Model Team (278)

**전시와 취미** (`DISPLAY`, 22개) — Collectible Minifigures (535) · Creator (22) · Seasonal (206) · Brickheadz (610) · Sports (458) · LEGO Ideas and CUUSOO (576) · Icons (721) · DOTS (688) · LEGO Exclusive (599) · BrickLink Designer Program (719) · Architecture (252) · Botanicals (769) · Chinese Traditional Festivals (686) · LEGO Art (709) · Editions (787) · Modular Buildings (155) · Sculptures (276) · Hobby Sets (404) · Brick Sketches (694) · Nike (785) · Forma (671) · LEGO Originals (683)

**어린이** (`KIDS`, 17개) — Duplo (504) · Friends (494) · Primo (440) · Fabuland (390) · Make & Create (34) · Belville (318) · Clikits (500) · Mixels (580) · Classic (621) · Scala (668) · Juniors (591) · Freestyle (399) · 4 Juniors (279) · Games (502) · VIDIYO (713) · Quatro (441) · Cutelings (801)

**그 밖에** (`OTHER`, 26개) — Educational and Dacta (507) · Gear (501) · Books (497) · LEGO Brand Store (408) · Service Packs (443) · System (365) · Universal Building Set (465) · Promotional (598) · Other (301) · Bulk Bricks (254) · FIRST LEGO League (398) · Legoland Parks (425) · Studios (273) · Power Functions (438) · Modulex (716) · Homemaker (405) · Building Set with People (364) · Xtra (646) · Znap (480) · Minitalia (433) · Master Builder Academy (432) · Factory (397) · Discovery (387) · Fusion (590) · Universe (560) · Value Packs (559)

## API Specs (스키마 정의)

```graphql
enum ThemeGroup { CHARACTERS ADVENTURE SPACE CITY DISPLAY KIDS OTHER }

extend type Theme {
  group: ThemeGroup!
  subThemes: [SubTheme!]!           # 세트가 있는 바로 아래 단계. 세트가 많은 순서. 없으면 빈 목록
}

type SubTheme {
  code: Int!                        # 원본 번호. 주소에 쓴다
  name: String!                     # 원본 영어 이름
  setCount: Int!
}
```

- `Theme.sets` 에 `subTheme: Int` 인자를 더한다. 비우면 전체다. 그 테마의 하위가 아닌 번호면 빈 목록을 준다.
- `Theme.name` 은 원본 영어 이름이다.

## Integration (DB · 외부 연동)

- 첫 화면은 DB 조회 2번이다: 공개 테마, 세트 수. 테마가 늘어도 같다.
- 테마 화면은 하위 테마를 읽느라 늘어 5번이다. 하위 테마를 고르면 그 아래 단계를 찾느라 6번이다.
- 외부 호출은 늘지 않는다.
