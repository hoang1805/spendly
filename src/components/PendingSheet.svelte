<script>
  import Sheet from './Sheet.svelte'
  import { ui } from '../lib/state.svelte.js'
</script>

<Sheet open={ui.pendingOpen} title="Chờ xác nhận" onclose={() => (ui.pendingOpen = false)}><p>…</p></Sheet>
