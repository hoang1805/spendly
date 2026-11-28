<script>
  import Sheet from './Sheet.svelte'
  import AllocationFields from './AllocationFields.svelte'
  import { data, ui, reload, categoryById } from '../lib/state.svelte.js'
  import { confirmPending, skipPending } from '../lib/db.js'
  import { allocationGap } from '../lib/ledger.js'
  import { parseAmount, formatVND } from '../lib/money.js'
  import { formatDayTitle } from '../lib/dates.js'

  const rule = (p) => data.recurring.find((r) => r.id === p.recurringId) ?? {}
  const items = $derived([...data.pending].sort((a, b) => a.dueDate.localeCompare(b.dueDate)))
  let edits = $state({}) // pendingId -> { amount, allocations? }
  $effect(() => {
    for (const p of items) if (!edits[p.id]) edits[p.id] = { amount: p.amount, allocations: p.allocations ? $state.snapshot(p.allocations) : null }
  })
  const ed = (p) => edits[p.id]

  function fields(p) {
    const e = ed(p)
    if (!e) return { amount: 0 }
    if (!e.allocations) return { amount: e.amount }
    // A single-fund income follows the edited amount; a split must add up exactly.
    const allocations = e.allocations.length === 1 ? [{ fundId: e.allocations[0].fundId, amount: e.amount }] : e.allocations
    return { amount: e.amount, allocations }
  }
  const invalid = (p) => { const x = fields(p); return !(x.amount > 0) || (x.allocations && allocationGap(x.amount, x.allocations) !== 0) }

  async function confirm1(p) {
    if (invalid(p)) return
    await confirmPending(p.id, $state.snapshot(fields(p)))
    await reload()
  }
  async function skip1(p) {
    await skipPending(p.id)
    await reload()
  }
  async function confirmAll() {
    const bad = items.filter(invalid).length
    if (!confirm(`Xác nhận ${items.length - bad} khoản?` + (bad ? ` (${bad} khoản chia quỹ chưa khớp sẽ được giữ lại)` : ''))) return
    for (const p of items) if (!invalid(p)) await confirmPending(p.id, $state.snapshot(fields(p)))
    await reload()
  }
  async function skipAll() {
    if (!confirm(`Bỏ qua tất cả ${items.length} khoản? Chúng sẽ không được ghi lại.`)) return
    for (const p of items) await skipPending(p.id)
    await reload()
  }
  $effect(() => { if (ui.pendingOpen && !items.length) ui.pendingOpen = false })
</script>

<Sheet open={ui.pendingOpen && items.length > 0} title="Chờ xác nhận ({items.length})" onclose={() => (ui.pendingOpen = false)}>
  <p class="muted intro">Sửa số tiền nếu khác (VD: lương tháng này thay đổi), rồi bấm Xác nhận để ghi vào đúng ngày.</p>
  {#each items.filter((p) => edits[p.id]) as p (p.id)}
    {@const r = rule(p)}
    {@const c = categoryById(r.categoryId)}
    {@const e = ed(p)}
    <div class="item card">
      <div class="head">
        <span class="chip-icon" style:background={(c?.color ?? '#64748b') + '22'}>{c?.icon ?? '•'}</span>
        <span class="t"><b>{c?.name ?? 'Định kỳ'}{r.note ? ` · ${r.note}` : ''}</b><small class="muted">{formatDayTitle(p.dueDate)}</small></span>
        <span class="kind" class:income={r.kind === 'income'} class:expense={r.kind === 'expense'}>{r.kind === 'income' ? 'Thu' : 'Chi'}</span>
      </div>
      <input class="input num amt" inputmode="numeric" aria-label="Số tiền" value={e.amount ? e.amount.toLocaleString('vi-VN') : ''}
        oninput={(ev) => { e.amount = parseAmount(ev.target.value); ev.target.value = e.amount ? e.amount.toLocaleString('vi-VN') : '' }} />
      {#if e.allocations?.length > 1}
        <AllocationFields amount={e.amount} funds={data.funds.filter((f) => !f.hidden || e.allocations.some((a) => a.fundId === f.id))} bind:allocations={e.allocations} />
      {/if}
      <div class="btns">
        <button class="btn" onclick={() => skip1(p)}>Bỏ qua</button>
        <button class="btn primary" onclick={() => confirm1(p)} disabled={invalid(p)}>Xác nhận</button>
      </div>
    </div>
  {/each}
  {#if items.length > 1}
    <div class="btns all">
      <button class="btn" onclick={skipAll}>Bỏ qua tất cả</button>
      <button class="btn primary" onclick={confirmAll}>Xác nhận tất cả</button>
    </div>
  {/if}
</Sheet>

<style>
  .intro { margin: 0; font-size: 14px; }
  .item { display: grid; gap: 12px; background: var(--bg); box-shadow: none; }
  .head { display: flex; align-items: center; gap: 10px; }
  .t { flex: 1; display: grid; min-width: 0; }
  .t b { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .kind { font-weight: 700; font-size: 13px; }
  .amt { font-size: 20px; font-weight: 700; background: var(--surface); }
  .btns { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .all { position: sticky; bottom: 0; padding-top: 8px; background: var(--surface); }
</style>
