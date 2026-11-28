<script>
  import Icon from '../components/Icon.svelte'
  import TxItem from '../components/TxItem.svelte'
  import { data, ui } from '../lib/state.svelte.js'
  import { monthGrid, formatDayTitle, monthOf } from '../lib/dates.js'
  import { dayTotals, monthStats } from '../lib/ledger.js'
  import { shortVND, formatVND } from '../lib/money.js'

  const [y, m] = $derived(ui.month.split('-').map(Number))
  const grid = $derived(monthGrid(y, m))
  const totals = $derived(dayTotals(data.transactions, ui.month))
  const month = $derived(monthStats(data.transactions, ui.month))
  const dayTxs = $derived(data.transactions.filter((t) => t.date === ui.selectedDate).sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)))
  const dayNet = $derived(dayTxs.reduce((s, t) => s + (t.kind === 'income' ? t.amount : t.kind === 'expense' ? -t.amount : 0), 0))
  const todayKey = $derived(ui.today)

  function shift(n) {
    const d = new Date(y, m - 1 + n, 1)
    ui.month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  }
  function goToday() {
    ui.month = monthOf(todayKey)
    ui.selectedDate = todayKey
  }
  function pick(k) {
    ui.selectedDate = k
    if (monthOf(k) !== ui.month) ui.month = monthOf(k)
  }

  let sx = 0, sy = 0
  const start = (e) => ([sx, sy] = [e.touches[0].clientX, e.touches[0].clientY])
  function end(e) {
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) shift(dx < 0 ? 1 : -1)
  }
</script>

<section class="screen">
  <header class="top">
    <button class="icon-btn" aria-label="Tháng trước" onclick={() => shift(-1)}><Icon name="left" /></button>
    <button class="title" onclick={goToday} aria-label="Về hôm nay">Tháng {m}/{y}</button>
    <button class="icon-btn" aria-label="Tháng sau" onclick={() => shift(1)}><Icon name="right" /></button>
  </header>

  <div class="summary card">
    <div><span class="muted">Thu</span><b class="num income">{formatVND(month.income)}</b></div>
    <div><span class="muted">Chi</span><b class="num expense">{formatVND(month.expense)}</b></div>
    <div><span class="muted">Còn lại</span><b class="num">{formatVND(month.net)}</b></div>
  </div>

  <div class="cal card" ontouchstart={start} ontouchend={end} role="grid" aria-label="Lịch tháng {m}/{y}">
    {#each ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as d}<span class="wd">{d}</span>{/each}
    {#each grid as k (k)}
      {@const t = totals[k]}
      <button class="day" class:other={monthOf(k) !== ui.month} class:today={k === todayKey} class:sel={k === ui.selectedDate} onclick={() => pick(k)}
        aria-label={formatDayTitle(k)} aria-selected={k === ui.selectedDate} role="gridcell">
        <span class="n">{Number(k.slice(8))}</span>
        {#if t?.income}<span class="v income">+{shortVND(t.income)}</span>{/if}
        {#if t?.expense}<span class="v expense">-{shortVND(t.expense)}</span>{/if}
      </button>
    {/each}
  </div>

  <div class="card">
    <div class="dayhead">
      <h2>{formatDayTitle(ui.selectedDate)}</h2>
      {#if dayTxs.length}<span class="num" class:income={dayNet > 0} class:expense={dayNet < 0}>{dayNet > 0 ? '+' : ''}{formatVND(dayNet)}</span>{/if}
    </div>
    {#if dayTxs.length}
      <div class="list">{#each dayTxs as tx (tx.id)}<TxItem {tx} onclick={() => (ui.form = { tx })} />{/each}</div>
    {:else}
      <p class="muted empty">Chưa có giao dịch</p>
    {/if}
  </div>
</section>

<style>
  .top { display: flex; align-items: center; justify-content: space-between; }
  .title { border: 0; background: none; font-size: 22px; font-weight: 700; min-height: 44px; }
  .summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; padding: 12px; }
  .summary div { display: grid; font-size: 12px; }
  .summary b { font-size: 14px; }
  .cal { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; padding: 8px; touch-action: pan-y; }
  .wd { text-align: center; font-size: 12px; font-weight: 600; color: var(--muted); padding: 4px 0; }
  .day {
    min-height: 58px; border: 0; background: none; border-radius: 10px; display: flex; flex-direction: column; align-items: center;
    padding: 4px 0; gap: 1px; overflow: hidden;
  }
  .day .n { font-size: 14px; font-weight: 600; width: 26px; height: 26px; display: grid; place-items: center; border-radius: 50%; }
  .day.other { opacity: 0.35; }
  .day.today .n { box-shadow: inset 0 0 0 2px var(--primary); color: var(--primary); }
  .day.sel { background: var(--surface-2); }
  .day.sel .n { background: var(--primary); color: var(--on-primary); box-shadow: none; }
  .v { font-size: 10px; font-weight: 600; line-height: 1.2; font-variant-numeric: tabular-nums; }
  .dayhead { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; margin-bottom: 4px; }
  .dayhead h2 { font-size: 16px; }
  .dayhead span { font-weight: 600; }
  .empty { margin: 8px 0 0; }
</style>
