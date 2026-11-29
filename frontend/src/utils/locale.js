export const LOCALE = 'en-PK'
export const CURRENCY = 'PKR'
export const TIME_ZONE = 'Asia/Karachi'

const rupees = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 })

export function formatMoney(amount) {
  return CURRENCY + ' ' + rupees.format(amount)
}

export function formatPrice(amount) {
  return amount === 0 ? 'Free' : formatMoney(amount)
}
