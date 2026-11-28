import { addDays, daysInMonth, weekdayOf } from './dates.js'
import { db } from './db.js'

function matches(rule, k) {
  const [y, m, d] = k.split('-').map(Number)
  const clamp = (day, month) => Math.min(day, daysInMonth(y, month))
  switch (rule.freq) {
    case 'daily': return true
    case 'weekly': return weekdayOf(k) === rule.weekday
    case 'monthly': return d === clamp(rule.day, m)
    case 'yearly': return m === rule.month && d === clamp(rule.day, m)
  }
  return false
}

// Dates in (afterKey, throughKey] that also fall within [startDate, endDate].
export function occurrences(rule, afterKey, throughKey) {
  const from = rule.startDate && rule.startDate > afterKey ? rule.startDate : addDays(afterKey, 1)
  const to = rule.endDate && rule.endDate < throughKey ? rule.endDate : throughKey
  const out = []
  for (let k = from; k <= to; k = addDays(k, 1)) if (matches(rule, k)) out.push(k)
  return out
}

export const newRuleDefaults = (startDate) => ({ generatedThrough: addDays(startDate, -1), active: true })

export async function processRecurring(todayKey) {
  const d = await db()
  let added = 0
  for (const rule of await d.getAll('recurring')) {
    if (rule.generatedThrough >= todayKey) continue
    const tx = d.transaction(['recurring', 'pending'], 'readwrite')
    const fresh = await tx.objectStore('recurring').get(rule.id)
    if (!fresh) continue
    // A paused rule still advances, so turning it back on doesn't backfill the paused period.
    const dates = fresh.active ? occurrences(fresh, fresh.generatedThrough, todayKey) : []
    const share = fresh.kind === 'income' ? { allocations: fresh.allocations } : { fundId: fresh.fundId }
    for (const dueDate of dates) tx.objectStore('pending').put({ id: crypto.randomUUID(), recurringId: fresh.id, dueDate, amount: fresh.amount, ...share })
    tx.objectStore('recurring').put({ ...fresh, generatedThrough: todayKey })
    await tx.done
    added += dates.length
  }
  return added
}
