"""우리가 붙인 테마 이름과 묶음. 처음 보는 테마에만 쓰고, 그 뒤로는 운영자가 정한 값을 따른다."""

import re
import unicodedata
from collections.abc import Iterable
from dataclasses import dataclass
from enum import Enum


class ThemeGroup(Enum):
    """첫 화면에 나오는 순서대로 적는다."""

    CHARACTERS = "characters"
    ADVENTURE = "adventure"
    SPACE = "space"
    CITY = "city"
    DISPLAY = "display"
    KIDS = "kids"
    OTHER = "other"


@dataclass(frozen=True)
class UnlabeledTheme:
    """아직 주소 이름이 없는 맨 위 테마. 운영자가 먼저 정해 둔 이름과 묶음은 남긴다."""

    source_id: int
    source_name: str
    korean_name: str | None
    group: ThemeGroup


@dataclass(frozen=True)
class ThemeLabel:
    source_id: int
    korean_name: str | None
    group: ThemeGroup
    slug: str


def label_themes(themes: Iterable[UnlabeledTheme], used_slugs: Iterable[str]) -> list[ThemeLabel]:
    taken = set(used_slugs)
    labels = []
    for theme in themes:
        slug = _choose_slug(theme, taken)
        taken.add(slug)
        known_group, known_name = KNOWN_THEMES.get(theme.source_id, (ThemeGroup.OTHER, None))
        labels.append(
            ThemeLabel(
                source_id=theme.source_id,
                korean_name=theme.korean_name or known_name,
                group=known_group if theme.group is ThemeGroup.OTHER else theme.group,
                slug=slug,
            )
        )
    return labels


def _choose_slug(theme: UnlabeledTheme, taken: set[str]) -> str:
    # 악센트를 떼고 로마자와 숫자만 남긴다: Pokémon → pokemon, Gabby's Dollhouse → gabbys-dollhouse
    plain_name = unicodedata.normalize("NFKD", theme.source_name).encode("ascii", "ignore").decode().lower()
    slug = re.sub(r"[^a-z0-9]+", "-", plain_name.replace("'", "")).strip("-") or "theme"
    return f"{slug}-{theme.source_id}" if slug in taken or slug == "theme" else slug


SUB_THEME_NAMES = {562: "호빗", 566: "반지의 제왕"}

