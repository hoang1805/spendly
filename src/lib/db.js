import { openDB, deleteDB } from 'idb'

const NAME = 'spendly'
const DATA_STORES = ['funds', 'categories', 'transactions', 'recurring', 'pending']
let dbp

export function db() {
  dbp ??= openDB(NAME, 1, {
    upgrade(d) {
      const st = Object.fromEntries(DATA_STORES.map((s) => [s, d.createObjectStore(s, { keyPath: 'id' })]))
      d.createObjectStore('settings')
      st.transactions.createIndex('date', 'date')
      st.pending.createIndex('recurringId', 'recurringId')
    },
  })
  return dbp
}

export async function resetForTests() {
  if (dbp) (await dbp).close()
  dbp = undefined
  await deleteDB(NAME)
}

const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0)

export async function all(store) {
  const rows = await (await db()).getAll(store)
  return store === 'funds' || store === 'categories' ? rows.sort(byOrder) : rows
}

export async function save(store, obj) {
  const row = { ...obj, id: obj.id ?? crypto.randomUUID() }
  if (store === 'transactions') row.createdAt ??= Date.now()
  await (await db()).put(store, row)
  return row
}

export const remove = async (store, id) => (await db()).delete(store, id)
export const getSetting = async (key, fallback) => (await (await db()).get('settings', key)) ?? fallback
export const setSetting = async (key, value) => (await db()).put('settings', value, key)

const uses = (row, kind, id) =>
  kind === 'fund'
    ? row.fundId === id || row.fromFundId === id || row.toFundId === id || (row.allocations ?? []).some((a) => a.fundId === id)
    : row.categoryId === id

export async function isInUse(kind, id) {
  for (const s of ['transactions', 'recurring', 'pending']) if ((await all(s)).some((r) => uses(r, kind, id))) return true
  return false
}

export async function deleteRecurring(id) {
  const tx = (await db()).transaction(['recurring', 'pending'], 'readwrite')
  const keys = await tx.objectStore('pending').index('recurringId').getAllKeys(id)
  await Promise.all([tx.objectStore('recurring').delete(id), ...keys.map((k) => tx.objectStore('pending').delete(k)), tx.done])
}

export async function confirmPending(pendingId, fields = {}) {
  const tx = (await db()).transaction(['pending', 'recurring', 'transactions'], 'readwrite')
  const p = await tx.objectStore('pending').get(pendingId)
  const r = (await tx.objectStore('recurring').get(p.recurringId)) ?? {}
  const row = {
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    kind: r.kind,
    categoryId: r.categoryId ?? null,
    note: r.note ?? '',
    amount: p.amount,
    ...(p.allocations ? { allocations: p.allocations } : { fundId: p.fundId }),
    date: p.dueDate,
    recurringId: p.recurringId,
    ...fields,
  }
  await Promise.all([tx.objectStore('transactions').put(row), tx.objectStore('pending').delete(pendingId), tx.done])
  return row
}

export const skipPending = (id) => remove('pending', id)

const cat = (kind) => (c, i) => ({ id: crypto.randomUUID(), kind, name: c[0], icon: c[1], color: c[2], hidden: false, order: i })
// Colours follow the validated categorical order (dataviz reference palette).
const INCOME = [['Lương', '💼', '#008a17'], ['Thưởng', '🎁', '#f2a600'], ['Kinh doanh', '🏪', '#257de0'], ['Được cho', '🤝', '#ee7fac'], ['Khác', '➕', '#64748b']]
const EXPENSE = [
  ['Ăn uống', '🍜', '#f47230'], ['Đi lại', '🚕', '#257de0'], ['Nhà cửa', '🏠', '#6a4ce2'], ['Hóa đơn', '🧾', '#00b894'],
  ['Mua sắm', '🛍️', '#ee7fac'], ['Sức khỏe', '💊', '#ec4647'], ['Học tập', '📚', '#f2a600'], ['Giải trí', '🎬', '#008a17'],
  ['Hiếu hỉ', '💐', '#a16207'], ['Khác', '➕', '#64748b'],
]

export async function seedIfEmpty() {
  const tx = (await db()).transaction(['funds', 'categories'], 'readwrite')
  if ((await tx.objectStore('funds').count()) || (await tx.objectStore('categories').count())) return tx.done
  const writes = [
    tx.objectStore('funds').put({ id: crypto.randomUUID(), name: 'Quỹ chung', icon: '💰', color: '#1e40af', percent: 100, hidden: false, order: 0 }),
    ...INCOME.map(cat('income')).map((c) => tx.objectStore('categories').put(c)),
    ...EXPENSE.map(cat('expense')).map((c) => tx.objectStore('categories').put(c)),
  ]
  await Promise.all([...writes, tx.done])
}

export async function allSettings() {
  const d = await db()
  const [keys, values] = await Promise.all([d.getAllKeys('settings'), d.getAll('settings')])
  return Object.fromEntries(keys.map((k, i) => [k, values[i]]))
}
