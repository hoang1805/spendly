<script>
  import Icon from './Icon.svelte'
  let { open, title, onclose, children } = $props()
</script>

{#if open}
  <div class="scrim" onclick={onclose} role="presentation"></div>
  <div class="sheet" role="dialog" aria-modal="true" aria-label={title}>
    <header>
      <h2>{title}</h2>
      <button class="icon-btn" onclick={onclose} aria-label="Đóng"><Icon name="x" /></button>
    </header>
    <div class="body">{@render children()}</div>
  </div>
{/if}

<style>
  .scrim { position: fixed; inset: 0; background: var(--scrim); z-index: 40; animation: fade 0.2s; }
  .sheet {
    position: fixed; left: 0; right: 0; bottom: 0; z-index: 41; max-height: 92dvh; display: flex; flex-direction: column;
    background: var(--surface); border-radius: 20px 20px 0 0; animation: up 0.25s cubic-bezier(0.2, 0.8, 0.2, 1);
    max-width: 640px; margin: 0 auto;
  }
  header { display: flex; align-items: center; justify-content: space-between; padding: 12px 8px 4px 16px; }
  h2 { font-size: 18px; }
  .body { overflow-y: auto; padding: 8px 16px calc(env(safe-area-inset-bottom) + 16px); display: grid; gap: 16px; }
  @keyframes up { from { transform: translateY(100%); } }
  @keyframes fade { from { opacity: 0; } }
</style>
