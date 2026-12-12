import json
import re
from datetime import datetime, timedelta, timezone

DAYS = ('mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun')
BONGAO_TIME = timezone(timedelta(hours=8))
CLOCK = re.compile(r'(?:[01][0-9]|2[0-3]):[0-5][0-9]')


def normalize_hours(value):
    if isinstance(value, str):
        value = json.loads(value)
    if not isinstance(value, list) or len(value) > 7:
        raise ValueError('Enter at most one opening interval per day.')
    days = {}
    for row in value:
        if not isinstance(row, dict) or row.get('day') not in DAYS or row['day'] in days:
            raise ValueError('Choose a valid, unique day for each opening interval.')
        day = row['day']
        if row.get('closed') is True:
            days[day] = {'day': day, 'closed': True}
            continue
        start, end = row.get('open'), row.get('close')
        if (not isinstance(start, str) or not CLOCK.fullmatch(start)
                or not isinstance(end, str) or not (end == '24:00' or CLOCK.fullmatch(end))
                or start == end):
            raise ValueError(f'Enter valid, different opening and closing times for {day.upper()}.')
        days[day] = {'day': day, 'open': start, 'close': end}
    return [days[day] for day in DAYS if day in days]


def open_status(hours, now=None):
    """Return True, False, or None (no hours published for this day)."""
    try:
        schedule = {row['day']: row for row in normalize_hours(hours)}
    except ValueError:
        return None
    now = (now or datetime.now(BONGAO_TIME)).astimezone(BONGAO_TIME)
    day, clock = now.weekday(), now.strftime('%H:%M')
    previous = schedule.get(DAYS[day - 1])
    if previous and not previous.get('closed') and clock < previous['close'] < previous['open']:
        return True
    today = schedule.get(DAYS[day])
    if not today:
        return None
    if today.get('closed'):
        return False
    start, end = today['open'], today['close']
    return clock >= start and (end < start or clock < end)
