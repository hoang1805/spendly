import { afterEach, expect, test, vi } from 'vitest'
import { isDue, findChatId, sendDocument } from '../src/lib/telegram.js'

afterEach(() => vi.unstubAllGlobals())
const H = 3600000

test('isDue: never sent, daily and weekly intervals', () => {
  const now = Date.UTC(2026, 10, 28)
  expect(isDue(undefined, 'daily', now)).toBe(true)
  expect(isDue(now - 23 * H, 'daily', now)).toBe(false)
  expect(isDue(now - 24 * H, 'daily', now)).toBe(true)
  expect(isDue(now - 6 * 24 * H, 'weekly', now)).toBe(false)
  expect(isDue(now - 7 * 24 * H, 'weekly', now)).toBe(true)
})

test('findChatId returns the latest private chat that messaged the bot', async () => {
  vi.stubGlobal('fetch', async (url) => {
    expect(url).toBe('https://api.telegram.org/botTOKEN/getUpdates')
    return { json: async () => ({ ok: true, result: [{ message: { chat: { id: 11 } } }, { my_chat_member: {} }, { message: { chat: { id: 42 } } }] }) }
  })
  expect(await findChatId('TOKEN')).toBe(42)
})

test('findChatId explains what to do when nobody has messaged the bot', async () => {
  vi.stubGlobal('fetch', async () => ({ json: async () => ({ ok: true, result: [] }) }))
  await expect(findChatId('TOKEN')).rejects.toThrow(/Start/)
})

test('sendDocument surfaces Telegram errors', async () => {
  vi.stubGlobal('fetch', async () => ({ json: async () => ({ ok: false, description: 'Unauthorized' }) }))
  await expect(sendDocument('BAD', 1, new Blob(['x']), 'a.json', 'cap')).rejects.toThrow('Unauthorized')
})

test('sendDocument posts the file to the chat', async () => {
  let sent
  vi.stubGlobal('fetch', async (url, opts) => ((sent = { url, form: opts.body }), { json: async () => ({ ok: true, result: {} }) }))
  await sendDocument('T', 42, new Blob(['{}']), 'spendly.json', 'hello')
  expect(sent.url).toBe('https://api.telegram.org/botT/sendDocument')
  expect(sent.form.get('chat_id')).toBe('42')
  expect(sent.form.get('caption')).toBe('hello')
  expect(sent.form.get('document').name).toBe('spendly.json')
})
