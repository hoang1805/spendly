import { all, allSettings, seedIfEmpty } from './db.js'
import { processRecurring } from './recurring.js'
import { monthOf, today } from './dates.js'

export const data = $state({ funds: [], categories: [], transactions: [], recurring: [], pending: [], settings: {} })
export const ui = $state({ today: today(), tab: 'calendar', selectedDate: today(), month: monthOf(today()), locked: false, form: null, pendingOpen: false })

export async function reload() {
  const [funds, categories, transactions, recurring, pending, settings] = await Promise.all([
    all('funds'), all('categories'), all('transactions'), all('recurring'), all('pending'), allSettings(),
  ])
  Object.assign(data, { funds, categories, transactions, recurring, pending, settings })
}

// iOS resumes home-screen apps without reloading, so "today" must be re-read.
export function refreshToday() {
  const t = today()
  if (t === ui.today) return
  if (ui.selectedDate === ui.today) (ui.selectedDate = t), (ui.month = monthOf(t))
  ui.today = t
}

export async function refreshRecurring() {
  // Always reload, even if processing fails: settings (incl. the PIN) must be loaded.
  try {
    await processRecurring(today())
  } finally {
    await reload()
  }
}

export async function init() {
  await seedIfEmpty()
  navigator.storage?.persist?.()
  await refreshRecurring()
}

export const fundById = (id) => data.funds.find((f) => f.id === id)
export const categoryById = (id) => data.categories.find((c) => c.id === id)
