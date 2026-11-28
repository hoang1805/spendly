<script>
  import Icon from './Icon.svelte'
  import { formatVND } from '../lib/money.js'
  import { categoryById, fundById } from '../lib/state.svelte.js'
  let { tx, onclick } = $props()

  const cat = $derived(categoryById(tx.categoryId))
  const fundNames = $derived(
    tx.kind === 'transfer'
      ? `${fundById(tx.fromFundId)?.name ?? '?'} → ${fundById(tx.toFundId)?.name ?? '?'}`
      : tx.kind === 'expense'
        ? fundById(tx.fundId)?.name
        : (tx.allocations ?? []).map((a) => fundById(a.fundId)?.name).join(', '),
  )
  const sign = $derived(tx.kind === 'income' ? '+' : tx.kind === 'expense' ? '-' : '')
</script>

<button class="row item" {onclick}>
  <span class="chip-icon" style:background={(cat?.color ?? '#64748b') + '22'}>
    {#if tx.kind === 'transfer'}<Icon name="swap" size={20} />{:else}{cat?.icon ?? '•'}{/if}
  </span>
  <span class="main">
    <span class="title">{tx.kind === 'transfer' ? 'Chuyển quỹ' : (cat?.name ?? 'Không rõ')}
      {#if tx.recurringId}<span class="rep" aria-label="Định kỳ"><Icon name="repeat" size={14} /></span>{/if}</span>
    {#if tx.note}<span class="note">{tx.note}</span>{/if}
    <span class="fund">{fundNames}</span>
  </span>
  <span class="amt num" class:income={tx.kind === 'income'} class:expense={tx.kind === 'expense'}>{sign}{formatVND(tx.amount)}</span>
</button>

<style>
  .item { width: 100%; border: 0; border-bottom: 1px solid var(--border); background: none; text-align: left; }
  .main { flex: 1; min-width: 0; display: grid; }
  .title { font-weight: 600; display: flex; align-items: center; gap: 6px; }
  .rep { color: var(--muted); display: inline-flex; }
  .note { font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .fund { font-size: 12px; color: var(--muted); }
  .amt { font-weight: 600; white-space: nowrap; }
</style>
