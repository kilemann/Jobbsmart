import type { JobbsmartDb } from '../db'
import { AppError } from '../errors'
import type { CompanySettings } from '../types'
import { isValidAccountNumber, isValidOrgNr } from '../../lib/norway'

const ID = 'company'

export type CompanyInput = Omit<CompanySettings, 'id' | 'createdAt' | 'updatedAt'>

export const DEFAULT_COMPANY: CompanyInput = {
  companyName: '',
  vatRegistered: true,
  nextInvoiceNumber: 1,
  paymentTermsDays: 14,
  quoteReminderDays: 2,
  followUpDays: 5,
}

export async function getCompany(db: JobbsmartDb): Promise<CompanySettings> {
  const now = new Date().toISOString()
  const stored = await db.companySettings.get(ID)
  return { id: ID, createdAt: now, updatedAt: now, ...DEFAULT_COMPANY, ...stored }
}

export async function saveCompany(db: JobbsmartDb, input: CompanyInput): Promise<CompanySettings> {
  const name = input.companyName.trim()
  if (!name) throw new AppError('invalid_input', 'Firmanavn må fylles ut.')
  if (input.orgNr?.trim() && !isValidOrgNr(input.orgNr)) throw new AppError('invalid_input', 'Org.nr er ikke gyldig (9 siffer).')
  if (input.accountNumber?.trim() && !isValidAccountNumber(input.accountNumber)) {
    throw new AppError('invalid_input', 'Kontonummeret er ikke gyldig (11 siffer).')
  }
  if (!Number.isInteger(input.nextInvoiceNumber) || input.nextInvoiceNumber < 1) {
    throw new AppError('invalid_input', 'Neste fakturanummer må være et heltall fra 1.')
  }
  if (!Number.isInteger(input.paymentTermsDays) || input.paymentTermsDays < 0 || input.paymentTermsDays > 120) {
    throw new AppError('invalid_input', 'Betalingsfrist må være 0–120 dager.')
  }
  for (const [k, label] of [['quoteReminderDays', 'Dager til «Send tilbud»'], ['followUpDays', 'Dager til «Ring kunde»']] as const) {
    const v = input[k]
    if (v !== undefined && (!Number.isInteger(v) || v < 0 || v > 60)) throw new AppError('invalid_input', `${label} må være 0–60.`)
  }
  const used = await db.invoices.orderBy('invoiceNumber').last()
  if (used && input.nextInvoiceNumber <= used.invoiceNumber) {
    throw new AppError('invalid_input', `Neste fakturanummer må være høyere enn ${used.invoiceNumber}, som allerede er brukt.`)
  }
  const old = await getCompany(db)
  const trimmed = (v?: string) => v?.trim() || undefined
  const c: CompanySettings = {
    ...old,
    updatedAt: new Date().toISOString(),
    companyName: name,
    orgNr: trimmed(input.orgNr)?.replace(/\s/g, ''),
    vatRegistered: input.vatRegistered,
    accountNumber: trimmed(input.accountNumber)?.replace(/[\s.]/g, ''),
    street: trimmed(input.street),
    postalCode: trimmed(input.postalCode),
    city: trimmed(input.city),
    phone: trimmed(input.phone),
    email: trimmed(input.email),
    nextInvoiceNumber: input.nextInvoiceNumber,
    paymentTermsDays: input.paymentTermsDays,
    quoteReminderDays: input.quoteReminderDays ?? old.quoteReminderDays,
    followUpDays: input.followUpDays ?? old.followUpDays,
  }
  await db.companySettings.put(c)
  return c
}

/** Sant når det som trengs for å sende faktura er fylt ut. */
export function companyReadyForInvoice(c: CompanySettings): boolean {
  return Boolean(c.companyName && c.accountNumber)
}

export function defaultVatRate(c: CompanySettings): number {
  return c.vatRegistered ? 25 : 0
}
