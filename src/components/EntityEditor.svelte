<script>
  import { untrack } from 'svelte'
  import Sheet from './Sheet.svelte'
  import { data, reload } from '../lib/state.svelte.js'
  import { save, remove, isInUse } from '../lib/db.js'

  // kind: 'fund' | 'income' | 'expense'; item: existing row or null for new
  let { kind, item, onclose } = $props()
  const EMOJI = ['💰', '🐷', '🏦', '💳', '💵', '🎯', '🛡️', '📈', '🎓', '✈️', '🏖️', '🚗', '🍜', '☕', '🍺', '🛒', '🛍️', '👕', '💄', '🏠',
    '🔌', '💡', '📱', '🌐', '🚕', '⛽', '🚌', '💊', '🏥', '🏋️', '📚', '🎬', '🎮', '🎵', '🐶', '👶', '🎁', '💐', '🤝', '💼', '🏪', '➕']
  const COLORS = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647', '#1e40af', '#a16207', '#0891b2', '#64748b']

  // Editors are recreated on each open, so the initial props are all we need.
  const isFund = untrack(() => kind === 'fund')
  const id = untrack(() => item?.id) ?? crypto.randomUUID()
  let f = $state(untrack(() => ({ name: item?.name ?? '', icon: item?.icon ?? (isFund ? '💰' : '➕'), color: item?.color ?? COLORS[0], percent: item?.percent ?? '' })))
  let inUse = $state(true)
  $effect(() => { if (item) isInUse(isFund ? 'fund' : 'category', item.id).then((v) => (inUse = v)) })

  const pct = $derived(f.percent === '' || f.percent === null ? null : Number(f.percent))
  const error = $derived(!f.name.trim() ? 'Nhập tên' : pct !== null && !(pct >= 0 && pct <= 100) ? 'Phần trăm từ 0 đến 100' : '')
  const store = isFund ? 'funds' : 'categories'
  const siblings = $derived(isFund ? data.funds : data.categories.filter((c) => c.kind === kind))

  async function submit(e) {
    e.preventDefault()
    if (error) return
    const row = { id, ...(item ?? { hidden: false, order: siblings.length ? Math.max(...siblings.map((s) => s.order ?? 0)) + 1 : 0 }), name: f.name.trim(), icon: f.icon.trim() || '•', color: f.color }
    if (isFund) row.percent = pct
    else row.kind = kind
    await save(store, $state.snapshot(row))
    await reload()
    onclose()
  }
  async function toggleHidden() {
    await save(store, { ...$state.snapshot(item), hidden: !item.hidden })
    await reload()
    onclose()
  }
  async function del() {
    if (!confirm(`Xóa "${item.name}"?`)) return
    await remove(store, item.id)
    await reload()
    onclose()
  }
  const noun = isFund ? 'quỹ' : 'danh mục'
</script>

<Sheet open={true} title={item ? `Sửa ${noun}` : `Thêm ${noun}`} {onclose}>
  <form onsubmit={submit} class="form">
    <div class="preview"><span class="chip-icon big" style:background={f.color + '22'}>{f.icon}</span></div>
    <label class="field"><span>Tên</span><input class="input" bind:value={f.name} maxlength="30" placeholder={isFund ? 'VD: Tiết kiệm' : 'VD: Cà phê'} /></label>
    {#if isFund}
      <label class="field"><span>Phần trăm mặc định khi chia thu (không bắt buộc)</span>
        <input class="input" type="number" inputmode="numeric" min="0" max="100" bind:value={f.percent} placeholder="VD: 10" /></label>
    {/if}
    <div class="field">
      <span>Icon</span>
      <div class="emojis">
        {#each EMOJI as e}<button type="button" class:on={f.icon === e} aria-pressed={f.icon === e} onclick={() => (f.icon = e)}>{e}</button>{/each}
      </div>
      <input class="input" bind:value={f.icon} maxlength="4" aria-label="Hoặc gõ emoji khác" placeholder="Hoặc gõ emoji khác" />
    </div>
    <div class="field">
      <span>Màu</span>
      <div class="colors">
        {#each COLORS as c}<button type="button" style:background={c} class:on={f.color === c} aria-label="Màu {c}" aria-pressed={f.color === c} onclick={() => (f.color = c)}></button>{/each}
      </div>
    </div>
    {#if error && f.name}<p class="err" role="alert">{error}</p>{/if}
    <button class="btn primary" type="submit" disabled={!!error}>Lưu</button>
    {#if item}
      <button class="btn" type="button" onclick={toggleHidden}>{item.hidden ? 'Hiện lại' : 'Ẩn'}</button>
      {#if inUse}
        <p class="muted hint">Đã có giao dịch dùng {noun} này nên chỉ có thể ẩn, không xóa được.</p>
      {:else}
        <button class="btn danger" type="button" onclick={del}>Xóa {noun}</button>
      {/if}
    {/if}
  </form>
</Sheet>

<style>
  .form { display: grid; gap: 16px; }
  .preview { display: grid; place-items: center; }
  .big { width: 64px; height: 64px; font-size: 32px; border-radius: 18px; }
  .emojis { display: grid; grid-template-columns: repeat(auto-fill, minmax(44px, 1fr)); gap: 4px; }
  .emojis button { min-height: 44px; font-size: 22px; border: 2px solid transparent; background: var(--bg); border-radius: 10px; }
  .emojis button.on { border-color: var(--primary); }
  .colors { display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; }
  .colors button { aspect-ratio: 1; min-height: 44px; border-radius: 50%; border: 3px solid transparent; }
  .colors button.on { border-color: var(--text); box-shadow: inset 0 0 0 3px var(--surface); }
  .err { margin: 0; color: var(--expense); font-weight: 600; font-size: 14px; }
  .hint { margin: 0; font-size: 13px; text-align: center; }
</style>
