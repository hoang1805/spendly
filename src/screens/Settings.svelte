<script>
  import { data, reload } from '../lib/state.svelte.js'
  import { setSetting } from '../lib/db.js'

  const THEMES = [['system', 'Hệ thống'], ['light', 'Sáng'], ['dark', 'Tối']]
  async function setTheme(t) {
    await setSetting('theme', t)
    await reload()
  }
</script>

<section class="screen">
  <h1 class="screen-title">Cài đặt</h1>
  <div class="card">
    <h3 class="sec">Giao diện</h3>
    <div class="seg" role="radiogroup" aria-label="Giao diện">
      {#each THEMES as [k, label]}
        <button class:on={(data.settings.theme ?? 'system') === k} role="radio" aria-checked={(data.settings.theme ?? 'system') === k} onclick={() => setTheme(k)}>{label}</button>
      {/each}
    </div>
  </div>
</section>

<style>
  .sec { font-size: 15px; margin-bottom: 12px; }
</style>
