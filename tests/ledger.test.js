import { expect, test } from 'vitest'
import { fundBalances, dayTotals, monthStats, yearStats, splitByPercent, allocationGap } from '../src/lib/ledger.js'

const txs = [
  { kind: 'income', amount: 10000000, date: '2026-11-05', categoryId: 'luong', allocations: [{ fundId: 'A', amount: 6000000 }, { fundId: 'B', amount: 4000000 }] },
  { kind: 'expense', amount: 500000, date: '2026-11-05', categoryId: 'an', fundId: 'A' },
  { kind: 'expense', amount: 800000, date: '2026-11-06', categoryId: 'nha', fundId: 'A' },
  { kind: 'transfer', amount: 1000000, date: '2026-11-06', fromFundId: 'B', toFundId: 'A' },
  { kind: 'expense', amount: 200000, date: '2026-10-31', categoryId: 'an', fundId: 'B' },
]

test('fundBalances applies income allocations, expenses and transfers', () => {
  expect(fundBalances(txs)).toEqual({ A: 6000000 - 500000 - 800000 + 1000000, B: 4000000 - 1000000 - 200000 })
})

test('fundBalances does not depend on whether a fund is hidden', () => {
  // hidden is a property of the fund list, not the transactions: balance B is still counted
  const funds = [{ id: 'A' }, { id: 'B', hidden: true }]
  expect(fundBalances(txs).B).toBe(2800000)
  expect(funds.length).toBe(2)
})

test('dayTotals ignores transfers and other months', () => {
  const d = dayTotals(txs, '2026-11')
  expect(d['2026-11-05']).toEqual({ income: 10000000, expense: 500000 })
  expect(d['2026-11-06']).toEqual({ income: 0, expense: 800000 })
  expect(d['2026-10-31']).toBeUndefined()
})

test('monthStats totals, categories sorted desc, per-fund in/out', () => {
  const m = monthStats(txs, '2026-11')
  expect(m).toMatchObject({ income: 10000000, expense: 1300000, net: 8700000 })
  expect(m.byCategory).toEqual([{ categoryId: 'nha', amount: 800000 }, { categoryId: 'an', amount: 500000 }])
  expect(m.byFund.A).toEqual({ in: 7000000, out: 1300000 })
  expect(m.byFund.B).toEqual({ in: 4000000, out: 1000000 })
})

test('yearStats months match monthStats', () => {
  const y = yearStats(txs, 2026)
  expect(y.months[10]).toEqual({ income: 10000000, expense: 1300000 })
  expect(y.months[9]).toEqual({ income: 0, expense: 200000 })
  expect(y).toMatchObject({ income: 10000000, expense: 1500000, net: 8500000 })
  expect(y.byCategory[0]).toEqual({ categoryId: 'nha', amount: 800000 })
})

test('splitByPercent floors and gives remainder to largest percent', () => {
  expect(splitByPercent(1000000, [{ id: 'A', percent: 55 }, { id: 'B', percent: 45 }])).toEqual([
    { fundId: 'A', amount: 550000 }, { fundId: 'B', amount: 450000 },
  ])
  const s = splitByPercent(100, [{ id: 'A', percent: 33 }, { id: 'B', percent: 33 }, { id: 'C', percent: 34 }])
  expect(s.reduce((a, x) => a + x.amount, 0)).toBe(100)
  expect(s.find((x) => x.fundId === 'C').amount).toBe(34)
  const r = splitByPercent(101, [{ id: 'A', percent: 50 }, { id: 'B', percent: 50 }])
  expect(r).toEqual([{ fundId: 'A', amount: 51 }, { fundId: 'B', amount: 50 }])
})

test('splitByPercent skips hidden and zero-percent funds', () => {
  expect(splitByPercent(100, [{ id: 'A', percent: 100 }, { id: 'B', percent: 50, hidden: true }, { id: 'C', percent: 0 }])).toEqual([
    { fundId: 'A', amount: 100 },
  ])
})

test('allocationGap', () => {
  expect(allocationGap(100, [{ amount: 60 }])).toBe(40)
  expect(allocationGap(100, [{ amount: 60 }, { amount: 40 }])).toBe(0)
  expect(allocationGap(100, [{ amount: 120 }])).toBe(-20)
})
