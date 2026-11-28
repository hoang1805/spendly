<script>
  import Icon from '../components/Icon.svelte'
  import EntityEditor from '../components/EntityEditor.svelte'
  import { data, ui } from '../lib/state.svelte.js'
  import { fundBalances } from '../lib/ledger.js'
  import { formatVND } from '../lib/money.js'

  const bal = $derived(fundBalances(data.transactions))
  // Total includes hidden funds: their money still exists.
  const total = $derived(data.funds.reduce((s, f) => s + (bal[f.id] ?? 0), 0))
  const visible = $derived(data.funds.filter((f) => !f.hidden))
  const hidden = $derived(data.funds.filter((f) => f.hidden))
  let editing = $state(null) // null | { item }
</script>

<section class="screen">
  <h1 class="screen-title">Quỹ</h1>
  <div class="card total">
    <span class="muted">Tổng số dư</span>
    <b class="num" class:expense={total < 0}>{formatVND(total)}</b>
  </div>

  <div class="actions">
    <button class="btn" onclick={() => (ui.form = { kind: 'transfer' })} disabled={visible.length < 2}><Icon name="swap" size={18} /> Chuyển quỹ</button>
    <button class="btn primary" onclick={() => (editing = { item: null })}><Icon name="plus" size={18} /> Thêm quỹ</button>
  </div>

  {#snippet fundRow(f)}
    <button class="row fund" onclick={() => (editing = { item: f })}>
      <span class="chip-icon" style:background={f.color + '22'}>{f.icon}</span>
      <span class="name">{f.name}{#if f.percent}<small class="muted">&nbsp;· {f.percent}%</small>{/if}</span>
      <b class="num" class:expense={(bal[f.id] ?? 0) < 0}>{formatVND(bal[f.id] ?? 0)}</b>
    </button>
  {/snippet}

  <div class="card list">{#each visible as f (f.id)}{@render fundRow(f)}{/each}</div>

  {#if hidden.length}
    <details class="card">
      <summary>Đã ẩn ({hidden.length})</summary>
      <div class="list">{#each hidden as f (f.id)}{@render fundRow(f)}{/each}</div>
    </details>
  {/if}
</section>

{#if editing}<EntityEditor kind="fund" item={editing.item} onclose={() => (editing = null)} />{/if}

<style>
  .total { display: grid; gap: 2px; }
  .total b { font-size: 30px; }
  .actions { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .actions .btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
  .fund { width: 100%; border: 0; border-bottom: 1px solid var(--border); background: none; text-align: left; }
  .name { flex: 1; font-weight: 600; }
  summary { min-height: 44px; display: flex; align-items: center; font-weight: 600; cursor: pointer; }
</style>
