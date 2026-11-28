// Keep timezone conversion out of the individual course-work forms.
export function toLocalInput(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export function toIsoDate(value) {
  return value ? new Date(value).toISOString() : null
}
