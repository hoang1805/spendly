<script>
  import Sheet from './Sheet.svelte'
  import { data, reload } from '../lib/state.svelte.js'
  import { setSetting } from '../lib/db.js'
  import { hashPin, verifyPin, faceIdAvailable, registerFaceId } from '../lib/lock.js'
  import { downloadBackup } from '../lib/backup.js'

  let mode = $state(null) // 'set' | 'change' | 'off'
  let step = $state('pin') // 'pin' | 'warn'
  let f = $state({ current: '', pin1: '', pin2: '' })
  let err = $state('')
  let canFace = $state(false)
  faceIdAvailable().then((v) => (canFace = v))

  const locked = $derived(!!data.settings.pinHash)
  const valid = (p) => /^\d{4,6}$/.test(p)

  function open(m) {
    mode = m; step = 'pin'; err = ''; f = { current: '', pin1: '', pin2: '' }
  }
  async function checkCurrent() {
    if (await verifyPin(f.current, { hash: data.settings.pinHash, salt: data.settings.pinSalt })) return true
    err = 'Mã PIN hiện tại không đúng'
    return false
  }
  async function submit(e) {
    e.preventDefault()
    err = ''
    if (mode !== 'set' && !(await checkCurrent())) return
    if (mode === 'off') {
      for (const k of ['pinHash', 'pinSalt', 'faceIdEnabled', 'webauthnCredentialId', 'pinFails', 'pinLockUntil']) await setSetting(k, null)
      return done()
    }
    if (!valid(f.pin1)) return (err = 'Mã PIN gồm 4 đến 6 chữ số')
    if (f.pin1 !== f.pin2) return (err = 'Hai lần nhập không khớp')
    if (mode === 'set') return (step = 'warn')
    await savePin()
  }
  async function savePin(backupFirst = false) {
    if (backupFirst) {
      try { await downloadBackup() } catch (e) { alert('Không xuất được file: ' + e.message) }
    }
    const { hash, salt } = await hashPin(f.pin1)
    await setSetting('pinHash', hash)
    await setSetting('pinSalt', salt)
    await done()
  }
  async function done() {
    await reload()
    mode = null
  }
  async function toggleFace(e) {
    const on = e.target.checked
    try {
      if (on) await setSetting('webauthnCredentialId', await registerFaceId())
      await setSetting('faceIdEnabled', on)
    } catch {
      e.target.checked = false
      alert('Không bật được Face ID trên thiết bị này.')
    }
    await reload()
  }
  const TITLES = { set: 'Bật khóa bằng mã PIN', change: 'Đổi mã PIN', off: 'Tắt khóa' }
</script>

<div class="card">
  <h3>Bảo mật</h3>
  {#if !locked}
    <p class="muted">Khóa app bằng mã PIN để người khác không xem trộm khi cầm máy của bạn.</p>
    <button class="btn primary wide" onclick={() => open('set')}>Bật khóa bằng mã PIN</button>
  {:else}
    <p class="muted">App đang được khóa bằng mã PIN. Sang app khác rồi quay lại trong thời gian dưới đây thì không phải mở khóa, và mọi thứ đang làm dở được giữ nguyên.</p>
    <label class="field after"><span>Khóa lại khi rời app quá</span>
      <select class="input" value={String(data.settings.lockAfter ?? 60)} onchange={(e) => setSetting('lockAfter', Number(e.target.value)).then(reload)}>
        {#each [[0, 'Khóa ngay lập tức'], [60, '1 phút'], [300, '5 phút'], [900, '15 phút']] as [v, l]}<option value={String(v)}>{l}</option>{/each}
      </select>
    </label>
    {#if canFace}
      <label class="toggle"><input type="checkbox" checked={!!data.settings.faceIdEnabled} onchange={toggleFace} /> Mở khóa bằng Face ID</label>
    {/if}
    <div class="btns">
      <button class="btn" onclick={() => open('change')}>Đổi mã PIN</button>
      <button class="btn danger" onclick={() => open('off')}>Tắt khóa</button>
    </div>
  {/if}
</div>

{#if mode}
  <Sheet open={true} title={TITLES[mode]} onclose={() => (mode = null)}>
    {#if step === 'pin'}
      <form class="form" onsubmit={submit}>
        {#if mode !== 'set'}
          <label class="field"><span>Mã PIN hiện tại</span><input class="input" type="password" inputmode="numeric" autocomplete="off" maxlength="6" bind:value={f.current} /></label>
        {/if}
        {#if mode !== 'off'}
          <label class="field"><span>Mã PIN mới (4–6 số)</span><input class="input" type="password" inputmode="numeric" autocomplete="off" maxlength="6" bind:value={f.pin1} /></label>
          <label class="field"><span>Nhập lại mã PIN</span><input class="input" type="password" inputmode="numeric" autocomplete="off" maxlength="6" bind:value={f.pin2} /></label>
        {/if}
        {#if err}<p class="err" role="alert">{err}</p>{/if}
        <button class="btn primary" type="submit">{mode === 'off' ? 'Tắt khóa' : 'Tiếp tục'}</button>
      </form>
    {:else}
      <div class="warn">
        <p><b>Lưu ý quan trọng:</b> nếu quên mã PIN, cách duy nhất là xóa app, cài lại và nhập file sao lưu. Dữ liệu chưa sao lưu sẽ mất.</p>
        <p>Xuất file sao lưu ngay bây giờ?</p>
      </div>
      <div class="btns">
        <button class="btn" onclick={() => savePin(false)}>Để sau</button>
        <button class="btn primary" onclick={() => savePin(true)}>Xuất sao lưu</button>
      </div>
    {/if}
  </Sheet>
{/if}

<style>
  h3 { font-size: 15px; margin-bottom: 8px; }
  p { margin: 0 0 12px; font-size: 14px; }
  .wide { width: 100%; }
  .after { margin-bottom: 12px; }
  .btns { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .toggle { display: flex; align-items: center; gap: 10px; min-height: 44px; font-weight: 600; margin-bottom: 8px; }
  .toggle input { width: 22px; height: 22px; }
  .form { display: grid; gap: 16px; }
  .err { margin: 0; color: var(--expense); font-weight: 600; }
  .warn { background: #fef3c7; color: #78350f; border-radius: 12px; padding: 12px; }
  .warn p:last-child { margin: 0; }
</style>
