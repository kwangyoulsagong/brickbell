"""처음 공개하는 테마. 그 뒤로는 운영자가 정한 값을 따른다."""

from dataclasses import dataclass


@dataclass(frozen=True)
class OpeningTheme:
    korean_name: str
    slug: str
    display_order: int


OPENING_THEMES = {
    186: OpeningTheme("캐슬", "castle", 10),
    52: OpeningTheme("시티", "city", 20),
    50: OpeningTheme("타운", "town", 30),
    147: OpeningTheme("해적", "pirates", 40),
    158: OpeningTheme("스타워즈", "star-wars", 50),
    1: OpeningTheme("테크닉", "technic", 60),
    721: OpeningTheme("아이콘", "icons", 70),
    769: OpeningTheme("보태니컬", "botanicals", 80),
    435: OpeningTheme("닌자고", "ninjago", 90),
}
