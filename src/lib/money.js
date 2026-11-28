const group = (n) => String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')

export const formatVND = (n) => `${n < 0 ? '-' : ''}${group(n)} ₫`

export function shortVND(n) {
  const a = Math.abs(n)
  const fmt = (v, unit) => `${n < 0 ? '-' : ''}${String(Math.round(v * 10) / 10).replace('.', ',')}${unit}`
  if (a >= 1e9) return fmt(a / 1e9, 'tỷ')
  if (a >= 1e6) return fmt(a / 1e6, 'tr')
  if (a >= 1e3) return fmt(a / 1e3, 'k')
  return String(n)
}

// shortcut: caps at 12 digits (~1000 tỷ), enough for personal finance.
export const parseAmount = (s) => Number(String(s).replace(/\D/g, '').slice(0, 12)) || 0
