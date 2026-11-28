<script>
  import { formatVND, shortVND } from '../lib/money.js'
  let { months, onpick } = $props()
  let sel = $state(-1)

  const H = 120, BW = 9, STEP = 28, X0 = 6
  const max = $derived(Math.max(1, ...months.flatMap((m) => [m.income, m.expense])))
  const h = (v) => (v / max) * H
  // Bar with 3px rounded top, square base on the baseline.
  const bar = (x, v) => {
    const hh = h(v), r = Math.min(3, hh)
    return `M${x} ${H}V${H - hh + r}Q${x} ${H - hh} ${x + r} ${H - hh}H${x + BW - r}Q${x + BW} ${H - hh} ${x + BW} ${H - hh + r}V${H}Z`
  }
  $effect(() => { months; sel = -1 })
</script>

<div class="legend"><span><i style:background="var(--income)"></i>Thu</span><span><i style:background="var(--expense)"></i>Chi</span>
  <span class="max muted num">cao nhất {shortVND(max)}</span></div>
<svg viewBox="0 0 {X0 * 2 + STEP * 12} {H + 18}" class="bars" role="img" aria-label="Thu chi theo tháng">
  <line x1="0" x2={X0 * 2 + STEP * 12} y1={H + 0.5} y2={H + 0.5} class="base" />
  {#each months as m, i}
    {@const x = X0 + i * STEP}
    <g class:dim={sel >= 0 && sel !== i} onclick={() => (sel = sel === i ? -1 : i)} role="presentation">
      <rect x={x - 2} y="0" width={STEP} height={H + 18} fill="transparent" />
      {#if m.income}<path d={bar(x, m.income)} fill="var(--income)" />{/if}
      {#if m.expense}<path d={bar(x + BW + 2, m.expense)} fill="var(--expense)" />{/if}
      <text x={x + BW} y={H + 14} text-anchor="middle" class="ax" class:on={sel === i}>{i + 1}</text>
    </g>
  {/each}
</svg>
<p class="tip num" aria-live="polite">
  {#if sel >= 0}Tháng {sel + 1}: thu <b class="income">{formatVND(months[sel].income)}</b> · chi <b class="expense">{formatVND(months[sel].expense)}</b>
    {#if onpick}<button class="more" onclick={() => onpick(sel)}>Xem giao dịch ›</button>{/if}
  {:else}<span class="muted">Chạm vào cột để xem chi tiết</span>{/if}
</p>

<style>
  .bars { width: 100%; display: block; }
  .base { stroke: var(--border); }
  g { cursor: pointer; transition: opacity 0.15s; }
  g.dim { opacity: 0.35; }
  .ax { font-size: 10px; fill: var(--muted); }
  .ax.on { fill: var(--text); font-weight: 700; }
  .legend { display: flex; gap: 14px; font-size: 13px; align-items: center; margin-bottom: 6px; }
  .legend i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 6px; }
  .max { margin-left: auto; font-size: 12px; }
  .tip { margin: 6px 0 0; font-size: 13px; min-height: 20px; }
  .more { border: 0; background: none; color: var(--primary); font-weight: 600; min-height: 44px; padding: 0 0 0 4px; }
</style>
