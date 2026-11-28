<script>
  import { formatVND, parseAmount } from '../lib/money.js'
  import { splitByPercent, allocationGap } from '../lib/ledger.js'
  let { amount, funds, allocations = $bindable() } = $props()

  const valueOf = (id) => allocations.find((a) => a.fundId === id)?.amount ?? 0
  function set(id, v) {
    const rest = allocations.filter((a) => a.fundId !== id)
    allocations = v > 0 ? [...rest, { fundId: id, amount: v }] : rest
  }
  const gap = $derived(allocationGap(amount, allocations))
</script>

<div class="field">
  <div class="head">
    <span>Chia vào quỹ</span>
    <button type="button" class="btn small" onclick={() => (allocations = splitByPercent(amount, funds))}>Chia theo %</button>
  </div>
  {#each funds as f (f.id)}
    <label class="alloc">
      <span class="chip-icon" style:background={f.color + '22'}>{f.icon}</span>
      <span class="name">{f.name}{f.percent ? ` · ${f.percent}%` : ''}</span>
      <input class="input num" inputmode="numeric" placeholder="0" value={valueOf(f.id) ? valueOf(f.id).toLocaleString('vi-VN') : ''}
        oninput={(e) => { const v = parseAmount(e.target.value); set(f.id, v); e.target.value = v ? v.toLocaleString('vi-VN') : '' }} />
    </label>
  {/each}
  <p class="gap num" class:ok={gap === 0} role="status">
    {#if gap > 0}Còn thiếu {formatVND(gap)}{:else if gap < 0}Dư {formatVND(-gap)}{:else}Đã chia đủ{/if}
  </p>
</div>

<style>
  .head { display: flex; justify-content: space-between; align-items: center; }
  .head > span { font-size: 13px; font-weight: 600; color: var(--muted); }
  .small { min-height: 36px; font-size: 14px; }
  .alloc { display: grid; grid-template-columns: 40px 1fr 130px; gap: 10px; align-items: center; }
  .name { font-weight: 500; }
  .alloc .input { text-align: right; }
  .gap { margin: 0; font-size: 14px; font-weight: 600; color: var(--expense); }
  .gap.ok { color: var(--income); }
</style>
