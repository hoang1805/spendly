import { expect, test } from 'vitest'
import { toKey, addDays, daysInMonth, monthGrid, weekdayOf, formatDayTitle, monthOf, parseKey, today } from '../src/lib/dates.js'

test('toKey uses local date, even at 23:59', () => {
  expect(toKey(new Date(2026, 10, 28, 23, 59))).toBe('2026-11-28')
  expect(toKey(new Date(2026, 0, 1, 0, 0))).toBe('2026-01-01')
})

test('parseKey round-trips through toKey', () => {
  expect(toKey(parseKey('2026-03-08'))).toBe('2026-03-08')
  expect(today()).toBe(toKey(new Date()))
})

test('addDays crosses month, leap day and year', () => {
  expect(addDays('2026-02-28', 1)).toBe('2026-03-01')
  expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
})

test('daysInMonth', () => {
  expect(daysInMonth(2026, 2)).toBe(28)
  expect(daysInMonth(2028, 2)).toBe(29)
  expect(daysInMonth(2026, 12)).toBe(31)
})

test('monthGrid starts Monday and covers whole weeks', () => {
  const g = monthGrid(2026, 11)
  expect(g[0]).toBe('2026-10-26')
  expect(g.length % 7).toBe(0)
  expect(g.at(-1)).toBe('2026-12-06')
})

test('weekdayOf, monthOf, formatDayTitle', () => {
  expect(weekdayOf('2026-11-28')).toBe(6)
  expect(weekdayOf('2026-11-29')).toBe(7)
  expect(monthOf('2026-11-28')).toBe('2026-11')
  expect(formatDayTitle('2026-11-28')).toBe('Thứ Bảy, 28/11/2026')
  expect(formatDayTitle('2026-11-29')).toBe('Chủ Nhật, 29/11/2026')
})
