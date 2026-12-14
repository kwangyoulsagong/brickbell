from collections import Counter
from unittest import TestCase

from contexts.catalog.domain.theme_labels import KNOWN_THEMES, ThemeGroup, UnlabeledTheme, label_themes


def unlabeled(source_id: int, source_name: str) -> UnlabeledTheme:
    return UnlabeledTheme(source_id, source_name, korean_name=None, group=ThemeGroup.OTHER)


class LabelThemesTest(TestCase):
    def test_주소_이름은_영어_이름에서_만든다(self) -> None:
        names = {
            "Super Heroes Marvel": "super-heroes-marvel",
            "Pokémon": "pokemon",
            "Gabby's Dollhouse": "gabbys-dollhouse",
            "Dino Attack / Dino 2010": "dino-attack-dino-2010",
            "Unikitty!": "unikitty",
            "레고": "theme-9000",
        }

        for source_name, slug in names.items():
            with self.subTest(source_name):
                self.assertEqual(label_themes([unlabeled(9000, source_name)], used_slugs=[])[0].slug, slug)

    def test_이미_있는_주소_이름이면_원본_번호를_붙인다(self) -> None:
        labels = label_themes(
            [unlabeled(9000, "Castle"), unlabeled(9001, "Space"), unlabeled(9002, "Space")], ["castle"]
        )

        self.assertEqual([label.slug for label in labels], ["castle-9000", "space", "space-9002"])

    def test_이름표의_묶음별_개수가_스펙과_같다(self) -> None:
        counts = Counter(group for group, _ in KNOWN_THEMES.values())

        self.assertEqual([counts[group] for group in ThemeGroup], [44, 24, 9, 9, 22, 17, 26])
