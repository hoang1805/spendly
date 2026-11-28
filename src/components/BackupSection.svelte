<script>
  import { data, reload } from '../lib/state.svelte.js'
  import { downloadBackup, importData } from '../lib/backup.js'

  let busy = $state(false)
  async function exp() {
    busy = true
    try { await downloadBackup(); await reload() } catch (e) { alert('Không xuất được file: ' + e.message) } finally { busy = false }
  }
  async function imp(e) {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file || !confirm('Thay toàn bộ dữ liệu hiện tại bằng dữ liệu trong file này?')) return
    try {
      await importData(JSON.parse(await file.text()))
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
  <p class="muted">Dữ liệu chỉ nằm trong máy này. Xóa app là mất dữ liệu, nên hãy xuất file sao lưu thường xuyên và lưu vào Tệp hoặc iCloud Drive.</p>
  <p class="last">Lần sao lưu gần nhất: <b>{last}</b></p>
  <div class="btns">
    <button class="btn primary" onclick={exp} disabled={busy}>Xuất file sao lưu</button>
    <label class="btn file">Nhập từ file<input type="file" accept="application/json,.json" onchange={imp} /></label>
  </div>
</div>

<style>
  h3 { font-size: 15px; margin-bottom: 8px; }
  p { margin: 0 0 8px; font-size: 14px; }
  .btns { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .file { display: grid; place-items: center; position: relative; overflow: hidden; }
  .file input { position: absolute; inset: 0; opacity: 0; }
</style>
