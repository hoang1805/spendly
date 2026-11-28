// Date keys are local 'YYYY-MM-DD' strings. Never use toISOString(): it is UTC.
const pad = (n) => String(n).padStart(2, '0')

export const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const parseKey = (k) => {
  const [y, m, d] = k.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const today = () => toKey(new Date())
export const addDays = (k, n) => {
  const d = parseKey(k)
  d.setDate(d.getDate() + n)
  return toKey(d)
}
export const daysInMonth = (y, m) => new Date(y, m, 0).getDate()
export const monthOf = (k) => k.slice(0, 7)
export const weekdayOf = (k) => parseKey(k).getDay() || 7

export function monthGrid(y, m) {
  const first = `${y}-${pad(m)}-01`
  const last = `${y}-${pad(m)}-${pad(daysInMonth(y, m))}`
  const keys = []
  for (let k = addDays(first, 1 - weekdayOf(first)); k <= addDays(last, 7 - weekdayOf(last)); k = addDays(k, 1)) keys.push(k)
  return keys
}

const WEEKDAYS = ['', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật']
export const formatDayTitle = (k) => {
  const [y, m, d] = k.split('-')
  return `${WEEKDAYS[weekdayOf(k)]}, ${d}/${m}/${y}`
}
