/** Formaterer et beløp i øre som norske kroner, f.eks. 123450 → «1 234,50 kr». */
export function formatNok(ore: number): string {
  const kr = ore / 100
  return (
    new Intl.NumberFormat('nb-NO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      .format(kr)
      // Intl bruker smalt mellomrom (U+202F) og minus (U+2212); vanlige tegn er enklere å kopiere
      .replace(/[  ]/g, ' ')
      .replace('−', '-') + ' kr'
  )
}

/** Gjør om et kronebeløp skrevet av brukeren («1 234,5») til øre. Returnerer null ved ugyldig tall. */
export function parseNokToOre(input: string): number | null {
  const cleaned = input.replace(/\s|kr/gi, '').replace(',', '.')
  if (!/^-?\d+(\.\d{1,2})?$/.test(cleaned)) return null
  return Math.round(Number(cleaned) * 100)
}

/** Formaterer en ISO-dato som «10.12.2026». */
export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('nb-NO', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(iso))
}

/** Formaterer bytes som «1,2 MB». */
export function formatBytes(bytes: number): string {
  const units = ['B', 'kB', 'MB', 'GB']
  let v = bytes
  let i = 0
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024
    i++
  }
  return `${v.toLocaleString('nb-NO', { maximumFractionDigits: i === 0 ? 0 : 1 })} ${units[i]}`
}
