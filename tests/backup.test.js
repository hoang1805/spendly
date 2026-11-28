import { beforeEach, expect, test } from 'vitest'
import { exportData, importData, validateBackup } from '../src/lib/backup.js'
import { all, save, seedIfEmpty, setSetting, getSetting, resetForTests } from '../src/lib/db.js'

beforeEach(async () => {
  await resetForTests()
  await seedIfEmpty()
  await save('transactions', { kind: 'expense', amount: 1000, date: '2026-11-28', fundId: 'f', categoryId: 'c' })
  await save('transactions', { kind: 'income', amount: 5000, date: '2026-11-27', allocations: [{ fundId: 'f', amount: 5000 }], categoryId: 'c' })
  await setSetting('theme', 'dark')
  await setSetting('pinHash', 'HASH')
  await setSetting('pinSalt', 'SALT')
})

test('export excludes lock settings', async () => {
  const d = await exportData()
  expect(d).toMatchObject({ app: 'spendly', version: 1 })
  expect(d.transactions).toHaveLength(2)
  expect(d.settings.theme).toBe('dark')
  expect(d.settings.pinHash).toBeUndefined()
  expect(d.settings.pinSalt).toBeUndefined()
})

test('import round-trips data and keeps lock settings', async () => {
  const d = await exportData()
  await save('transactions', { kind: 'expense', amount: 1, date: '2026-01-01' })
  await setSetting('theme', 'light')
  await importData(JSON.parse(JSON.stringify(d)))
  expect((await all('transactions')).map((t) => t.amount).sort()).toEqual([1000, 5000])
  expect(await all('funds')).toEqual(d.funds)
  expect(await getSetting('theme')).toBe('dark')
  expect(await getSetting('pinHash')).toBe('HASH')
})

test('invalid files are rejected before anything is written', async () => {
  const before = await all('transactions')
  await expect(importData({ app: 'other' })).rejects.toThrow()
  const d = await exportData()
  await expect(importData({ ...d, transactions: 'x' })).rejects.toThrow()
  await expect(importData({ ...d, transactions: [{ id: '1', kind: 'expense' }] })).rejects.toThrow()
  await expect(importData({ ...d, version: 99 })).rejects.toThrow()
  expect(await all('transactions')).toEqual(before)
})

test('validateBackup accepts a real export', async () => {
  expect(() => validateBackup(exportData)).toThrow()
  const d = await exportData()
  expect(() => validateBackup(d)).not.toThrow()
})

test('rejects rows that would crash the app after import', async () => {
  const d = await exportData()
  const before = await all('transactions')
  await expect(importData({ ...d, recurring: [{ id: 'r', kind: 'expense', amount: 1 }] })).rejects.toThrow()
  await expect(importData({ ...d, pending: [{ id: 'p', recurringId: 'r' }] })).rejects.toThrow()
  await expect(importData({ ...d, transactions: [{ id: 't', kind: 'expense', amount: 1, date: '2026-13-01' }] })).rejects.toThrow()
  expect(await all('transactions')).toEqual(before)
})
