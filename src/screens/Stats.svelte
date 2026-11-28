<script>
  import Icon from '../components/Icon.svelte'
  import DonutChart from '../components/DonutChart.svelte'
  import BarChart from '../components/BarChart.svelte'
  import Sheet from '../components/Sheet.svelte'
  import TxItem from '../components/TxItem.svelte'
  import { formatDayTitle } from '../lib/dates.js'
  import { data, ui, categoryById, fundById } from '../lib/state.svelte.js'
  import { monthStats, yearStats } from '../lib/ledger.js'
  import { formatVND, shortVND } from '../lib/money.js'

  let mode = $state('month')
  let [y, m] = ui.month.split('-').map(Number)
  let period = $state({ y, m })

  const key = $derived(`${period.y}-${String(period.m).padStart(2, '0')}`)
  const s = $derived(mode === 'month' ? monthStats(data.transactions, key) : yearStats(data.transactions, period.y))

  // Max 8 slices: top 7 categories + the rest folded into "Khác".
  const segments = $derived.by(() => {
    const rows = s.byCategory.map((r) => {
      const c = categoryById(r.categoryId)
      return { label: c?.name ?? 'Không rõ', icon: c?.icon ?? '•', color: c?.color ?? '#64748b', value: r.amount, ids: [r.categoryId] }
    })
    if (rows.length <= 8) return rows
    const rest = rows.slice(7)
    return [...rows.slice(0, 7), { label: 'Các mục khác', icon: '⋯', color: '#94a3b8', value: rest.reduce((a, r) => a + r.value, 0), ids: rest.flatMap((r) => r.ids) }]
  })
  const funds = $derived(Object.entries(s.byFund ?? {}).map(([id, v]) => ({ id, f: fundById(id), ...v })))

  // Drill-down: tap a total, category, fund or month to list its transactions; the list stays live while editing.
  let drill = $state(null) // { title, prefix, match(tx) }
  const prefix = $derived(mode === 'month' ? key : `${period.y}-`)
  const open = (title, match, p = prefix) => (drill = { title, prefix: p, match })
  const drillTxs = $derived(drill ? data.transactions.filter((t) => t.date.startsWith(drill.prefix) && drill.match(t)).sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt ?? 0) - (a.createdAt ?? 0)) : [])
  const usesFund = (t, id) => t.fundId === id || t.fromFundId === id || t.toFundId === id || (t.allocations ?? []).some((a) => a.fundId === id)
  const periodName = $derived(mode === 'month' ? `tháng ${period.m}/${period.y}` : `năm ${period.y}`)

  function shift(n) {
    if (mode === 'year') return (period = { y: period.y + n, m: period.m })
    const d = new Date(period.y, period.m - 1 + n, 1)
    period = { y: d.getFullYear(), m: d.getMonth() + 1 }
  }
</script>

