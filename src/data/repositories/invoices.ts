import { newRowBase, type JobbsmartDb } from '../db'
import { AppError } from '../errors'
import type { Id, Invoice } from '../types'
import { addDays, kidFromInvoiceNumber, todayIso } from '../../lib/norway'
import { defaultVatRate, getCompany } from './settings'
import { listQuotes } from './quotes'
import { completeAuto } from './reminders'

export type InvoiceState = 'draft' | 'sent' | 'overdue' | 'paid' | 'cancelled'

export const INVOICE_STATE_LABEL: Record<InvoiceState, string> = {
  draft: 'Ikke sendt',
  sent: 'Sendt',
  overdue: 'Forfalt',
  paid: 'Betalt',
  cancelled: 'Kansellert',
}

export function invoiceState(inv: Invoice, today = todayIso()): InvoiceState {
  if (inv.cancelledAt) return 'cancelled'
  if (inv.paidAt) return 'paid'
  if (inv.sentAt) return inv.dueDate < today ? 'overdue' : 'sent'
  return 'draft'
}

export interface InvoiceInput {
  amountExclVatOre: number
  vatRate?: number
  issueDate?: string
}

export async function listInvoices(db: JobbsmartDb, jobId: Id): Promise<Invoice[]> {
  return (await db.invoices.where('jobId').equals(jobId).toArray()).sort((a, b) => a.invoiceNumber - b.invoiceNumber)
}

/** Forslag til fakturabeløp: godkjent tilbud, ellers siste tilbud, ellers jobbens estimat. */
export async function suggestedInvoiceAmount(db: JobbsmartDb, jobId: Id): Promise<number | undefined> {
  const quotes = await listQuotes(db, jobId)
  const accepted = quotes.filter((q) => q.acceptedAt).at(-1)
  return accepted?.amountExclVatOre ?? quotes.at(-1)?.amountExclVatOre ?? (await db.jobs.get(jobId))?.estimatedPriceOre
}

/** Lager faktura med neste løpende fakturanummer og KID. Nummeret brukes aldri om igjen. */
export async function createInvoice(db: JobbsmartDb, jobId: Id, input: InvoiceInput): Promise<Invoice> {
  if (!Number.isInteger(input.amountExclVatOre) || input.amountExclVatOre <= 0) {
    throw new AppError('invalid_input', 'Fakturaen må ha et beløp større enn 0.')
  }
  return db.transaction('rw', db.invoices, db.companySettings, db.jobs, async () => {
    if (!(await db.jobs.get(jobId))) throw new AppError('not_found', 'Fant ikke jobben.')
    const active = (await listInvoices(db, jobId)).find((i) => !i.cancelledAt)
    if (active) throw new AppError('invalid_input', `Jobben har allerede faktura nr. ${active.invoiceNumber}. Kanseller den først.`)

    const company = await getCompany(db)
    const used = await db.invoices.orderBy('invoiceNumber').last()
    const invoiceNumber = Math.max(company.nextInvoiceNumber, (used?.invoiceNumber ?? 0) + 1)
    const issueDate = input.issueDate || todayIso()
    const inv: Invoice = {
      ...newRowBase(),
      jobId,
      invoiceNumber,
      kid: kidFromInvoiceNumber(invoiceNumber),
      issueDate,
      dueDate: addDays(issueDate, company.paymentTermsDays),
      amountExclVatOre: input.amountExclVatOre,
      vatRate: input.vatRate ?? defaultVatRate(company),
    }
    await db.invoices.add(inv)
    await db.companySettings.put({ ...company, nextInvoiceNumber: invoiceNumber + 1, updatedAt: new Date().toISOString() })
    return inv
  })
}

export async function updateInvoiceAmount(db: JobbsmartDb, id: Id, amountExclVatOre: number): Promise<void> {
  const inv = await db.invoices.get(id)
  if (!inv) throw new AppError('not_found', 'Fant ikke fakturaen.')
  if (inv.sentAt) throw new AppError('invalid_input', 'En sendt faktura kan ikke endres. Kanseller og lag ny.')
  if (!Number.isInteger(amountExclVatOre) || amountExclVatOre <= 0) throw new AppError('invalid_input', 'Beløpet må være større enn 0.')
  await db.invoices.update(id, { amountExclVatOre, updatedAt: new Date().toISOString() })
}

async function setJob(db: JobbsmartDb, jobId: Id, status: 'invoiced' | 'paid' | 'completed') {
  await db.jobs.update(jobId, { status, updatedAt: new Date().toISOString() })
}

export async function markInvoiceSent(db: JobbsmartDb, id: Id): Promise<void> {
  await db.transaction('rw', db.invoices, db.jobs, db.reminders, async () => {
    const inv = await db.invoices.get(id)
    if (!inv || inv.cancelledAt) throw new AppError('not_found', 'Fant ikke fakturaen.')
    await db.invoices.update(id, { sentAt: inv.sentAt ?? new Date().toISOString(), updatedAt: new Date().toISOString() })
    if (!inv.paidAt) await setJob(db, inv.jobId, 'invoiced')
    await completeAuto(db, inv.jobId, ['send_invoice'])
  })
}

export async function markInvoicePaid(db: JobbsmartDb, id: Id, paid = true): Promise<void> {
  await db.transaction('rw', db.invoices, db.jobs, db.reminders, async () => {
    const inv = await db.invoices.get(id)
    if (!inv || inv.cancelledAt) throw new AppError('not_found', 'Fant ikke fakturaen.')
    const now = new Date().toISOString()
    await db.invoices.update(id, { paidAt: paid ? now : undefined, sentAt: inv.sentAt ?? now, updatedAt: now })
    await setJob(db, inv.jobId, paid ? 'paid' : 'invoiced')
    if (paid) await completeAuto(db, inv.jobId, ['send_invoice', 'payment_reminder'])
  })
}

/** Kansellerer fakturaen (nummeret beholdes). Jobben går tilbake til «Ferdig». */
export async function cancelInvoice(db: JobbsmartDb, id: Id): Promise<void> {
  await db.transaction('rw', db.invoices, db.jobs, db.reminders, async () => {
    const inv = await db.invoices.get(id)
    if (!inv) throw new AppError('not_found', 'Fant ikke fakturaen.')
    if (inv.paidAt) throw new AppError('invalid_input', 'Fakturaen er betalt. Angre betalingen først.')
    const now = new Date().toISOString()
    await db.invoices.update(id, { cancelledAt: now, updatedAt: now })
    const job = await db.jobs.get(inv.jobId)
    if (job?.status === 'invoiced') await setJob(db, inv.jobId, 'completed')
    await completeAuto(db, inv.jobId, ['payment_reminder'])
  })
}
