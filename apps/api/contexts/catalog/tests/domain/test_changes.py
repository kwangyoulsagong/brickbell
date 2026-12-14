from dataclasses import replace
from datetime import date
from unittest import TestCase

from contexts.catalog.domain.changes import compare
from contexts.catalog.tests.factories import source_catalog

TODAY = date(2026, 12, 14)


class CompareTest(TestCase):
    def setUp(self) -> None:
        self.sets = dict(source_catalog().sets)

    def test_그대로면_바꿀_것이_없다(self) -> None:
        changes = compare(self.sets, self.sets, TODAY)

        self.assertEqual((changes.created, changes.updated), ([], []))

    def test_새_세트와_바뀐_세트를_나눈다(self) -> None:
        stored = {"375-2": replace(self.sets["375-2"], name="Old name")}

        changes = compare(stored, {key: self.sets[key] for key in ("375-2", "6074-1")}, TODAY)

        self.assertEqual(changes.created, [self.sets["6074-1"]])
        self.assertEqual(changes.updated, [self.sets["375-2"]])

    def test_사라진_세트에는_사라진_날을_적는다(self) -> None:
        changes = compare({"375-2": self.sets["375-2"]}, {}, TODAY)

        self.assertEqual(changes.updated, [replace(self.sets["375-2"], missing_since=TODAY)])

    def test_이미_사라진_세트의_날짜는_그대로다(self) -> None:
        gone = replace(self.sets["375-2"], missing_since=date(2026, 12, 1))

        self.assertEqual(compare({"375-2": gone}, {}, TODAY).updated, [])

    def test_돌아온_세트는_날짜를_지운다(self) -> None:
        gone = replace(self.sets["375-2"], missing_since=date(2026, 12, 1))

        changes = compare({"375-2": gone}, {"375-2": self.sets["375-2"]}, TODAY)

        self.assertIsNone(changes.updated[0].missing_since)
