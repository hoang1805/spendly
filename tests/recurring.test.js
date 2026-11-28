import { beforeEach, expect, test } from 'vitest'
import { occurrences, newRuleDefaults, processRecurring } from '../src/lib/recurring.js'
import { all, save, resetForTests } from '../src/lib/db.js'
import { addDays } from '../src/lib/dates.js'

beforeEach(resetForTests)
const base = { startDate: '2020-01-01', endDate: null }

test('monthly on day 31 clamps to month end', () => {
  expect(occurrences({ ...base, freq: 'monthly', day: 31 }, '2025-12-31', '2026-04-30')).toEqual([
    '2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30',
  ])
})

test('yearly 29/2 clamps in non-leap years', () => {
  const r = { ...base, freq: 'yearly', month: 2, day: 29 }
  expect(occurrences(r, '2026-12-31', '2027-12-31')).toEqual(['2027-02-28'])
  expect(occurrences(r, '2027-12-31', '2028-12-31')).toEqual(['2028-02-29'])
})

test('weekly on Monday', () => {
  const o = occurrences({ ...base, freq: 'weekly', weekday: 1 }, '2026-10-31', '2026-11-30')
  expect(o).toHaveLength(5)
  expect(o[0]).toBe('2026-11-02')
})

test('daily respects startDate and endDate', () => {
  const r = { freq: 'daily', startDate: '2026-11-10', endDate: '2026-11-12' }
  expect(occurrences(r, '2026-11-01', '2026-11-30')).toEqual(['2026-11-10', '2026-11-11', '2026-11-12'])
})

test('newRuleDefaults sets generatedThrough to the day before start', () => {
  expect(newRuleDefaults('2026-11-01')).toEqual({ generatedThrough: '2026-10-31', active: true })
})

test('processRecurring after 90 days away is exact and idempotent', async () => {
  await save('recurring', { kind: 'expense', amount: 30000, fundId: 'f', categoryId: 'c', freq: 'daily', startDate: '2026-01-01', endDate: null, generatedThrough: '2026-08-30', active: true })
  expect(await processRecurring('2026-11-28')).toBe(90)
  expect(await processRecurring('2026-11-28')).toBe(0)
  const pend = await all('pending')
  expect(pend).toHaveLength(90)
  expect(pend[0]).toMatchObject({ amount: 30000, fundId: 'f' })
})

test('a rule started in the past produces past occurrences; inactive rules produce none', async () => {
  const todayKey = '2026-11-28'
  const start = addDays(todayKey, -9)
  await save('recurring', { kind: 'income', amount: 5, allocations: [{ fundId: 'f', amount: 5 }], freq: 'daily', startDate: start, endDate: null, ...newRuleDefaults(start) })
  await save('recurring', { kind: 'expense', amount: 1, fundId: 'f', freq: 'daily', startDate: start, endDate: null, ...newRuleDefaults(start), active: false })
  expect(await processRecurring(todayKey)).toBe(10)
  expect((await all('pending'))[0].allocations).toEqual([{ fundId: 'f', amount: 5 }])
})

test('a paused rule does not backfill the paused period when turned back on', async () => {
  const r = await save('recurring', { kind: 'expense', amount: 1, fundId: 'f', freq: 'daily', startDate: '2026-08-01', endDate: null, generatedThrough: '2026-08-31', active: false })
  expect(await processRecurring('2026-11-27')).toBe(0)
  await save('recurring', { ...(await all('recurring'))[0], active: true })
  expect(await processRecurring('2026-11-28')).toBe(1)
  expect(r.id).toBeTruthy()
})
