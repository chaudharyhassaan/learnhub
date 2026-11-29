export const LOCALE = 'en-PK'
export const CURRENCY = 'PKR'
export const TIME_ZONE = 'Asia/Karachi'

const PKT_OFFSET = '+05:00'
const PKT_OFFSET_MS = 5 * 60 * 60 * 1000
export const DAY_MS = 24 * 60 * 60 * 1000
const numberFormat = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 })
const dates = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, day: 'numeric', month: 'short', year: 'numeric' })
const times = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, hour: 'numeric', minute: '2-digit', hour12: true })
const monthLabels = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, month: 'long', year: 'numeric' })
const dayLabels = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, weekday: 'long', day: 'numeric', month: 'long' })
const weekdays = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, weekday: 'short' })

export function formatNumber(value) {
  return numberFormat.format(value)
}

export function formatMoney(amount) {
  return CURRENCY + ' ' + formatNumber(amount)
}

export function formatPrice(amount) {
  return amount === 0 ? 'Free' : formatMoney(amount)
}

function formatWith(formatter, value) {
  const isDayKey = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  const date = new Date(isDayKey ? value + 'T00:00:00' + PKT_OFFSET : value)
  return value != null && Number.isFinite(date.getTime()) ? formatter.format(date) : ''
}

export function formatDate(value) {
  return formatWith(dates, value)
}

export function formatTime(value, showZone = true) {
  const time = formatWith(times, value)
  return time && showZone ? time + ' PKT' : time
}

export function formatDateTime(value) {
  const date = formatDate(value)
  return date ? date + ', ' + formatTime(value) : ''
}

export const formatMonth = value => formatWith(monthLabels, value)
export const formatCalendarDay = value => formatWith(dayLabels, value)
export const formatWeekday = value => formatWith(weekdays, value)

// UTC fields on a shifted date represent Pakistan wall-clock fields.
function pakistanClock(value) {
  return new Date(new Date(value).getTime() + PKT_OFFSET_MS)
}

export function calendarParts(value) {
  const date = pakistanClock(value)
  return { year: date.getUTCFullYear(), month: date.getUTCMonth(), day: date.getUTCDate(), weekday: date.getUTCDay() }
}

export function pakistanDate(year, month, day, hour = 0) {
  return new Date(Date.UTC(year, month, day, hour) - PKT_OFFSET_MS)
}

export function startOfWeek(value) {
  const { year, month, day, weekday } = calendarParts(value)
  return pakistanDate(year, month, day - (weekday + 6) % 7)
}

export function toLocalInput(value) {
  const date = pakistanClock(value)
  return value && Number.isFinite(date.getTime()) ? date.toISOString().slice(0, 16) : ''
}

export function toIsoDate(value) {
  return value ? new Date(value + PKT_OFFSET).toISOString() : null
}
