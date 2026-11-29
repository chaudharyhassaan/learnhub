const TIME_ZONE = 'Asia/Karachi';
const PAKISTAN_OFFSET = '+05:00';
const DAY_MS = 24 * 60 * 60 * 1000;
const dayFormat = new Intl.DateTimeFormat('en-PK', {
  timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
});

// Group timestamps by the Pakistan calendar date, regardless of the server time zone.
function dayKey(date = new Date()) {
  const parts = dayFormat.formatToParts(date);
  const value = type => parts.find(part => part.type === type).value;
  return value('year') + '-' + value('month') + '-' + value('day');
}

function startOfDay(date = new Date(), daysAgo = 0) {
  const midnight = Date.parse(dayKey(date) + 'T00:00:00' + PAKISTAN_OFFSET);
  return new Date(midnight - daysAgo * DAY_MS);
}

// Require an explicit zone so an API caller's local time never becomes server time.
function hasExplicitTimeZone(value) {
  return /T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-](?:0\d|1[0-4]):[0-5]\d)$/.test(value) &&
    Number.isFinite(Date.parse(value));
}

module.exports = { TIME_ZONE, DAY_MS, dayKey, startOfDay, hasExplicitTimeZone };
