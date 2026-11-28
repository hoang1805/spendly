<script>
  import { formatVND } from '../lib/money.js'
  let { segments, centerLabel, centerValue } = $props()
  let sel = $state(-1)

  const R = 70, C = 90, W = 26, GAP = 0.025
  const total = $derived(segments.reduce((s, x) => s + x.value, 0))
  const arcs = $derived.by(() => {
    let a = -Math.PI / 2
    return segments.map((s) => {
      const sweep = (s.value / total) * 2 * Math.PI
      const [a0, a1] = segments.length > 1 ? [a + GAP, a + sweep - GAP] : [a, a + sweep]
      a += sweep
      const p = (t) => `${C + R * Math.cos(t)} ${C + R * Math.sin(t)}`
      return { ...s, d: `M${p(a0)}A${R} ${R} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p(Math.max(a0, a1))}` }
    })
  })
  $effect(() => { segments; sel = -1 })
</script>

<svg viewBox="0 0 180 180" class="donut" role="img" aria-label="{centerLabel} {centerValue}">
  {#if segments.length === 1}
    <circle cx={C} cy={C} r={R} fill="none" stroke={segments[0].color} stroke-width={W} />
  {:else}
    {#each arcs as a, i}
      <path d={a.d} fill="none" stroke={a.color} stroke-width={sel === i ? W + 6 : W} opacity={sel < 0 || sel === i ? 1 : 0.35}
        onclick={() => (sel = sel === i ? -1 : i)} role="presentation" />
    {/each}
  {/if}
  <text x={C} y={C - 6} text-anchor="middle" class="cl">{sel < 0 ? centerLabel : segments[sel].label}</text>
  <text x={C} y={C + 16} text-anchor="middle" class="cv">{sel < 0 ? centerValue : formatVND(segments[sel].value)}</text>
</svg>

<style>
  .donut { width: 200px; height: 200px; display: block; margin: 0 auto; }
  path { cursor: pointer; transition: stroke-width 0.15s, opacity 0.15s; }
  .cl { font-size: 11px; fill: var(--muted); }
  .cv { font-size: 15px; font-weight: 700; fill: var(--text); font-variant-numeric: tabular-nums; }
</style>