<section class="screen">
  <h1 class="screen-title">Thống kê</h1>
  <div class="seg" role="radiogroup" aria-label="Kỳ thống kê">
    <button role="radio" aria-checked={mode === 'month'} class:on={mode === 'month'} onclick={() => (mode = 'month')}>Tháng</button>
    <button role="radio" aria-checked={mode === 'year'} class:on={mode === 'year'} onclick={() => (mode = 'year')}>Năm</button>
  </div>
  <header class="top">
    <button class="icon-btn" aria-label="Kỳ trước" onclick={() => shift(-1)}><Icon name="left" /></button>
    <h2>{mode === 'month' ? `Tháng ${period.m}/${period.y}` : `Năm ${period.y}`}</h2>
    <button class="icon-btn" aria-label="Kỳ sau" onclick={() => shift(1)}><Icon name="right" /></button>
  </header>

  <div class="totals card">
    <button onclick={() => open(`Khoản thu · ${periodName}`, (t) => t.kind === 'income')}><span class="muted">Tổng thu ›</span><b class="num income">{formatVND(s.income)}</b></button>
    <button onclick={() => open(`Khoản chi · ${periodName}`, (t) => t.kind === 'expense')}><span class="muted">Tổng chi ›</span><b class="num expense">{formatVND(s.expense)}</b></button>
    <button onclick={() => open(`Tất cả giao dịch · ${periodName}`, () => true)}><span class="muted">Chênh lệch ›</span><b class="num">{formatVND(s.net)}</b></button>
  </div>

  {#if !s.income && !s.expense}
    <p class="card muted empty">Chưa có dữ liệu</p>
  {:else}
    {#if mode === 'year'}
      <div class="card"><h3>Thu chi theo tháng</h3><BarChart months={s.months} onpick={(i) => open(`Tháng ${i + 1}/${period.y}`, () => true, `${period.y}-${String(i + 1).padStart(2, '0')}`)} /></div>
    {/if}

    {#if segments.length}
      <div class="card">
        <h3>Chi theo danh mục</h3>
        <DonutChart {segments} centerLabel="Tổng chi" centerValue={shortVND(s.expense)} />
        <div class="list">
          {#each segments as g}
            <button class="row legend tap" onclick={() => open(`${g.icon} ${g.label} · ${periodName}`, (t) => t.kind === 'expense' && g.ids.includes(t.categoryId))}>
              <i style:background={g.color}></i><span class="lname">{g.icon} {g.label}</span>
              <span class="muted num pct">{Math.round((g.value / s.expense) * 100)}%</span>
              <span class="num">{formatVND(g.value)}</span><Icon name="right" size={16} />
            </button>
          {/each}
        </div>
      </div>
    {/if}

    {#if mode === 'month' && funds.length}
      <div class="card">
        <h3>Theo quỹ</h3>
        <div class="list">
          {#each funds as x}
            <button class="row tap" onclick={() => open(`${x.f?.icon ?? ''} ${x.f?.name ?? 'Quỹ đã xóa'} · ${periodName}`, (t) => usesFund(t, x.id))}>
              <span class="chip-icon" style:background={(x.f?.color ?? '#64748b') + '22'}>{x.f?.icon ?? '•'}</span>
              <span class="lname">{x.f?.name ?? 'Quỹ đã xóa'}</span>
              <span class="io num"><span class="income">+{formatVND(x.in)}</span><span class="expense">-{formatVND(x.out)}</span></span><Icon name="right" size={16} />
            </button>
          {/each}
        </div>
      </div>
    {/if}
  {/if}
</section>

<Sheet open={!!drill} title={drill?.title ?? ''} onclose={() => (drill = null)}>
  {#if drillTxs.length}
    {#each drillTxs as tx, i (tx.id)}
      {#if i === 0 || drillTxs[i - 1].date !== tx.date}<h4 class="dh">{formatDayTitle(tx.date)}</h4>{/if}
      <TxItem {tx} onclick={() => (ui.form = { tx })} />
    {/each}
  {:else}
    <p class="muted">Không có giao dịch.</p>
  {/if}
</Sheet>

<style>
  .top { display: flex; align-items: center; justify-content: space-between; }
  .top h2 { font-size: 18px; }
  h3 { font-size: 15px; margin-bottom: 8px; }
  .totals { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; padding: 12px; }
  .totals b { font-size: 14px; }
  .empty { text-align: center; padding: 32px 16px; }
  .legend { min-height: 44px; }
  .tap { width: 100%; border: 0; border-bottom: 1px solid var(--border); background: none; text-align: left; color: var(--text); }
  .tap :global(svg) { color: var(--muted); flex: none; }
  .dh { font-size: 13px; color: var(--muted); margin: 8px 0 -8px; }
  .totals button { border: 0; background: none; text-align: left; padding: 0; display: grid; font-size: 12px; color: var(--text); min-height: 44px; }
  .legend i { width: 10px; height: 10px; border-radius: 50%; flex: none; }
  .lname { flex: 1; min-width: 0; }
  .pct { font-size: 13px; }
  .io { display: grid; text-align: right; font-size: 14px; }
</style>
