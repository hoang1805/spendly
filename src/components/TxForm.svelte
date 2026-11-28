<script>
  import Sheet from './Sheet.svelte'
  import AllocationFields from './AllocationFields.svelte'
  import { data, ui, reload } from '../lib/state.svelte.js'
  import { save, remove } from '../lib/db.js'
  import { groupDigits, reformatAmountInput } from '../lib/money.js'
  import { allocationGap } from '../lib/ledger.js'

  const KINDS = [['expense', 'Chi'], ['income', 'Thu'], ['transfer', 'Chuyển quỹ']]
  let f = $state(null)

  $effect(() => {
    const form = ui.form
    if (!form) return (f = null)
    const tx = form.tx ?? {}
    f = {
      id: tx.id ?? crypto.randomUUID(),
      kind: tx.kind ?? form.kind ?? 'expense',
      amount: tx.amount ?? 0,
      date: tx.date ?? form.date ?? ui.selectedDate,
      categoryId: tx.categoryId ?? null,
      note: tx.note ?? '',
      fundId: tx.fundId ?? null,
      fromFundId: tx.fromFundId ?? null,
      toFundId: tx.toFundId ?? null,
      allocations: tx.allocations ?? [],
    }
  })

  // Hidden funds/categories stay selectable only if this transaction already uses them.
  const funds = $derived(data.funds.filter((x) => !x.hidden || (f && [f.fundId, f.fromFundId, f.toFundId, ...f.allocations.map((a) => a.fundId)].includes(x.id))))
  const cats = $derived(f ? data.categories.filter((c) => c.kind === f.kind && (!c.hidden || c.id === f.categoryId)) : [])
  const splitMode = $derived(f?.kind === 'income' && (funds.length > 1 || f.allocations.length > 1))

  $effect(() => {
    if (!f) return
    if (f.kind !== 'transfer' && !cats.some((c) => c.id === f.categoryId)) f.categoryId = cats[0]?.id ?? null
    if (!funds.some((x) => x.id === f.fundId)) f.fundId = funds[0]?.id ?? null
    if (!f.fromFundId) f.fromFundId = funds[0]?.id ?? null
    if (!f.toFundId) f.toFundId = funds[1]?.id ?? null
  })

  const error = $derived.by(() => {
    if (!f) return ''
    if (!(f.amount > 0)) return 'Nhập số tiền'
    if (!f.date) return 'Chọn ngày'
    if (f.kind === 'transfer') return f.fromFundId && f.toFundId && f.fromFundId !== f.toFundId ? '' : 'Chọn hai quỹ khác nhau'
    if (!f.categoryId) return 'Chọn danh mục'
    if (!funds.length) return 'Chưa có quỹ nào đang hiện. Thêm hoặc hiện lại quỹ ở tab Quỹ'
    if (f.kind === 'expense' && !f.fundId) return 'Chọn quỹ'
    if (splitMode && allocationGap(f.amount, f.allocations) !== 0) return 'Tổng chia quỹ phải bằng số tiền'
    return ''
  })

  async function submit(e) {
    e.preventDefault()
    if (error) return
    const old = ui.form.tx ?? {}
    const base = { id: f.id, createdAt: old.createdAt, recurringId: old.recurringId ?? null, kind: f.kind, amount: f.amount, date: f.date, note: f.note.trim() }
    const row =
      f.kind === 'transfer' ? { ...base, categoryId: null, fromFundId: f.fromFundId, toFundId: f.toFundId }
      : f.kind === 'expense' ? { ...base, categoryId: f.categoryId, fundId: f.fundId }
      : { ...base, categoryId: f.categoryId, allocations: splitMode ? f.allocations.filter((a) => a.amount > 0) : [{ fundId: funds[0].id, amount: f.amount }] }
    await save('transactions', $state.snapshot(row))
    await reload()
    ui.form = null
  }

  async function del() {
    if (!confirm('Xóa giao dịch này?')) return
    await remove('transactions', ui.form.tx.id)
    await reload()
    ui.form = null
  }
