export { formatPrice } from './locale'
const dates = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' })

export function formatDate(value) {
  const date = new Date(value)
  return value && !Number.isNaN(date.getTime()) ? dates.format(date) : ''
}
