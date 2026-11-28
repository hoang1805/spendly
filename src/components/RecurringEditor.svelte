<script>
  import { untrack } from 'svelte'
  import Sheet from './Sheet.svelte'
  import AllocationFields from './AllocationFields.svelte'
  import { data, refreshRecurring } from '../lib/state.svelte.js'
  import { save, deleteRecurring } from '../lib/db.js'
  import { newRuleDefaults } from '../lib/recurring.js'
  import { groupDigits, reformatAmountInput } from '../lib/money.js'
  import { allocationGap } from '../lib/ledger.js'
  import { today } from '../lib/dates.js'

  let { rule, onclose } = $props()
  const FREQ = [['daily', 'Hằng ngày'], ['weekly', 'Hằng tuần'], ['monthly', 'Hằng tháng'], ['yearly', 'Hằng năm']]
  const WD = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật']

  let f = $state({
    kind: 'expense', amount: 0, categoryId: null, note: '', fundId: null, allocations: [],
    freq: 'monthly', weekday: 1, day: Number(today().slice(8)), month: Number(today().slice(5, 7)),
    startDate: today(), endDate: '', active: true, id: crypto.randomUUID(), ...untrack(() => (rule ? $state.snapshot(rule) : {})),
  })
  f.endDate ??= ''

  const funds = $derived(data.funds.filter((x) => !x.hidden))
  const cats = $derived(data.categories.filter((c) => c.kind === f.kind && !c.hidden))
  const splitMode = $derived(f.kind === 'income' && funds.length > 1)
  $effect(() => {
    if (!cats.some((c) => c.id === f.categoryId)) f.categoryId = cats[0]?.id ?? null
    if (!f.fundId) f.fundId = funds[0]?.id ?? null
  })

  const error = $derived(
    !(f.amount > 0) ? 'Nhập số tiền'
    : !f.categoryId ? 'Chọn danh mục'
    : !funds.length ? 'Chưa có quỹ nào đang hiện. Thêm hoặc hiện lại quỹ ở tab Quỹ'
    : (f.freq === 'monthly' || f.freq === 'yearly') && !(Number.isInteger(Number(f.day)) && f.day >= 1 && f.day <= 31) ? 'Ngày phải từ 1 đến 31'
    : f.endDate && f.endDate < f.startDate ? 'Ngày kết thúc phải sau ngày bắt đầu'
    : splitMode && allocationGap(f.amount, f.allocations) !== 0 ? 'Tổng chia quỹ phải bằng số tiền'
    : '',
  )

  async function submit(e) {
    e.preventDefault()
    if (error) return
    const v = $state.snapshot(f)
    const row = {
      ...(rule ? $state.snapshot(rule) : newRuleDefaults(v.startDate)), id: v.id, kind: v.kind, amount: v.amount, categoryId: v.categoryId, note: v.note.trim(),
      freq: v.freq, weekday: Number(v.weekday), day: Number(v.day), month: Number(v.month), startDate: v.startDate, endDate: v.endDate || null, active: v.active,
      ...(v.kind === 'income'
        ? { allocations: splitMode ? v.allocations.filter((a) => a.amount > 0) : [{ fundId: funds[0].id, amount: v.amount }], fundId: null }
        : { fundId: v.fundId, allocations: null }),
    }
    await save('recurring', row)
    await refreshRecurring()
    onclose()
  }
  async function del() {
    if (!confirm('Xóa khoản định kỳ này? Các khoản đang chờ xác nhận của nó cũng bị xóa. Giao dịch đã ghi vẫn giữ nguyên.')) return
    await deleteRecurring(rule.id)
    await refreshRecurring()
    onclose()
  }
</script>

<Sheet open={true} title={rule ? 'Sửa khoản định kỳ' : 'Thêm khoản định kỳ'} {onclose}>
  <form onsubmit={submit} class="form">
    <div class="seg" role="radiogroup" aria-label="Loại">
      {#each [['expense', 'Chi'], ['income', 'Thu']] as [k, l]}
        <button type="button" role="radio" aria-checked={f.kind === k} class:on={f.kind === k} onclick={() => (f.kind = k)}>{l}</button>
      {/each}
    </div>
    <label class="field"><span>Số tiền (₫)</span>
      <input class="input num" inputmode="numeric" placeholder="0" value={groupDigits(f.amount)}
        oninput={(e) => (f.amount = reformatAmountInput(e.target))} /></label>
    <label class="field"><span>Danh mục</span>
      <select class="input" bind:value={f.categoryId}>{#each cats as c (c.id)}<option value={c.id}>{c.icon} {c.name}</option>{/each}</select></label>
    {#if f.kind === 'expense'}
      <label class="field"><span>Lấy tiền từ quỹ</span>
        <select class="input" bind:value={f.fundId}>{#each funds as x (x.id)}<option value={x.id}>{x.icon} {x.name}</option>{/each}</select></label>
    {:else if splitMode}
      <AllocationFields amount={f.amount} {funds} bind:allocations={f.allocations} />
    {/if}
    <label class="field"><span>Ghi chú</span><input class="input" bind:value={f.note} placeholder="VD: Lương công ty" /></label>

    <label class="field"><span>Lặp lại</span>
      <select class="input" bind:value={f.freq}>{#each FREQ as [k, l]}<option value={k}>{l}</option>{/each}</select></label>
    {#if f.freq === 'weekly'}
      <label class="field"><span>Vào</span>
        <select class="input" bind:value={f.weekday}>{#each WD as w, i}<option value={i + 1}>{w}</option>{/each}</select></label>
    {:else if f.freq === 'monthly' || f.freq === 'yearly'}
      <div class="two">
        <label class="field"><span>Ngày</span><input class="input" type="number" inputmode="numeric" min="1" max="31" bind:value={f.day} /></label>
        {#if f.freq === 'yearly'}
          <label class="field"><span>Tháng</span>
            <select class="input" bind:value={f.month}>{#each Array(12) as _, i}<option value={i + 1}>Tháng {i + 1}</option>{/each}</select></label>
        {/if}
      </div>
      {#if f.day > 28}<p class="muted hint">Tháng không có ngày {f.day} sẽ tính vào ngày cuối tháng.</p>{/if}
    {/if}
    <div class="two">
      <label class="field"><span>Bắt đầu</span><input class="input" type="date" bind:value={f.startDate} required /></label>
      <label class="field"><span>Kết thúc (không bắt buộc)</span><input class="input" type="date" bind:value={f.endDate} /></label>
    </div>
    <label class="toggle"><input type="checkbox" bind:checked={f.active} /> Đang bật</label>

    {#if error && f.amount > 0}<p class="err" role="alert">{error}</p>{/if}
    <button class="btn primary" type="submit" disabled={!!error}>Lưu</button>
    {#if rule}<button class="btn danger" type="button" onclick={del}>Xóa khoản định kỳ</button>{/if}
  </form>
</Sheet>

<style>
  .form { display: grid; gap: 16px; }
  .two { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .toggle { display: flex; align-items: center; gap: 10px; min-height: 44px; font-weight: 600; }
  .toggle input { width: 22px; height: 22px; }
  .hint { margin: -8px 0 0; font-size: 13px; }
  .err { margin: 0; color: var(--expense); font-weight: 600; font-size: 14px; }
</style>