</script>

<Sheet open={!!f} title={ui.form?.tx ? 'Sửa giao dịch' : 'Thêm giao dịch'} onclose={() => (ui.form = null)}>
  {#if f}
    <form onsubmit={submit} class="form">
      <div class="seg" role="radiogroup" aria-label="Loại">
        {#each KINDS as [k, label]}
          <button type="button" role="radio" aria-checked={f.kind === k} class:on={f.kind === k} onclick={() => (f.kind = k)}>{label}</button>
        {/each}
      </div>

      <label class="field">
        <span>Số tiền (₫)</span>
        <input class="input amount num" class:income={f.kind === 'income'} class:expense={f.kind === 'expense'} inputmode="numeric" placeholder="0" autocomplete="off"
          value={groupDigits(f.amount)}
          oninput={(e) => (f.amount = reformatAmountInput(e.target))} />
      </label>

      <label class="field"><span>Ngày</span><input class="input" type="date" bind:value={f.date} required /></label>

      {#if f.kind !== 'transfer'}
        <div class="field">
          <span>Danh mục</span>
          <div class="cats">
            {#each cats as c (c.id)}
              <button type="button" class="cat" class:on={f.categoryId === c.id} style:--c={c.color} aria-pressed={f.categoryId === c.id} onclick={() => (f.categoryId = c.id)}>
                <span class="chip-icon" style:background={c.color + '22'}>{c.icon}</span><span class="cname">{c.name}</span>
              </button>
            {/each}
          </div>
        </div>
      {/if}

      {#if f.kind === 'expense'}
        <label class="field"><span>Lấy tiền từ quỹ</span>
          <select class="input" bind:value={f.fundId}>{#each funds as x (x.id)}<option value={x.id}>{x.icon} {x.name}</option>{/each}</select>
        </label>
      {:else if f.kind === 'transfer'}
        {#if funds.length < 2}
          <p class="muted">Cần ít nhất hai quỹ để chuyển. Thêm quỹ ở tab Quỹ.</p>
        {:else}
          <label class="field"><span>Từ quỹ</span>
            <select class="input" bind:value={f.fromFundId}>{#each funds as x (x.id)}<option value={x.id}>{x.icon} {x.name}</option>{/each}</select>
          </label>
          <label class="field"><span>Sang quỹ</span>
            <select class="input" bind:value={f.toFundId}>{#each funds as x (x.id)}<option value={x.id}>{x.icon} {x.name}</option>{/each}</select>
          </label>
        {/if}
      {:else if splitMode}
        <AllocationFields amount={f.amount} {funds} bind:allocations={f.allocations} />
      {/if}

      <label class="field"><span>Ghi chú</span><textarea class="input" rows="2" bind:value={f.note} placeholder="Chi tiết (không bắt buộc)"></textarea></label>

      {#if error && f.amount > 0}<p class="err" role="alert">{error}</p>{/if}
      <button class="btn primary" type="submit" disabled={!!error}>Lưu</button>
      {#if ui.form?.tx}<button class="btn danger" type="button" onclick={del}>Xóa giao dịch</button>{/if}
    </form>
  {/if}
</Sheet>

<style>
  .form { display: grid; gap: 16px; }
  .amount { font-size: 28px; font-weight: 700; min-height: 56px; }
  .cats { display: grid; grid-template-columns: repeat(auto-fill, minmax(76px, 1fr)); gap: 8px; }
  .cat { border: 2px solid transparent; background: var(--bg); border-radius: 14px; padding: 8px 4px; display: grid; justify-items: center; gap: 4px; min-height: 76px; }
  .cat.on { border-color: var(--c); }
  .cname { font-size: 12px; font-weight: 600; text-align: center; line-height: 1.2; }
  .err { margin: 0; color: var(--expense); font-size: 14px; font-weight: 600; }
  textarea { resize: none; }
</style>
