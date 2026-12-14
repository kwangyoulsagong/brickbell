from unittest import TestCase

from contexts.catalog.domain.theme_sets import InvalidPageSizeError, ListedSet, SetPageRequest, ThemeSetSort


class DisplayNumberTest(TestCase):
    def test_끝의_1_만_뗀다(self) -> None:
        numbers = {"10305-1": "10305", "0011-2": "0011-2", "2-11": "2-11", "201908-mmb": "201908-mmb"}

        for set_number, shown in numbers.items():
            with self.subTest(set_number):
                self.assertEqual(ListedSet(1, set_number, "Castle", 1978, 1).display_number, shown)


class SetPageRequestTest(TestCase):
    def test_1개에서_100개까지만_받는다(self) -> None:
        for size in (0, -1, 101):
            with self.subTest(size), self.assertRaises(InvalidPageSizeError):
                SetPageRequest(size=size, sort=ThemeSetSort.NEWEST)

        self.assertEqual(SetPageRequest(size=100, sort=ThemeSetSort.NEWEST).size, 100)
