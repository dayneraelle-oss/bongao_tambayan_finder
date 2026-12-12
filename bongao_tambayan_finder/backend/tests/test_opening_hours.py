import unittest
from datetime import datetime, timezone

from utils.opening_hours import normalize_hours, open_status


class WeeklyHoursTest(unittest.TestCase):
    def test_overnight_sunday_to_monday_uses_bongao_time(self):
        hours = [{'day': 'sun', 'open': '19:00', 'close': '02:00'},
                 {'day': 'mon', 'closed': True}]
        self.assertIs(open_status(hours, datetime(2026, 12, 13, 17, 59, tzinfo=timezone.utc)), True)
        self.assertIs(open_status(hours, datetime(2026, 12, 13, 18, 0, tzinfo=timezone.utc)), False)
        self.assertIsNone(open_status(hours, datetime(2026, 12, 15, 0, 0, tzinfo=timezone.utc)))

    def test_duplicate_and_invalid_intervals_rejected(self):
        for hours in ([{'day': 'mon', 'closed': True}] * 2,
                      [{'day': 'mon', 'open': '09:00', 'close': '09:00'}],
                      [{'day': 'mon', 'open': 'ab:cd', 'close': '21:00'}]):
            with self.subTest(hours=hours), self.assertRaises(ValueError):
                normalize_hours(hours)
