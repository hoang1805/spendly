<script>
  import Icon from '../components/Icon.svelte'
  import EntityEditor from '../components/EntityEditor.svelte'
  import RecurringEditor from '../components/RecurringEditor.svelte'
  import BackupSection from '../components/BackupSection.svelte'
  import SecuritySection from '../components/SecuritySection.svelte'
  import { data, reload, categoryById, fundById } from '../lib/state.svelte.js'
  import { setSetting } from '../lib/db.js'
  import { formatVND } from '../lib/money.js'

  const THEMES = [['system', 'Hệ thống'], ['light', 'Sáng'], ['dark', 'Tối']]
  const FREQ = { daily: 'Hằng ngày', weekly: 'Hằng tuần', monthly: 'Hằng tháng', yearly: 'Hằng năm' }
  const WD = ['', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
  let editing = $state(null) // { kind, item }
  let editingRule = $state(null) // { rule }

  async function setTheme(t) {
    await setSetting('theme', t)
    await reload()
  }
  const when = (r) => r.freq === 'weekly' ? `${FREQ.weekly}, ${WD[r.weekday]}` : r.freq === 'monthly' ? `Ngày ${r.day} hằng tháng` : r.freq === 'yearly' ? `${r.day}/${r.month} hằng năm` : FREQ.daily
</script>

<section class="screen">
  <h1 class="screen-title">Cài đặt</h1>

  <div class="card">
    <h3>Giao diện</h3>
    <div class="seg" role="radiogroup" aria-label="Giao diện">
      {#each THEMES as [k, label]}
        <button class:on={(data.settings.theme ?? 'system') === k} role="radio" aria-checked={(data.settings.theme ?? 'system') === k} onclick={() => setTheme(k)}>{label}</button>
      {/each}
    </div>
  </div>

  {#each [['expense', 'Danh mục chi'], ['income', 'Danh mục thu']] as [kind, title]}
    <div class="card">
      <div class="h"><h3>{title}</h3><button class="icon-btn add" aria-label="Thêm {title.toLowerCase()}" onclick={() => (editing = { kind, item: null })}><Icon name="plus" /></button></div>
      <div class="list">
        {#each data.categories.filter((c) => c.kind === kind) as c (c.id)}
          <button class="row item" class:hid={c.hidden} onclick={() => (editing = { kind, item: c })}>
            <span class="chip-icon" style:background={c.color + '22'}>{c.icon}</span><span class="name">{c.name}</span>
            {#if c.hidden}<small class="muted">Đã ẩn</small>{/if}<Icon name="right" size={18} />
          </button>
        {/each}
      </div>
    </div>
  {/each}

  <div class="card">
    <div class="h"><h3>Khoản định kỳ</h3><button class="icon-btn add" aria-label="Thêm khoản định kỳ" onclick={() => (editingRule = { rule: null })}><Icon name="plus" /></button></div>
    {#if data.recurring.length}
      <div class="list">
        {#each data.recurring as r (r.id)}
          {@const c = categoryById(r.categoryId)}
          <button class="row item" class:hid={!r.active} onclick={() => (editingRule = { rule: r })}>
            <span class="chip-icon" style:background={(c?.color ?? '#64748b') + '22'}>{c?.icon ?? '•'}</span>
            <span class="name"><b>{c?.name ?? '?'}{r.note ? ` · ${r.note}` : ''}</b><small class="muted">{when(r)}{r.active ? '' : ' · Đã tắt'}{r.kind === 'expense' ? ` · ${fundById(r.fundId)?.name ?? ''}` : ''}</small></span>
            <span class="num" class:income={r.kind === 'income'} class:expense={r.kind === 'expense'}>{formatVND(r.amount)}</span>
          </button>
        {/each}
      </div>
    {:else}
      <p class="muted empty">Chưa có. Thêm lương, tiền nhà… để app tự nhắc mỗi kỳ.</p>
    {/if}
  </div>

  <SecuritySection />
  <BackupSection />
</section>

{#if editing}<EntityEditor kind={editing.kind} item={editing.item} onclose={() => (editing = null)} />{/if}
{#if editingRule}<RecurringEditor rule={editingRule.rule} onclose={() => (editingRule = null)} />{/if}

<style>
  h3 { font-size: 15px; margin-bottom: 12px; }
  .h { display: flex; justify-content: space-between; align-items: center; margin: -8px 0 0; }
  .h h3 { margin: 0; }
  .add { color: var(--primary); }
  .item { width: 100%; border: 0; border-bottom: 1px solid var(--border); background: none; text-align: left; color: var(--text); }
  .item.hid { opacity: 0.5; }
  .name { flex: 1; min-width: 0; display: grid; }
  .name small { font-size: 12px; }
  .empty { margin: 8px 0 0; font-size: 14px; }
</style>
