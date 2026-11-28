<script>
  import { onMount } from 'svelte'
  import Icon from './Icon.svelte'
  import { data, reload } from '../lib/state.svelte.js'
  import { setSetting } from '../lib/db.js'
  import { verifyPin, unlockWithFaceId, lockoutMs } from '../lib/lock.js'

  let { onunlock } = $props()
  let pin = $state('')
  let shake = $state(false)
  let help = $state(false)
  let now = $state(Date.now())
  const face = $derived(data.settings.faceIdEnabled && data.settings.webauthnCredentialId)
  const wait = $derived(Math.max(0, Math.ceil(((data.settings.pinLockUntil ?? 0) - now) / 1000)))

  async function unlock() {
    if (data.settings.pinFails) await setSetting('pinFails', 0), await setSetting('pinLockUntil', 0), await reload()
    onunlock()
  }
  // Every tap is kept; each check runs on the PIN as it was when that digit was typed.
  async function press(d) {
    if (wait || shake || pin.length >= 6) return
    pin += d
    const p = pin
    if (p.length < 4) return
    if (await verifyPin(p, { hash: data.settings.pinHash, salt: data.settings.pinSalt })) return unlock()
    if (p.length === 6 && pin === p) {
      const fails = (data.settings.pinFails ?? 0) + 1
      await setSetting('pinFails', fails)
      await setSetting('pinLockUntil', Date.now() + lockoutMs(fails))
      await reload()
      now = Date.now()
      shake = true
      setTimeout(() => ((shake = false), (pin = '')), 450)
    }
  }
  async function tryFace() {
    if (await unlockWithFaceId(data.settings.webauthnCredentialId)) unlock()
  }
  onMount(() => {
    if (face) tryFace()
    const t = setInterval(() => (now = Date.now()), 1000)
    return () => clearInterval(t)
  })
</script>

<div class="lock" role="dialog" aria-modal="true" aria-label="Mở khóa Spendly">
  <!-- iOS only allows Face ID right after a tap, so the whole background is one big Face ID button. -->
  {#if face}<button class="tapzone" aria-label="Mở bằng Face ID" onclick={tryFace}></button>{/if}
  <Icon name="lock" size={32} />
  <h1>Spendly</h1>
  <p class="muted" role="status">{wait ? `Nhập sai nhiều lần. Thử lại sau ${wait} giây` : 'Nhập mã PIN'}</p>
  <div class="dots" class:shake aria-live="polite" aria-label="Đã nhập {pin.length} số">
    {#each Array(6) as _, i}<span class:on={i < pin.length}></span>{/each}
  </div>
  <div class="pad">
    {#each ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as d}<button disabled={!!wait} onclick={() => press(d)}>{d}</button>{/each}
    {#if face}<button class="fn" aria-label="Mở bằng Face ID" onclick={tryFace}><Icon name="face" size={28} /></button>{:else}<span></span>{/if}
    <button disabled={!!wait} onclick={() => press('0')}>0</button>
    <button class="fn" aria-label="Xóa một số" onclick={() => (pin = pin.slice(0, -1))}><Icon name="left" size={28} /></button>
  </div>
  {#if face}<button class="link" onclick={tryFace}>Chạm vào màn hình để mở bằng Face ID</button>{/if}
  <button class="link muted" onclick={() => (help = !help)}>Quên mã PIN?</button>
  {#if help}
    <p class="help muted">Không thể khôi phục mã PIN. Cách duy nhất: xóa Spendly khỏi màn hình chính, cài lại từ Safari, rồi vào Cài đặt → Sao lưu → Nhập từ file sao lưu gần nhất.</p>
  {/if}
</div>

<style>
  .lock {
    position: fixed; inset: 0; z-index: 100; background: var(--bg); display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 12px; padding: calc(env(safe-area-inset-top) + 16px) 24px calc(env(safe-area-inset-bottom) + 16px); color: var(--text);
  }
  .tapzone { position: absolute; inset: 0; border: 0; background: transparent; z-index: 0; }
  .lock > :not(.tapzone) { position: relative; z-index: 1; }
  .lock > :global(svg), h1, p, .dots, .pad { pointer-events: none; }
  .pad button { pointer-events: auto; }
  h1 { font-size: 24px; }
  p { margin: 0; }
  .dots { display: flex; gap: 14px; margin: 8px 0 16px; }
  .dots span { width: 14px; height: 14px; border-radius: 50%; border: 2px solid var(--muted); }
  .dots span.on { background: var(--text); border-color: var(--text); }
  .shake { animation: shake 0.4s; }
  @keyframes shake { 20%, 60% { transform: translateX(-10px); } 40%, 80% { transform: translateX(10px); } }
  .pad { display: grid; grid-template-columns: repeat(3, 76px); gap: 16px; }
  .pad button { width: 76px; height: 76px; border-radius: 50%; border: 0; background: var(--surface-2); font-size: 28px; font-weight: 500; display: grid; place-items: center; }
  .pad button:active { opacity: 0.6; }
  .pad button:disabled { opacity: 0.35; }
  .pad .fn { background: transparent; }
  .link { border: 0; background: none; min-height: 44px; color: var(--primary); font-weight: 600; }
  .link.muted { color: var(--muted); font-weight: 500; }
  .help { max-width: 320px; text-align: center; font-size: 14px; }
</style>
