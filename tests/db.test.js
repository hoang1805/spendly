import { beforeEach, expect, test } from 'vitest'
import { seedIfEmpty, all, save, isInUse, confirmPending, skipPending, deleteRecurring, getSetting, setSetting, resetForTests } from '../src/lib/db.js'

beforeEach(resetForTests)

test('seedIfEmpty creates one fund and default categories, once', async () => {
  await seedIfEmpty()
  await seedIfEmpty()
  expect(await all('funds')).toHaveLength(1)
  const cats = await all('categories')
  expect(cats.filter((c) => c.kind === 'income')).toHaveLength(5)
  expect(cats.filter((c) => c.kind === 'expense')).toHaveLength(10)
  expect((await all('funds'))[0]).toMatchObject({ name: 'Quỹ chung', percent: 100, hidden: false })
})

test('save assigns id and createdAt for transactions', async () => {
  const tx = await save('transactions', { kind: 'expense', amount: 1000, date: '2026-11-28' })
  expect(tx.id).toBeTruthy()
  expect(tx.createdAt).toBeTruthy()
  expect(await all('transactions')).toHaveLength(1)
})

test('isInUse detects fund and category usage', async () => {
  const used = await save('funds', { name: 'A' })
  const unused = await save('funds', { name: 'B' })
  await save('transactions', { kind: 'expense', amount: 1, date: '2026-11-28', fundId: used.id, categoryId: 'c1' })
  expect(await isInUse('fund', used.id)).toBe(true)
  expect(await isInUse('fund', unused.id)).toBe(false)
  expect(await isInUse('category', 'c1')).toBe(true)
  await save('recurring', { kind: 'income', amount: 1, categoryId: 'c2', allocations: [{ fundId: unused.id, amount: 1 }] })
  expect(await isInUse('fund', unused.id)).toBe(true)
  expect(await isInUse('category', 'c2')).toBe(true)
})

test('confirmPending creates a transaction on the due date and removes the pending item', async () => {
  const r = await save('recurring', { kind: 'expense', amount: 500, categoryId: 'c', fundId: 'f' })
  const p = await save('pending', { recurringId: r.id, dueDate: '2026-11-01', amount: 500, fundId: 'f' })
  await confirmPending(p.id, { amount: 600 })
  expect(await all('pending')).toHaveLength(0)
  const [tx] = await all('transactions')
  expect(tx).toMatchObject({ recurringId: r.id, date: '2026-11-01', amount: 600, kind: 'expense', categoryId: 'c', fundId: 'f' })
})

test('skipPending removes without creating a transaction', async () => {
  const p = await save('pending', { recurringId: 'r', dueDate: '2026-11-01', amount: 1 })
  await skipPending(p.id)
  expect(await all('pending')).toHaveLength(0)
  expect(await all('transactions')).toHaveLength(0)
})

test('deleteRecurring removes only its own pending items', async () => {
  const a = await save('recurring', { kind: 'expense', amount: 1 })
  const b = await save('recurring', { kind: 'expense', amount: 1 })
  await save('pending', { recurringId: a.id, dueDate: '2026-11-01' })
  await save('pending', { recurringId: b.id, dueDate: '2026-11-01' })
  await deleteRecurring(a.id)
  expect(await all('recurring')).toHaveLength(1)
  const pend = await all('pending')
  expect(pend).toHaveLength(1)
  expect(pend[0].recurringId).toBe(b.id)
})

test('settings get/set with fallback', async () => {
  expect(await getSetting('theme', 'system')).toBe('system')
  await setSetting('theme', 'dark')
  expect(await getSetting('theme', 'system')).toBe('dark')
})
