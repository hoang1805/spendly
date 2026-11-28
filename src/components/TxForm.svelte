<script>
  import Sheet from './Sheet.svelte'
  import { ui } from '../lib/state.svelte.js'
</script>

<Sheet open={!!ui.form} title="Thêm giao dịch" onclose={() => (ui.form = null)}><p>…</p></Sheet>
