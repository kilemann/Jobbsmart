import { newRowBase, type JobbsmartDb } from '../db'
import { AppError } from '../errors'
import type { Id, Job, JobStatus, Quote } from '../types'
import { addDays, todayIso } from '../../lib/norway'
import { autoReminder, completeAuto } from './reminders'
import { defaultVatRate, getCompany } from './settings'

export interface QuoteInput {
  amountExclVatOre: number
  vatRate?: number
  estimatedHours?: number
  validUntil?: string
  notes?: string
}

export type QuoteState = 'draft' | 'sent' | 'accepted' | 'rejected'

export const QUOTE_STATE_LABEL: Record<QuoteState, string> = {
  draft: 'Utkast',
  sent: 'Sendt',
  accepted: 'Godkjent',
  rejected: 'Avslått',
}

export function quoteState(q: Quote): QuoteState {
  if (q.acceptedAt) return 'accepted'
  if (q.rejectedAt) return 'rejected'
  if (q.sentAt) return 'sent'
  return 'draft'
}

const BEFORE_SENT: JobStatus[] = ['new_request', 'inspection_scheduled', 'inspection_done']
const BEFORE_ACCEPTED: JobStatus[] = [...BEFORE_SENT, 'quote_sent']

function validate(input: QuoteInput) {
  if (!Number.isInteger(input.amountExclVatOre) || input.amountExclVatOre <= 0) {
    throw new AppError('invalid_input', 'Tilbudet må ha et beløp større enn 0.')
  }
  if (input.vatRate !== undefined && (input.vatRate < 0 || input.vatRate > 100)) {
    throw new AppError('invalid_input', 'Ugyldig MVA-sats.')
  }
  if (input.estimatedHours !== undefined && (Number.isNaN(input.estimatedHours) || input.estimatedHours < 0)) {
    throw new AppError('invalid_input', 'Timer må være et positivt tall.')
  }
}

async function job(db: JobbsmartDb, id: Id): Promise<Job> {
  const j = await db.jobs.get(id)
  if (!j) throw new AppError('not_found', 'Fant ikke jobben.')
  return j
}

async function moveStatus(db: JobbsmartDb, jobId: Id, from: JobStatus[], to: JobStatus) {
  const j = await job(db, jobId)
  if (from.includes(j.status)) await db.jobs.update(jobId, { status: to, updatedAt: new Date().toISOString() })
}

/** Tilbudene på en jobb, eldste først. Det siste er det gjeldende. */
export async function listQuotes(db: JobbsmartDb, jobId: Id): Promise<Quote[]> {
  return (await db.quotes.where('jobId').equals(jobId).toArray()).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export async function addQuote(db: JobbsmartDb, jobId: Id, input: QuoteInput): Promise<Quote> {
  validate(input)
  await job(db, jobId)
  const company = await getCompany(db)
  const q: Quote = {
    ...newRowBase(),
    jobId,
    amountExclVatOre: input.amountExclVatOre,
    vatRate: input.vatRate ?? defaultVatRate(company),
    estimatedHours: input.estimatedHours,
    validUntil: input.validUntil || addDays(todayIso(), 30),
    notes: input.notes?.trim() || undefined,
  }
  await db.quotes.add(q)
  return q
}

export async function updateQuote(db: JobbsmartDb, id: Id, input: QuoteInput): Promise<void> {
  validate(input)
  const q = await db.quotes.get(id)
  if (!q) throw new AppError('not_found', 'Fant ikke tilbudet.')
  if (q.acceptedAt) throw new AppError('invalid_input', 'Et godkjent tilbud kan ikke endres. Lag et nytt tilbud.')
  await db.quotes.update(id, {
    amountExclVatOre: input.amountExclVatOre,
    vatRate: input.vatRate ?? q.vatRate,
    estimatedHours: input.estimatedHours,
    validUntil: input.validUntil || q.validUntil,
    notes: input.notes?.trim() || undefined,
    updatedAt: new Date().toISOString(),
  })
}

export async function setQuoteState(db: JobbsmartDb, id: Id, state: QuoteState): Promise<void> {
  await db.transaction('rw', [db.quotes, db.jobs, db.reminders, db.companySettings], async () => {
    const q = await db.quotes.get(id)
    if (!q) throw new AppError('not_found', 'Fant ikke tilbudet.')
    const now = new Date().toISOString()
    const changes: Partial<Quote> = { updatedAt: now }
    if (state === 'draft') Object.assign(changes, { sentAt: undefined, acceptedAt: undefined, rejectedAt: undefined })
    if (state === 'sent') Object.assign(changes, { sentAt: q.sentAt ?? now, acceptedAt: undefined, rejectedAt: undefined })
    if (state === 'accepted') Object.assign(changes, { sentAt: q.sentAt ?? now, acceptedAt: now, rejectedAt: undefined })
    if (state === 'rejected') Object.assign(changes, { sentAt: q.sentAt ?? now, acceptedAt: undefined, rejectedAt: now })
    await db.quotes.update(id, changes)
    if (state === 'sent') {
      await moveStatus(db, q.jobId, BEFORE_SENT, 'quote_sent')
      await completeAuto(db, q.jobId, ['send_quote'])
      await autoReminder(db, q.jobId, 'call_customer', (await getCompany(db)).followUpDays ?? 5, 'Følg opp tilbudet')
    }
    if (state === 'accepted' || state === 'rejected') await completeAuto(db, q.jobId, ['send_quote', 'call_customer'])
    if (state === 'accepted') await moveStatus(db, q.jobId, BEFORE_ACCEPTED, 'quote_accepted')
  })
}

export async function removeQuote(db: JobbsmartDb, id: Id): Promise<void> {
  await db.quotes.delete(id)
}
