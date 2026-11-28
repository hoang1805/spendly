// All numbers are derived from transactions on demand; nothing is stored.
const add = (obj, k, v) => (obj[k] = (obj[k] ?? 0) + v)

export function fundBalances(txs) {
  const b = {}
  for (const t of txs) {
    if (t.kind === 'income') for (const a of t.allocations ?? []) add(b, a.fundId, a.amount)
    else if (t.kind === 'expense') add(b, t.fundId, -t.amount)
    else if (t.kind === 'transfer') add(b, t.fromFundId, -t.amount), add(b, t.toFundId, t.amount)
  }
  return b
}

export function dayTotals(txs, month) {
  const d = {}
  for (const t of txs) {
    if (t.kind === 'transfer' || !t.date.startsWith(month)) continue
    d[t.date] ??= { income: 0, expense: 0 }
    d[t.date][t.kind] += t.amount
  }
  return d
}

function summarize(txs) {
  let income = 0, expense = 0
  const cats = {}
  for (const t of txs) {
    if (t.kind === 'income') income += t.amount
    if (t.kind === 'expense') expense += t.amount, add(cats, t.categoryId, t.amount)
  }
  const byCategory = Object.entries(cats).map(([categoryId, amount]) => ({ categoryId, amount })).sort((a, b) => b.amount - a.amount)
  return { income, expense, net: income - expense, byCategory }
}

export function monthStats(txs, month) {
  const list = txs.filter((t) => t.date.startsWith(month))
  const byFund = {}
  const f = (id) => (byFund[id] ??= { in: 0, out: 0 })
  for (const t of list) {
    if (t.kind === 'income') for (const a of t.allocations ?? []) f(a.fundId).in += a.amount
    if (t.kind === 'expense') f(t.fundId).out += t.amount
    if (t.kind === 'transfer') f(t.fromFundId).out += t.amount, f(t.toFundId).in += t.amount
  }
  return { ...summarize(list), byFund }
}

export function yearStats(txs, year) {
  const list = txs.filter((t) => t.date.startsWith(`${year}-`))
  const months = Array.from({ length: 12 }, () => ({ income: 0, expense: 0 }))
  for (const t of list) if (t.kind !== 'transfer') months[Number(t.date.slice(5, 7)) - 1][t.kind] += t.amount
  return { ...summarize(list), months }
}

export function splitByPercent(amount, funds) {
  const use = funds.filter((f) => !f.hidden && f.percent > 0)
  const out = use.map((f) => ({ fundId: f.id, amount: Math.floor((amount * f.percent) / 100) }))
  const total = use.reduce((s, f) => s + f.percent, 0)
  if (total === 100 && out.length) {
    let big = 0
    use.forEach((f, i) => f.percent > use[big].percent && (big = i))
    out[big].amount += amount - out.reduce((s, a) => s + a.amount, 0)
  }
  return out
}

export const allocationGap = (amount, allocations) => amount - allocations.reduce((s, a) => s + (a.amount || 0), 0)