# 2026-12-14 의 맨 위 테마 151개. 공식 한글 이름인지는 확인하지 않았다.
_NAMES_BY_GROUP = {
    ThemeGroup.CHARACTERS: {
        158: "스타워즈",  # Star Wars
        696: "마블",  # Super Heroes Marvel
        608: "디즈니",  # Disney
        695: "DC",  # Super Heroes DC
        577: "마인크래프트",  # Minecraft
        246: "해리 포터",  # Harry Potter
        690: "슈퍼 마리오",  # Super Mario
        602: "쥬라기 월드",  # Jurassic World
        578: "레고 무비",  # The LEGO Movie
        604: "디멘션스",  # Dimensions
        561: "반지의 제왕과 호빗",  # The Hobbit and Lord of the Rings
        776: "포켓몬",  # Pokémon
        747: "소닉",  # Sonic The Hedgehog
        269: "카",  # Cars
        570: "닌자 거북이",  # Teenage Mutant Ninja Turtles
        625: "유니키티",  # Unikitty!
        264: "인디아나 존스",  # Indiana Jones
        752: "동물의 숲",  # Animal Crossing
        775: "원피스",  # One Piece
        766: "포트나이트",  # Fortnite
        272: "스폰지밥",  # SpongeBob SquarePants
        669: "오버워치",  # Overwatch
        748: "개비의 매직 하우스",  # Gabby's Dollhouse
        617: "DC 슈퍼히어로 걸스",  # DC Super Hero Girls
        765: "위키드",  # Wicked
        603: "스쿠비 두",  # Scooby-Doo
        724: "아바타",  # Avatar
        772: "블루이",  # Bluey
        682: "트롤: 월드 투어",  # Trolls: World Tour
        575: "론 레인저",  # The Lone Ranger
        689: "미니언즈",  # Minions
        768: "웬즈데이",  # Wednesday
        270: "벤 10",  # Ben 10
        606: "앵그리 버드",  # Angry Birds
        763: "슈퍼배드 4",  # Despicable Me 4
        717: "스피드 레이서",  # Speed Racer
        680: "기묘한 이야기",  # Stranger Things
        317: "아바타: 아앙의 전설",  # Avatar: The Last Airbender
        607: "고스트버스터즈",  # Ghostbusters
        764: "젤다의 전설",  # The Legend of Zelda
        654: "파워퍼프걸",  # The Powerpuff Girls
        796: "슈렉",  # Shrek
        770: "호라이즌 어드벤처스",  # Horizon Adventures
        792: "케이팝 데몬 헌터스",  # KPop Demon Hunters
    },
    ThemeGroup.ADVENTURE: {
        435: "닌자고",  # Ninjago
        186: "캐슬",  # Castle
        571: "키마의 전설",  # Legends of Chima
        605: "넥소 나이츠",  # Nexo Knights
        147: "해적",  # Pirates
        296: "어드벤처러스",  # Adventurers
        749: "드림즈",  # Dreamzzz
        693: "몽키 키드",  # Monkie Kid
        600: "엘프",  # Elves
        434: "닌자",  # Ninja
        307: "아쿠아존",  # Aquazone
        676: "히든 사이드",  # Hidden Side
        304: "알파 팀",  # Alpha Team
        302: "에이전트",  # Agents
        315: "아틀란티스",  # Atlantis
        475: "웨스턴",  # Western
        386: "공룡",  # Dinosaurs
        558: "몬스터 파이터즈",  # Monster Fighters
        407: "아일랜드 익스트림 스턴트",  # Island Xtreme Stunts
        385: "디노 어택",  # Dino Attack / Dino 2010
        474: "바이킹",  # Vikings
        437: "파라오의 모험",  # Pharaoh's Quest
        464: "타임 크루저스",  # Time Cruisers
        481: "디노",  # Dino
    },
    ThemeGroup.SPACE: {
        324: "바이오니클",  # Bionicle
        126: "우주",  # Space
        400: "히어로 팩토리",  # Hero Factory
        258: "마인드스톰",  # Mindstorms
        389: "엑소포스",  # Exo-Force
        439: "파워 마이너스",  # Power Miners
        685: "갈리도르",  # Galidor
        442: "록 레이더스",  # Rock Raiders
        463: "스파이보틱스",  # Spybotics
    },
    ThemeGroup.CITY: {
        52: "시티",  # City
        50: "타운",  # Town
        1: "테크닉",  # Technic
        112: "레이서",  # Racers
        233: "기차",  # Train
        411: "레고랜드 (옛 시리즈)",  # Legoland
        601: "스피드 챔피언",  # Speed Champions
        363: "보트",  # Boat
        278: "모델 팀",  # Model Team
    },
    ThemeGroup.DISPLAY: {
        535: "미니피겨 시리즈",  # Collectible Minifigures
        22: "크리에이터",  # Creator
        206: "시즌",  # Seasonal
        610: "브릭헤즈",  # Brickheadz
        458: "스포츠",  # Sports
        576: "아이디어",  # LEGO Ideas and CUUSOO
        721: "아이콘",  # Icons
        688: "도트",  # DOTS
        599: "한정판",  # LEGO Exclusive
        719: "브릭링크 디자이너 프로그램",  # BrickLink Designer Program
        252: "아키텍처",  # Architecture
        769: "보태니컬",  # Botanicals
        686: "중국 전통 명절",  # Chinese Traditional Festivals
        709: "아트",  # LEGO Art
        787: "에디션",  # Editions
        155: "모듈러 빌딩",  # Modular Buildings
        276: "조각상",  # Sculptures
        404: "하비 세트",  # Hobby Sets
        694: "브릭 스케치",  # Brick Sketches
        785: "나이키",  # Nike
        671: "포르마",  # Forma
        683: "오리지널",  # LEGO Originals
    },
    ThemeGroup.KIDS: {
        504: "듀플로",  # Duplo
        494: "프렌즈",  # Friends
        440: "프리모",  # Primo
        390: "파뷸랜드",  # Fabuland
        34: "메이크 앤 크리에이트",  # Make & Create
        318: "벨빌",  # Belville
        500: "클리키츠",  # Clikits
        580: "믹셀",  # Mixels
        621: "클래식",  # Classic
        668: "스칼라",  # Scala
        591: "주니어",  # Juniors
        399: "프리스타일",  # Freestyle
        279: "4 주니어",  # 4 Juniors
        502: "보드게임",  # Games
        713: "비디요",  # VIDIYO
        441: "콰트로",  # Quatro
        801: "큐트링",  # Cutelings
    },
    ThemeGroup.OTHER: {
        507: "교육용",  # Educational and Dacta
        501: "생활용품",  # Gear
        497: "책",  # Books
        408: "브랜드 스토어",  # LEGO Brand Store
        443: "서비스 팩",  # Service Packs
        365: "시스템",  # System
        465: "유니버설 빌딩 세트",  # Universal Building Set
        598: "프로모션",  # Promotional
        301: "기타",  # Other
        254: "낱개 부품",  # Bulk Bricks
        398: "퍼스트 레고 리그",  # FIRST LEGO League
        425: "레고랜드 파크",  # Legoland Parks
        273: "스튜디오",  # Studios
        438: "파워 펑션",  # Power Functions
        716: "모듈렉스",  # Modulex
        405: "홈메이커",  # Homemaker
        364: "사람이 있는 빌딩 세트",  # Building Set with People
        646: "엑스트라",  # Xtra
        480: "즈냅",  # Znap
        433: "미니탈리아",  # Minitalia
        432: "마스터 빌더 아카데미",  # Master Builder Academy
        397: "팩토리",  # Factory
        387: "디스커버리",  # Discovery
        590: "퓨전",  # Fusion
        560: "유니버스",  # Universe
        559: "밸류 팩",  # Value Packs
    },
}

KNOWN_THEMES = {
    source_id: (group, korean_name)
    for group, names in _NAMES_BY_GROUP.items()
    for source_id, korean_name in names.items()
}
