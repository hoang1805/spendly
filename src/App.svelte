<script>
  import { onMount } from 'svelte'
  import { useRegisterSW } from 'virtual:pwa-register/svelte'
  import { data, ui, init, reload, refreshRecurring, refreshToday } from './lib/state.svelte.js'
  import { addDays } from './lib/dates.js'
  import { shouldRelock } from './lib/lock.js'
  import { autoBackupIfDue } from './lib/backup.js'
  import Icon from './components/Icon.svelte'
  import TxForm from './components/TxForm.svelte'
  import PendingSheet from './components/PendingSheet.svelte'
  import LockScreen from './components/LockScreen.svelte'
  import Calendar from './screens/Calendar.svelte'
  import Stats from './screens/Stats.svelte'
  import Funds from './screens/Funds.svelte'
  import Settings from './screens/Settings.svelte'

  const TABS = [['calendar', 'Lịch', 'calendar', Calendar], ['stats', 'Thống kê', 'chart', Stats], ['funds', 'Quỹ', 'wallet', Funds], ['settings', 'Cài đặt', 'settings', Settings]]
  let swReg
  // iOS rarely relaunches home-screen apps, so also check for a new version on every resume.
  const { needRefresh, updateServiceWorker } = useRegisterSW({ onRegisteredSW: (_url, r) => (swReg = r) })
  let ready = $state(false)
  // After the first unlock the app stays mounted under the lock screen, so work in progress survives a relock.
  let everUnlocked = $state(false)
  let hiddenAt = null
  const backup = () => autoBackupIfDue().then(reload).catch(() => {})
  let remindHidden = $state(false)
  const needBackup = $derived(data.transactions.length > 0 && (!data.settings.lastBackupAt || data.settings.lastBackupAt < addDays(ui.today, -30)))

  $effect(() => {
    document.documentElement.dataset.theme = data.settings.theme ?? 'system'
  })

  onMount(() => {
    init()
      .catch((e) => alert('Có lỗi khi tải dữ liệu: ' + e.message + '. Bạn có thể nhập lại file sao lưu trong Cài đặt.'))
      .finally(() => {
        ui.locked = !!data.settings.pinHash
        everUnlocked = !ui.locked
        ready = true
        backup()
      })
    const onVis = () => {
      if (document.visibilityState === 'hidden') {
        // Hide synchronously so the iOS app-switcher snapshot is taken of a blank screen.
        hiddenAt = Date.now()
        if (data.settings.pinHash) document.documentElement.dataset.cover = ''
      } else {
        delete document.documentElement.dataset.cover
        if (data.settings.pinHash && shouldRelock(hiddenAt, Date.now(), data.settings.lockAfter ?? 60)) ui.locked = true
        hiddenAt = null
        backup()
        refreshToday()
        refreshRecurring()
        swReg?.update().catch(() => {})
      }
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  })

  const Screen = $derived(TABS.find((t) => t[0] === ui.tab)[3])
</script>

{#if ready && ui.locked}
  <LockScreen onunlock={() => ((ui.locked = false), (everUnlocked = true))} />
{/if}
{#if ready && everUnlocked}
<div class="shell" inert={ui.locked} style:visibility={ui.locked ? 'hidden' : null}>
  {#if data.pending.length}
    <button class="banner" onclick={() => (ui.pendingOpen = true)}>
      <Icon name="bell" size={18} /> {data.pending.length} khoản định kỳ chờ xác nhận
    </button>
  {/if}

  {#if needBackup && !remindHidden}
    <div class="remind" role="status">
      <button class="go" onclick={() => { ui.tab = 'settings'; remindHidden = true }}>
        {data.settings.lastBackupAt ? 'Đã hơn 30 ngày chưa sao lưu.' : 'Bạn chưa sao lưu dữ liệu lần nào.'} <u>Sao lưu ngay</u>
      </button>
      <button class="icon-btn" aria-label="Ẩn nhắc nhở" onclick={() => (remindHidden = true)}><Icon name="x" size={18} /></button>
    </div>
  {/if}

  <main><Screen /></main>

  <button class="fab" aria-label="Thêm giao dịch" onclick={() => (ui.form = { kind: 'expense' })}><Icon name="plus" size={28} /></button>

  <nav class="tabs">
    {#each TABS as [key, label, icon]}
      <button class:on={ui.tab === key} aria-current={ui.tab === key ? 'page' : undefined} onclick={() => (ui.tab = key)}>
        <Icon name={icon} /><span>{label}</span>
      </button>
    {/each}
  </nav>

  <TxForm />
  <PendingSheet />

  {#if $needRefresh}
    <button class="toast" onclick={() => updateServiceWorker(true)}>Có bản mới, bấm để cập nhật</button>
  {/if}
</div>
{/if}

<style>
  main { max-width: 640px; margin: 0 auto; }
  .tabs {
    position: fixed; left: 0; right: 0; bottom: 0; z-index: 30; display: grid; grid-template-columns: repeat(4, 1fr);
    padding: 6px 8px calc(env(safe-area-inset-bottom) + 4px); background: var(--glass);
    backdrop-filter: saturate(180%) blur(20px); -webkit-backdrop-filter: saturate(180%) blur(20px); border-top: 1px solid var(--border);
  }
  .tabs button { min-height: 50px; border: 0; background: none; display: grid; justify-items: center; gap: 2px; color: var(--muted); font-size: 11px; font-weight: 600; }
  .tabs button.on { color: var(--primary); }
  .fab {
    position: fixed; right: 20px; bottom: calc(env(safe-area-inset-bottom) + 76px); z-index: 31; width: 56px; height: 56px; border-radius: 50%;
    border: 0; background: var(--primary); color: var(--on-primary); display: grid; place-items: center;
    box-shadow: 0 6px 20px rgba(30, 64, 175, 0.35); transition: transform 0.1s;
  }
  .fab:active { transform: scale(0.94); }
  .banner {
    position: sticky; top: 0; z-index: 20; width: 100%; min-height: 44px; border: 0; display: flex; align-items: center; justify-content: center; gap: 8px;
    padding: calc(env(safe-area-inset-top) + 8px) 16px 8px; background: var(--primary); color: var(--on-primary); font-weight: 600; font-size: 14px;
  }
  .remind {
    max-width: 640px; margin: calc(env(safe-area-inset-top) + 8px) auto -8px; padding: 0 16px; display: flex; align-items: center; gap: 4px;
  }
  .remind .go { flex: 1; min-height: 44px; border: 0; border-radius: 12px; background: #fef3c7; color: #78350f; font-size: 14px; text-align: left; padding: 8px 12px; }
  .toast {
    position: fixed; left: 16px; right: 16px; bottom: calc(env(safe-area-inset-bottom) + 144px); z-index: 50; min-height: 48px; border: 0;
    border-radius: 14px; background: var(--text); color: var(--bg); font-weight: 600; max-width: 480px; margin: 0 auto;
  }
</style>
