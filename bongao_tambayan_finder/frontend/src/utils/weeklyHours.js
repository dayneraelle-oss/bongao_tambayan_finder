export const WEEKDAYS = Object.entries({
  mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday',
  fri: 'Friday', sat: 'Saturday', sun: 'Sunday',
});

export function hoursStatus(value) {
  return value === true ? 'Open now' : value === false ? 'Closed now' : 'Hours unknown';
}
