/** Norske kontrollsifre og MVA-beregning. */

/** MOD10 (Luhn) kontrollsiffer for KID. */
export function mod10CheckDigit(digits: string): number {
  let sum = 0
  let double = true // fra høyre: første siffer før kontrollsifferet dobles
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i])
    if (double) {
      d *= 2
      if (d > 9) d -= 9
    }
    sum += d
    double = !double
  }
  return (10 - (sum % 10)) % 10
}

/** KID fra fakturanummer: nummeret fylt ut til 6 siffer + MOD10-kontrollsiffer. */
export function kidFromInvoiceNumber(invoiceNumber: number): string {
  const base = String(invoiceNumber).padStart(6, '0')
  return base + mod10CheckDigit(base)
}

function mod11(digits: string, weights: number[]): number | null {
  const sum = weights.reduce((s, w, i) => s + w * Number(digits[i]), 0)
  const r = 11 - (sum % 11)
  if (r === 11) return 0
  if (r === 10) return null
  return r
}

/** Kontonummer: 11 siffer med MOD11-kontroll. Mellomrom og punktum tillates. */
export function isValidAccountNumber(input: string): boolean {
  const d = input.replace(/[\s.]/g, '')
  if (!/^\d{11}$/.test(d)) return false
  return mod11(d, [5, 4, 3, 2, 7, 6, 5, 4, 3, 2]) === Number(d[10])
}

/** Organisasjonsnummer: 9 siffer med MOD11-kontroll. */
export function isValidOrgNr(input: string): boolean {
  const d = input.replace(/\s/g, '')
  if (!/^\d{9}$/.test(d)) return false
  return mod11(d, [3, 2, 7, 6, 5, 4, 3, 2]) === Number(d[8])
}

/** Formaterer kontonummer som «8601 11 17947». */
export function formatAccountNumber(input: string): string {
  const d = input.replace(/[\s.]/g, '')
  return d.length === 11 ? `${d.slice(0, 4)} ${d.slice(4, 6)} ${d.slice(6)}` : input
}

export interface VatAmounts {
  exclVatOre: number
  vatOre: number
  totalOre: number
}

/** MVA i hele øre (avrundet), total = eks. MVA + MVA. */
export function vatAmounts(exclVatOre: number, vatRate: number): VatAmounts {
  const vatOre = Math.round((exclVatOre * vatRate) / 100)
  return { exclVatOre, vatOre, totalOre: exclVatOre + vatOre }
}

/** Dagens dato som «YYYY-MM-DD» i lokal tid. */
export function todayIso(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export function addDays(dateIso: string, days: number): string {
  const [y, m, d] = dateIso.split('-').map(Number)
  return todayIso(new Date(y!, m! - 1, d! + days))
}
