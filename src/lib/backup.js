import { db, allSettings, getSetting, setSetting } from './db.js'
import { sendDocument, isDue } from './telegram.js'
import { today } from './dates.js'

const STORES = ['funds', 'categories', 'transactions', 'recurring', 'pending']
// Device-only settings: lock state and Telegram credentials are never exported or overwritten by an import.
const LOCK_KEYS = ['pinHash', 'pinSalt', 'webauthnCredentialId', 'faceIdEnabled', 'pinFails', 'pinLockUntil', 'tgToken', 'tgChatId']

export async function exportData() {
  const d = await db()
  const out = { app: 'spendly', version: 1, exportedAt: new Date().toISOString() }
  for (const s of STORES) out[s] = await d.getAll(s)
  out.settings = Object.fromEntries(Object.entries(await allSettings()).filter(([k]) => !LOCK_KEYS.includes(k)))
  return out
}

export function validateBackup(obj) {
  const bad = (msg) => { throw new Error(`File sao lưu không hợp lệ: ${msg}`) }
  if (!obj || typeof obj !== 'object' || obj.app !== 'spendly') bad('không phải file của Spendly')
  if (obj.version !== 1) bad('phiên bản không được hỗ trợ')
  for (const s of STORES) if (!Array.isArray(obj[s])) bad(`thiếu dữ liệu "${s}"`)
  for (const s of STORES) if (obj[s].some((r) => !r || typeof r.id !== 'string')) bad(`dữ liệu "${s}" bị hỏng`)
  const isDate = (k) => typeof k === 'string' && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(k)
  const isAmt = (n) => Number.isFinite(n)
  if (obj.transactions.some((t) => !['income', 'expense', 'transfer'].includes(t.kind) || !isDate(t.date) || !isAmt(t.amount))) bad('giao dịch bị hỏng')
  if (obj.recurring.some((r) => !['income', 'expense'].includes(r.kind) || !['daily', 'weekly', 'monthly', 'yearly'].includes(r.freq) || !isDate(r.startDate) || !isDate(r.generatedThrough) || !isAmt(r.amount))) bad('khoản định kỳ bị hỏng')
  if (obj.pending.some((p) => !isDate(p.dueDate) || typeof p.recurringId !== 'string' || !isAmt(p.amount))) bad('khoản chờ xác nhận bị hỏng')
  if (obj.settings && typeof obj.settings !== 'object') bad('cài đặt bị hỏng')
}

// Validates first; then replaces all data (keeping the lock) in one transaction.
export async function importData(obj) {
  validateBackup(obj)
  const d = await db()
  const tx = d.transaction([...STORES, 'settings'], 'readwrite')
  const ops = []
  for (const s of STORES) {
    ops.push(tx.objectStore(s).clear())
    for (const row of obj[s]) ops.push(tx.objectStore(s).put(row))
  }
  const st = tx.objectStore('settings')
  for (const k of await st.getAllKeys()) if (!LOCK_KEYS.includes(k)) ops.push(st.delete(k))
  for (const [k, v] of Object.entries(obj.settings ?? {})) if (!LOCK_KEYS.includes(k)) ops.push(st.put(v, k))
  await Promise.all([...ops, tx.done])
}

export async function backupFile() {
  const data = await exportData()
  const file = new File([JSON.stringify(data)], `spendly-${today()}.json`, { type: 'application/json' })
  return { file, count: data.transactions.length }
}

export async function sendToTelegram() {
  const [token, chatId] = [await getSetting('tgToken'), await getSetting('tgChatId')]
  if (!token || !chatId) throw new Error('Chưa kết nối Telegram')
  const { file, count } = await backupFile()
  await sendDocument(token, chatId, file, file.name, `Spendly sao lưu ${today().split('-').reverse().join('/')} · ${count} giao dịch`)
  await setSetting('lastAutoBackupAt', Date.now())
  await setSetting('autoBackupError', null)
  await setSetting('lastBackupAt', today())
}

export async function downloadBackup() {
  const { file } = await backupFile()
  const name = file.name
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name })
    } catch (e) {
      if (e.name === 'AbortError') return false
      throw e
    }
  } else {
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: name })
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  await setSetting('lastBackupAt', today())
  return true
}

let running = false
// Runs when the app opens or resumes (iOS gives web apps no background time).
export async function autoBackupIfDue() {
  if (running || !(await getSetting('autoBackup')) || !isDue(await getSetting('lastAutoBackupAt'), (await getSetting('autoBackupFreq')) ?? 'daily')) return false
  running = true
  try {
    await sendToTelegram()
    return true
  } catch (e) {
    await setSetting('autoBackupError', e.message)
    return false
  } finally {
    running = false
  }
}
