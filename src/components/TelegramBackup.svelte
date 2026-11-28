<script>
  import { data, reload } from '../lib/state.svelte.js'
  import { setSetting } from '../lib/db.js'
  import { findChatId } from '../lib/telegram.js'
  import { sendToTelegram } from '../lib/backup.js'

  let token = $state('')
  let busy = $state(false)
  const s = $derived(data.settings)
  const connected = $derived(!!(s.tgToken && s.tgChatId))
  const lastAt = $derived(s.lastAutoBackupAt ? new Date(s.lastAutoBackupAt).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }) : 'chưa có')

  async function run(fn, ok) {
    busy = true
    try {
      await fn()
      if (ok) alert(ok)
    } catch (e) {
      alert(e.message === 'Failed to fetch' ? 'Không kết nối được Telegram. Kiểm tra mạng rồi thử lại.' : e.message)
    } finally {
      busy = false
      await reload()
    }
  }
  const connect = () => run(async () => {
    const t = token.trim()
    const chatId = await findChatId(t)
    await setSetting('tgToken', t)
    await setSetting('tgChatId', chatId)
    await sendToTelegram()
    token = ''
  }, 'Đã kết nối. Kiểm tra Telegram, bạn sẽ thấy file sao lưu đầu tiên.')
  const sendNow = () => run(sendToTelegram, 'Đã gửi bản sao lưu lên Telegram.')
  const disconnect = () => confirm('Ngắt kết nối Telegram? App sẽ ngừng tự gửi sao lưu.') &&
    run(async () => { for (const k of ['tgToken', 'tgChatId', 'autoBackupError']) await setSetting(k, null); await setSetting('autoBackup', false) })
  const set = (k, v) => setSetting(k, v).then(reload)
</script>

<div class="tg">
  <label class="toggle"><input type="checkbox" checked={!!s.autoBackup} onchange={(e) => set('autoBackup', e.target.checked)} /> Tự động sao lưu qua Telegram</label>

  {#if s.autoBackup || connected}
    {#if connected}
      <label class="field"><span>Tần suất</span>
        <select class="input" value={s.autoBackupFreq ?? 'daily'} onchange={(e) => set('autoBackupFreq', e.target.value)}>
          <option value="daily">Mỗi ngày</option><option value="weekly">Mỗi tuần</option>
        </select>
      </label>
      <p class="muted small">iPhone không cho web app chạy ngầm, nên bản sao lưu được gửi khi bạn mở app (nếu đã đến hạn).</p>
      <p class="small">Lần gửi gần nhất: <b>{lastAt}</b></p>
      {#if s.autoBackupError}<p class="err small" role="alert">Lần gửi trước bị lỗi: {s.autoBackupError}</p>{/if}
      <div class="btns">
        <button class="btn" onclick={disconnect} disabled={busy}>Ngắt kết nối</button>
        <button class="btn primary" onclick={sendNow} disabled={busy}>Gửi ngay</button>
      </div>
    {:else}
      <ol class="small">
        <li>Mở Telegram, tìm <b>@BotFather</b>, gửi <code>/newbot</code> rồi đặt tên. BotFather sẽ gửi cho bạn một <b>mã bot</b> (dạng <code>123456:ABC…</code>).</li>
        <li>Bấm vào link bot vừa tạo, bấm <b>Start</b>.</li>
        <li>Dán mã bot vào đây và bấm Kết nối.</li>
      </ol>
      <label class="field"><span>Mã bot</span><input class="input" type="password" autocomplete="off" bind:value={token} placeholder="123456:ABC..." /></label>
      <button class="btn primary" onclick={connect} disabled={busy || !token.trim()}>{busy ? 'Đang kết nối…' : 'Kết nối'}</button>
      <p class="muted small">Mã bot chỉ lưu trong máy này và không nằm trong file sao lưu.</p>
    {/if}
  {/if}
</div>

<style>
  .tg { display: grid; gap: 12px; border-top: 1px solid var(--border); padding-top: 12px; margin-top: 4px; }
  .toggle { display: flex; align-items: center; gap: 10px; min-height: 44px; font-weight: 600; }
  .toggle input { width: 22px; height: 22px; }
  .small { font-size: 14px; margin: 0; }
  ol { padding-left: 20px; display: grid; gap: 6px; }
  code { font-size: 13px; background: var(--surface-2); padding: 1px 4px; border-radius: 4px; }
  .btns { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .err { color: var(--expense); }
</style>
