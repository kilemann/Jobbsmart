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

/** Formaterer et tidspunkt som «tor. 10.12. kl. 14:30». */
export function formatDateTime(iso: string): string {
  const d = new Date(iso)
  const day = new Intl.DateTimeFormat('nb-NO', { weekday: 'short', day: '2-digit', month: '2-digit' }).format(d)
  const time = new Intl.DateTimeFormat('nb-NO', { hour: '2-digit', minute: '2-digit' }).format(d)
  return `${day} kl. ${time}`
}

/** ISO-tid → verdi for <input type="datetime-local"> i lokal tid. */
export function toLocalInput(iso?: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** «I dag kl. 08:00», «I går …», «I morgen …» eller «tor. 10.12. kl. 08:00». */
export function formatDue(iso: string, now = new Date()): string {
  const d = new Date(iso)
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const diff = Math.round((day(d) - day(now)) / 864e5)
  const time = new Intl.DateTimeFormat('nb-NO', { hour: '2-digit', minute: '2-digit' }).format(d)
  if (diff === 0) return `I dag kl. ${time}`
  if (diff === 1) return `I morgen kl. ${time}`
  if (diff === -1) return `I går kl. ${time}`
  return formatDateTime(iso)
}
