"""우리가 정한 테마 묶음과 주소 이름. 처음 보는 테마에만 쓰고, 그 뒤로는 운영자가 정한 값을 따른다."""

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
    """아직 주소 이름이 없는 맨 위 테마. 운영자가 먼저 정해 둔 묶음은 남긴다."""

    source_id: int
    source_name: str
    group: ThemeGroup


@dataclass(frozen=True)
class ThemeLabel:
    source_id: int
    group: ThemeGroup
    slug: str


def label_themes(themes: Iterable[UnlabeledTheme], used_slugs: Iterable[str]) -> list[ThemeLabel]:
    taken = set(used_slugs)
    labels = []
    for theme in themes:
        slug = _choose_slug(theme, taken)
        taken.add(slug)
        labels.append(
            ThemeLabel(
                source_id=theme.source_id,
                group=KNOWN_GROUPS.get(theme.source_id, ThemeGroup.OTHER)
                if theme.group is ThemeGroup.OTHER
                else theme.group,
                slug=slug,
            )
        )
    return labels


def _choose_slug(theme: UnlabeledTheme, taken: set[str]) -> str:
    # 악센트를 떼고 로마자와 숫자만 남긴다: Pokémon → pokemon, Gabby's Dollhouse → gabbys-dollhouse
    plain_name = unicodedata.normalize("NFKD", theme.source_name).encode("ascii", "ignore").decode().lower()
    slug = re.sub(r"[^a-z0-9]+", "-", plain_name.replace("'", "")).strip("-") or "theme"
    return f"{slug}-{theme.source_id}" if slug in taken or slug == "theme" else slug


# 2026-12-14 의 맨 위 테마 151개
_THEME_IDS_BY_GROUP = {
    ThemeGroup.CHARACTERS: {
        158,  # Star Wars
        696,  # Super Heroes Marvel
        608,  # Disney
        695,  # Super Heroes DC
        577,  # Minecraft
        246,  # Harry Potter
        690,  # Super Mario
        602,  # Jurassic World
        578,  # The LEGO Movie
        604,  # Dimensions
        561,  # The Hobbit and Lord of the Rings
        776,  # Pokémon
        747,  # Sonic The Hedgehog
        269,  # Cars
        570,  # Teenage Mutant Ninja Turtles
        625,  # Unikitty!
        264,  # Indiana Jones
        752,  # Animal Crossing
        775,  # One Piece
        766,  # Fortnite
        272,  # SpongeBob SquarePants
        669,  # Overwatch
        748,  # Gabby's Dollhouse
        617,  # DC Super Hero Girls
        765,  # Wicked
        603,  # Scooby-Doo
        724,  # Avatar
        772,  # Bluey
        682,  # Trolls: World Tour
        575,  # The Lone Ranger
        689,  # Minions
        768,  # Wednesday
        270,  # Ben 10
        606,  # Angry Birds
        763,  # Despicable Me 4
        717,  # Speed Racer
        680,  # Stranger Things
        317,  # Avatar: The Last Airbender
        607,  # Ghostbusters
        764,  # The Legend of Zelda
        654,  # The Powerpuff Girls
        796,  # Shrek
        770,  # Horizon Adventures
        792,  # KPop Demon Hunters
    },
    ThemeGroup.ADVENTURE: {
        435,  # Ninjago
        186,  # Castle
        571,  # Legends of Chima
        605,  # Nexo Knights
        147,  # Pirates
        296,  # Adventurers
        749,  # Dreamzzz
        693,  # Monkie Kid
        600,  # Elves
        434,  # Ninja
        307,  # Aquazone
        676,  # Hidden Side
        304,  # Alpha Team
        302,  # Agents
        315,  # Atlantis
        475,  # Western
        386,  # Dinosaurs
        558,  # Monster Fighters
        407,  # Island Xtreme Stunts
        385,  # Dino Attack / Dino 2010
        474,  # Vikings
        437,  # Pharaoh's Quest
        464,  # Time Cruisers
        481,  # Dino
    },
    ThemeGroup.SPACE: {
        324,  # Bionicle
        126,  # Space
        400,  # Hero Factory
        258,  # Mindstorms
        389,  # Exo-Force
        439,  # Power Miners
        685,  # Galidor
        442,  # Rock Raiders
        463,  # Spybotics
    },
    ThemeGroup.CITY: {
        52,  # City
        50,  # Town
        1,  # Technic
        112,  # Racers
        233,  # Train
        411,  # Legoland
        601,  # Speed Champions
        363,  # Boat
        278,  # Model Team
    },
    ThemeGroup.DISPLAY: {
        535,  # Collectible Minifigures
        22,  # Creator
        206,  # Seasonal
        610,  # Brickheadz
        458,  # Sports
        576,  # LEGO Ideas and CUUSOO
        721,  # Icons
        688,  # DOTS
        599,  # LEGO Exclusive
        719,  # BrickLink Designer Program
        252,  # Architecture
        769,  # Botanicals
        686,  # Chinese Traditional Festivals
        709,  # LEGO Art
        787,  # Editions
        155,  # Modular Buildings
        276,  # Sculptures
        404,  # Hobby Sets
        694,  # Brick Sketches
        785,  # Nike
        671,  # Forma
        683,  # LEGO Originals
    },
    ThemeGroup.KIDS: {
        504,  # Duplo
        494,  # Friends
        440,  # Primo
        390,  # Fabuland
        34,  # Make & Create
        318,  # Belville
        500,  # Clikits
        580,  # Mixels
        621,  # Classic
        668,  # Scala
        591,  # Juniors
        399,  # Freestyle
        279,  # 4 Juniors
        502,  # Games
        713,  # VIDIYO
        441,  # Quatro
        801,  # Cutelings
    },
    ThemeGroup.OTHER: {
        507,  # Educational and Dacta
        501,  # Gear
        497,  # Books
        408,  # LEGO Brand Store
        443,  # Service Packs
        365,  # System
        465,  # Universal Building Set
        598,  # Promotional
        301,  # Other
        254,  # Bulk Bricks
        398,  # FIRST LEGO League
        425,  # Legoland Parks
        273,  # Studios
        438,  # Power Functions
        716,  # Modulex
        405,  # Homemaker
        364,  # Building Set with People
        646,  # Xtra
        480,  # Znap
        433,  # Minitalia
        432,  # Master Builder Academy
        397,  # Factory
        387,  # Discovery
        590,  # Fusion
        560,  # Universe
        559,  # Value Packs
    },
}

KNOWN_GROUPS = {source_id: group for group, source_ids in _THEME_IDS_BY_GROUP.items() for source_id in source_ids}
