<script>
  import { data, reload } from '../lib/state.svelte.js'
  import { downloadBackup, importData, validateBackup } from '../lib/backup.js'
  import TelegramBackup from './TelegramBackup.svelte'

  let busy = $state(false)
  async function exp() {
    busy = true
    try { await downloadBackup(); await reload() } catch (e) { alert('Không xuất được file: ' + e.message) } finally { busy = false }
  }
  async function imp(e) {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    try {
      const obj = JSON.parse(await file.text())
      validateBackup(obj)
      const at = new Date(obj.exportedAt)
      const when = isNaN(at) ? 'không rõ ngày' : `ngày ${at.toLocaleDateString('vi-VN')} lúc ${at.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`
      const msg = `File sao lưu ${when}, gồm ${obj.transactions.length} giao dịch.\n\nThay toàn bộ dữ liệu hiện tại (${data.transactions.length} giao dịch) bằng file này?`
      if (!confirm(msg)) return
      await importData(obj)
      await reload()
      alert('Đã nhập dữ liệu.')
    } catch (err) {
      alert(err instanceof SyntaxError ? 'File không đọc được (không phải JSON).' : err.message)
    }
  }
  const last = $derived(data.settings.lastBackupAt ? data.settings.lastBackupAt.split('-').reverse().join('/') : 'chưa có')
</script>

<div class="card">
  <h3>Sao lưu</h3>
  <p class="muted">Dữ liệu chỉ nằm trong máy này. Xóa app là mất dữ liệu, nên hãy sao lưu thường xuyên.</p>
  <p class="last">Lần sao lưu gần nhất: <b>{last}</b></p>
  <h4>Thủ công</h4>
  <p class="muted">"Xuất file" mở bảng Chia sẻ của iPhone: gửi sang Zalo, Google Drive, Tệp, iCloud…</p>
  <div class="btns">
    <button class="btn primary" onclick={exp} disabled={busy}>Xuất file sao lưu</button>
    <label class="btn file">Nhập từ file<input type="file" accept="application/json,.json" onchange={imp} /></label>
  </div>
  <TelegramBackup />
</div>

<style>
  h3 { font-size: 15px; margin-bottom: 8px; }
  h4 { font-size: 14px; margin: 12px 0 4px; }
  p { margin: 0 0 8px; font-size: 14px; }
  .btns { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .file { display: grid; place-items: center; position: relative; overflow: hidden; }
  .file input { position: absolute; inset: 0; opacity: 0; }
</style>
