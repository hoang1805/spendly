// Telegram Bot API, called straight from the browser (no server).
const api = (token, method) => `https://api.telegram.org/bot${token}/${method}`
const INTERVAL = { daily: 24 * 3600000, weekly: 7 * 24 * 3600000 }

export const isDue = (lastAt, freq, now = Date.now()) => !lastAt || now - lastAt >= INTERVAL[freq]

async function call(res) {
  const j = await (await res).json()
  if (!j.ok) throw new Error(j.description || 'Telegram báo lỗi')
  return j.result
}

export async function findChatId(token) {
  const updates = await call(fetch(api(token, 'getUpdates')))
  const chat = updates.map((u) => u.message?.chat).filter(Boolean).at(-1)
  if (!chat) throw new Error('Chưa thấy tin nhắn nào. Mở bot trên Telegram, bấm Start (hoặc gửi /start), rồi thử lại.')
  return chat.id
}

export async function sendDocument(token, chatId, blob, filename, caption) {
  const form = new FormData()
  form.append('chat_id', String(chatId))
  form.append('caption', caption)
  form.append('document', blob, filename)
  return call(fetch(api(token, 'sendDocument'), { method: 'POST', body: form }))
}
